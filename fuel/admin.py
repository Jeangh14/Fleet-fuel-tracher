from django.contrib import admin

from .models import Vehicle, FuelLog

admin.site.register(Vehicle)
admin.site.register(FuelLog)
