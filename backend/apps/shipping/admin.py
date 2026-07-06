from django.contrib import admin
from .models import Wilaya, DeliveryService, AinTemouchentCommuneRate, StopdeskLocation, HomeDeliveryRate, ShippingRate

admin.site.register(Wilaya)
admin.site.register(DeliveryService)
admin.site.register(AinTemouchentCommuneRate)
admin.site.register(StopdeskLocation)
admin.site.register(HomeDeliveryRate)
admin.site.register(ShippingRate)
