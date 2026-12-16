
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .models import Vehicle, FuelLog, Driver
from .serializers import (
    VehicleSerializer,
    FuelLogSerializer,
    DriverSerializer
)


@api_view(["GET", "POST"])
def vehicle_list(request):
    if request.method == "GET":
        vehicles = Vehicle.objects.all()
        serializer = VehicleSerializer(vehicles, many=True)
        return Response(serializer.data)

    serializer = VehicleSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PATCH", "DELETE"])
def vehicle_detail(request, vehicle_id):
    try:
        vehicle = Vehicle.objects.get(id=vehicle_id)
    except Vehicle.DoesNotExist:
        return Response(
            {"detail": "Vehicle not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    if request.method == "GET":
        serializer = VehicleSerializer(vehicle)
        return Response(serializer.data)

    if request.method == "PATCH":
        serializer = VehicleSerializer(
            vehicle, data=request.data, partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if request.method == "DELETE":
        if FuelLog.objects.filter(vehicle=vehicle).exists():
            return Response(
                {
                    "detail": (
                        "This vehicle has fuel records. It cannot be "
                        "deleted until those records are removed or reassigned."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        vehicle.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(["GET", "POST"])
def fuel_log_list(request):
    if request.method == "GET":
        fuel_logs = FuelLog.objects.all().order_by("vehicle_id", "km")
        serializer = FuelLogSerializer(fuel_logs, many=True)
        return Response(serializer.data)

    serializer = FuelLogSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET"])
def fuel_consumption(request):
    vehicles = Vehicle.objects.all()
    results = []

    for vehicle in vehicles:
        fuel_logs = FuelLog.objects.filter(
            vehicle=vehicle
        ).select_related("driver").order_by("km")

        previous_km = None

        for log in fuel_logs:
            distance = None
            consumption = None

            if previous_km is not None:
                distance = float(log.km) - float(previous_km)

                if distance > 0:
                    consumption = (float(log.litres) / distance) * 100
                else:
                    distance = None

            results.append({
                "vehicle": vehicle.plate,
                "fuel_log_id": log.id,
                "driver_id": log.driver_id,
                "driver_name": (
                    log.driver.full_name if log.driver else None
                ),
                "litres": float(log.litres),
                "km": float(log.km),
                "distance_km": (
                    round(distance, 2) if distance is not None else None
                ),
                "consumption": (
                    round(consumption, 2)
                    if consumption is not None else None
                ),
                "is_outlier": (
                    consumption > 10
                    if consumption is not None else False
                ),
            })

            previous_km = log.km

    return Response(results)


@api_view(["GET"])
def vehicle_analytics(request):
    vehicles = Vehicle.objects.all()
    results = []

    for vehicle in vehicles:
        fuel_logs = FuelLog.objects.filter(
            vehicle=vehicle
        ).order_by("km")

        previous_km = None
        consumption_values = []
        outlier_count = 0
        total_distance = 0

        for log in fuel_logs:
            if previous_km is not None:
                distance = float(log.km) - float(previous_km)

                if distance > 0:
                    total_distance += distance
                    consumption = (float(log.litres) / distance) * 100
                    consumption_values.append(consumption)

                    if consumption > 10:
                        outlier_count += 1

            previous_km = log.km

        average_consumption = (
            sum(consumption_values) / len(consumption_values)
            if consumption_values else None
        )

        results.append({
            "vehicle": vehicle.plate,
            "total_fuel_records": fuel_logs.count(),
            "total_distance_km": round(total_distance, 2),
            "average_consumption": (
                round(average_consumption, 2)
                if average_consumption is not None else None
            ),
            "outlier_count": outlier_count,
        })

    return Response(results)


@api_view(["GET"])
def vehicle_fuel_history(request, vehicle_id):
    try:
        vehicle = Vehicle.objects.get(id=vehicle_id)
    except Vehicle.DoesNotExist:
        return Response(
            {"error": "Vehicle not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    fuel_logs = FuelLog.objects.filter(
        vehicle=vehicle
    ).select_related("driver").order_by("km")

    results = []
    previous_km = None

    for log in fuel_logs:
        distance = None
        consumption = None

        if previous_km is not None:
            distance = float(log.km) - float(previous_km)

            if distance > 0:
                consumption = (float(log.litres) / distance) * 100
            else:
                distance = None

        results.append({
            "id": log.id,
            "vehicle": vehicle.plate,
            "driver_id": log.driver_id,
            "driver_name": (
                log.driver.full_name if log.driver else None
            ),
            "litres": float(log.litres),
            "km": float(log.km),
            "distance_km": (
                round(distance, 2) if distance is not None else None
            ),
            "log_date": log.log_date,
            "consumption": (
                round(consumption, 2)
                if consumption is not None else None
            ),
            "is_outlier": (
                consumption > 10
                if consumption is not None else False
            ),
        })

        previous_km = log.km

    return Response({
        "vehicle": vehicle.plate,
        "total_records": len(results),
        "fuel_history": results
    })


# DRIVERS API

@api_view(["GET", "POST"])
def driver_list(request):
    if request.method == "GET":
        drivers = Driver.objects.all().order_by("id")
        serializer = DriverSerializer(drivers, many=True)
        return Response(serializer.data)

    serializer = DriverSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(["GET", "PATCH", "DELETE"])
def driver_detail(request, driver_id):
    try:
        driver = Driver.objects.get(id=driver_id)
    except Driver.DoesNotExist:
        return Response(
            {"detail": "Driver not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    if request.method == "GET":
        serializer = DriverSerializer(driver)
        return Response(serializer.data)

    if request.method == "PATCH":
        serializer = DriverSerializer(
            driver,
            data=request.data,
            partial=True
        )

        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    if request.method == "DELETE":
        driver.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
