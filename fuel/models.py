
from django.db import models


class Vehicle(models.Model):
    plate = models.CharField(max_length=20, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.plate

    class Meta:
        db_table = 'Vehicles'
        managed = False


class Driver(models.Model):
    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=20, unique=True)
    email = models.CharField(
        max_length=150,
        unique=True,
        null=True,
        blank=True
    )
    license_number = models.CharField(max_length=50, unique=True)
    license_expiry = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, default='Active')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.full_name

    class Meta:
        db_table = 'drivers'
        managed = False


class FuelLog(models.Model):
    vehicle = models.ForeignKey(
        Vehicle,
        on_delete=models.CASCADE,
        related_name='fuel_logs'
    )
    driver = models.ForeignKey(
        Driver,
        on_delete=models.SET_NULL,
        related_name='fuel_logs',
        null=True,
        blank=True,
        db_column='driver_id'
    )
    litres = models.DecimalField(max_digits=10, decimal_places=2)
    km = models.DecimalField(max_digits=10, decimal_places=2)
    log_date = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.vehicle.plate} - {self.litres} litres"

    class Meta:
        db_table = 'Fuel_logs'
        managed = False
