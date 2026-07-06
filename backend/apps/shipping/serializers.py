from rest_framework import serializers

from .models import (
    AinTemouchentCommuneRate,
    DeliveryService,
    HomeDeliveryRate,
    ShippingRate,
    StopdeskLocation,
    Wilaya,
)
from .utils import is_official_wilaya_code, normalize_zone_code


SERVICE_TYPE_CHOICES = ["ain_temouchent", "stop_desk", "home_delivery"]


class WilayaSerializer(serializers.ModelSerializer):
    is_official = serializers.SerializerMethodField()

    class Meta:
        model = Wilaya
        fields = ["id", "code", "name_fr", "name_ar", "active", "is_official"]

    def get_is_official(self, obj):
        return is_official_wilaya_code(obj.code)


class DeliveryServiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeliveryService
        fields = ["id", "slug", "name_fr", "name_ar", "supported_types", "active"]


class DeliveryServiceWriteSerializer(serializers.Serializer):
    name_fr = serializers.CharField(max_length=100)
    name_ar = serializers.CharField(max_length=100, required=False, allow_blank=True)
    supported_types = serializers.ListField(
        child=serializers.ChoiceField(choices=SERVICE_TYPE_CHOICES),
        allow_empty=False,
    )
    active = serializers.BooleanField(required=False, default=True)

    def validate_supported_types(self, value):
        deduped = list(dict.fromkeys(value))
        if not deduped:
            raise serializers.ValidationError("At least one service type is required.")
        return deduped


class WilayaWriteSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=5)
    name_fr = serializers.CharField(max_length=100)
    name_ar = serializers.CharField(max_length=100, required=False, allow_blank=True)
    active = serializers.BooleanField(required=False, default=True)

    def validate_code(self, value):
        return normalize_zone_code(value)


class AinTemouchentCommuneRateSerializer(serializers.ModelSerializer):
    delivery_service_id = serializers.PrimaryKeyRelatedField(
        source="delivery_service",
        read_only=True,
    )

    class Meta:
        model = AinTemouchentCommuneRate
        fields = [
            "id",
            "commune_code",
            "commune_name_fr",
            "commune_name_ar",
            "delivery_service_id",
            "price",
            "active",
        ]


class AinTemouchentCommuneWriteSerializer(serializers.Serializer):
    delivery_service_id = serializers.PrimaryKeyRelatedField(
        source="delivery_service",
        queryset=DeliveryService.objects.all(),
    )
    commune_name_fr = serializers.CharField(max_length=100)
    commune_name_ar = serializers.CharField(max_length=100, required=False, allow_blank=True)
    price = serializers.IntegerField(min_value=0)
    active = serializers.BooleanField(required=False, default=True)

    def validate_delivery_service(self, value):
        if "ain_temouchent" not in value.supported_types:
            raise serializers.ValidationError(
                "Selected service does not support Ain Temouchent delivery."
            )
        return value


class StopdeskLocationSerializer(serializers.ModelSerializer):
    wilaya_code = serializers.CharField(source="wilaya.code", read_only=True)
    wilaya_name_fr = serializers.CharField(source="wilaya.name_fr", read_only=True)
    wilaya_name_ar = serializers.CharField(source="wilaya.name_ar", read_only=True)
    delivery_service_id = serializers.PrimaryKeyRelatedField(
        source="delivery_service",
        read_only=True,
    )

    class Meta:
        model = StopdeskLocation
        fields = [
            "id",
            "wilaya_code",
            "wilaya_name_fr",
            "wilaya_name_ar",
            "delivery_service_id",
            "stopdesk_id",
            "stopdesk_name_fr",
            "stopdesk_name_ar",
            "price",
            "active",
        ]


class StopdeskLocationWriteSerializer(serializers.Serializer):
    wilaya_code = serializers.CharField(max_length=5)
    delivery_service_id = serializers.PrimaryKeyRelatedField(
        source="delivery_service",
        queryset=DeliveryService.objects.all(),
    )
    stopdesk_name_fr = serializers.CharField(max_length=200)
    stopdesk_name_ar = serializers.CharField(max_length=200, required=False, allow_blank=True)
    price = serializers.IntegerField(min_value=0)
    active = serializers.BooleanField(required=False, default=True)

    def validate_wilaya_code(self, value):
        normalized = normalize_zone_code(value)
        if not Wilaya.objects.filter(code=normalized).exists():
            raise serializers.ValidationError("Unknown zone code.")
        return normalized

    def validate_delivery_service(self, value):
        if "stop_desk" not in value.supported_types:
            raise serializers.ValidationError(
                "Selected service does not support stopdesk delivery."
            )
        return value


class HomeDeliveryRateSerializer(serializers.ModelSerializer):
    wilaya_code = serializers.CharField(source="wilaya.code", read_only=True)
    wilaya_name_fr = serializers.CharField(source="wilaya.name_fr", read_only=True)
    wilaya_name_ar = serializers.CharField(source="wilaya.name_ar", read_only=True)
    delivery_service_id = serializers.PrimaryKeyRelatedField(
        source="delivery_service",
        read_only=True,
    )

    class Meta:
        model = HomeDeliveryRate
        fields = [
            "id",
            "wilaya_code",
            "wilaya_name_fr",
            "wilaya_name_ar",
            "delivery_service_id",
            "price",
            "active",
        ]


class ShippingRateSerializer(serializers.ModelSerializer):
    wilaya_code = serializers.CharField(source="wilaya.code", read_only=True)
    wilaya_name_fr = serializers.CharField(source="wilaya.name_fr", read_only=True)
    wilaya_name_ar = serializers.CharField(source="wilaya.name_ar", read_only=True)

    class Meta:
        model = ShippingRate
        fields = [
            "id",
            "wilaya_code",
            "wilaya_name_fr",
            "wilaya_name_ar",
            "service_type",
            "customer_price",
            "operational_cost",
            "active",
        ]


class CheckoutConfigSerializer(serializers.Serializer):
    delivery_services = DeliveryServiceSerializer(many=True)
    ain_temouchent_communes = AinTemouchentCommuneRateSerializer(many=True)
    stopdesk_locations = StopdeskLocationSerializer(many=True)
    home_delivery_rates = HomeDeliveryRateSerializer(many=True)


class HomeDeliveryRateUpsertSerializer(serializers.Serializer):
    wilaya_code = serializers.CharField(max_length=5)
    delivery_service_id = serializers.PrimaryKeyRelatedField(
        source="delivery_service",
        queryset=DeliveryService.objects.all(),
    )
    price = serializers.IntegerField(min_value=0)
    active = serializers.BooleanField(required=False, default=True)

    def validate_wilaya_code(self, value):
        normalized = normalize_zone_code(value)
        if not Wilaya.objects.filter(code=normalized).exists():
            raise serializers.ValidationError("Unknown zone code.")
        return normalized
