from django.db import models


class Wilaya(models.Model):
    code = models.CharField(max_length=5, unique=True)
    name_fr = models.CharField(max_length=100)
    name_ar = models.CharField(max_length=100)
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ['code']

    def __str__(self):
        return f"{self.code} - {self.name_fr}"


class DeliveryService(models.Model):
    slug = models.SlugField(max_length=50, unique=True)
    name_fr = models.CharField(max_length=100)
    name_ar = models.CharField(max_length=100)
    supported_types = models.JSONField(default=list)
    active = models.BooleanField(default=True)

    def __str__(self):
        return self.name_fr


class AinTemouchentCommuneRate(models.Model):
    commune_code = models.CharField(max_length=50)
    commune_name_fr = models.CharField(max_length=100)
    commune_name_ar = models.CharField(max_length=100)
    delivery_service = models.ForeignKey(DeliveryService, on_delete=models.CASCADE, related_name='commune_rates')
    price = models.IntegerField(default=0)
    active = models.BooleanField(default=True)

    class Meta:
        unique_together = [('delivery_service', 'commune_code')]

    def __str__(self):
        return self.commune_name_fr


class StopdeskLocation(models.Model):
    wilaya = models.ForeignKey(Wilaya, on_delete=models.CASCADE, related_name='stopdesks')
    delivery_service = models.ForeignKey(DeliveryService, on_delete=models.CASCADE, related_name='stopdesks')
    stopdesk_id = models.CharField(max_length=100, unique=True)
    stopdesk_name_fr = models.CharField(max_length=200)
    stopdesk_name_ar = models.CharField(max_length=200)
    price = models.IntegerField(default=0)
    active = models.BooleanField(default=True)

    def __str__(self):
        return self.stopdesk_name_fr


class HomeDeliveryRate(models.Model):
    wilaya = models.ForeignKey(Wilaya, on_delete=models.CASCADE, related_name='home_delivery_rates')
    delivery_service = models.ForeignKey(DeliveryService, on_delete=models.CASCADE, related_name='home_delivery_rates')
    price = models.IntegerField(default=0)
    active = models.BooleanField(default=True)

    class Meta:
        unique_together = [('wilaya', 'delivery_service')]

    def __str__(self):
        return f"{self.wilaya.name_fr} - {self.delivery_service.name_fr}"


class ShippingRate(models.Model):
    wilaya = models.ForeignKey(Wilaya, on_delete=models.CASCADE, related_name='shipping_rates')
    service_type = models.CharField(max_length=20, choices=[('stop_desk', 'stop_desk'), ('home_delivery', 'home_delivery')])
    customer_price = models.IntegerField(default=0)
    operational_cost = models.IntegerField(default=0)
    active = models.BooleanField(default=True)

    class Meta:
        unique_together = [('wilaya', 'service_type')]

    def __str__(self):
        return f"{self.wilaya.name_fr} - {self.service_type}"
