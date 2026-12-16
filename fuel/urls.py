
from django.urls import path
from . import views

urlpatterns = [
    # Vehicles
    path(
        'vehicles/',
        views.vehicle_list,
        name='vehicle-list'
    ),
    path(
        'vehicles/<int:vehicle_id>/',
        views.vehicle_detail,
        name='vehicle-detail'
    ),

    # Fuel logs
    path(
        'fuel-logs/',
        views.fuel_log_list,
        name='fuel-log-list'
    ),

    # Fuel consumption
    path(
        'fuel-consumption/',
        views.fuel_consumption,
        name='fuel-consumption'
    ),

    # Vehicle analytics
    path(
        'vehicle-analytics/',
        views.vehicle_analytics,
        name='vehicle-analytics'
    ),

    # Vehicle fuel history
    path(
        'vehicles/<int:vehicle_id>/history/',
        views.vehicle_fuel_history,
        name='vehicle-fuel-history'
    ),

    # Drivers
    path(
        'drivers/',
        views.driver_list,
        name='driver-list'
    ),
    path(
        'drivers/<int:driver_id>/',
        views.driver_detail,
        name='driver-detail'
    ),
]
