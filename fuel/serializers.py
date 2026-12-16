
from rest_framework import serializers
from .models import Vehicle, FuelLog, Driver


class VehicleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Vehicle
        fields = ['id', 'plate', 'created_at']


class FuelLogSerializer(serializers.ModelSerializer):
    driver_id = serializers.PrimaryKeyRelatedField(
        source='driver',
        queryset=Driver.objects.all(),
        required=False,
        allow_null=True
    )

    driver_name = serializers.CharField(
        source='driver.full_name',
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = FuelLog
        fields = [
            'id',
            'vehicle',
            'driver_id',
            'driver_name',
            'litres',
            'km',
            'log_date',
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']

    def validate_litres(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Fuel litres must be greater than zero."
            )
        return value

    def validate_km(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Odometer reading must be greater than zero."
            )
        return value

    def validate(self, attrs):
        vehicle = attrs.get(
            'vehicle',
            self.instance.vehicle if self.instance else None
        )

        current_km = attrs.get(
            'km',
            self.instance.km if self.instance else None
        )

        if vehicle and current_km is not None:
            previous_records = FuelLog.objects.filter(
                vehicle=vehicle
            ).order_by('-km')

            if self.instance:
                previous_records = previous_records.exclude(
                    pk=self.instance.pk
                )

            previous_record = previous_records.first()

            if previous_record and current_km <= previous_record.km:
                raise serializers.ValidationError({
                    'km': (
                        f"Odometer reading must be greater than the "
                        f"previous reading of {previous_record.km} KM."
                    )
                })

        return attrs


class DriverSerializer(serializers.ModelSerializer):
    class Meta:
        model = Driver
        fields = [
            'id',
            'full_name',
            'phone',
            'email',
            'license_number',
            'license_expiry',
            'status',
            'created_at'
        ]
        read_only_fields = ['id', 'created_at']
