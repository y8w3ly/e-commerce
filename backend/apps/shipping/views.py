from django.db import IntegrityError
from django.utils.text import slugify
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import (
    AinTemouchentCommuneRate,
    DeliveryService,
    HomeDeliveryRate,
    ShippingRate,
    StopdeskLocation,
    Wilaya,
)
from .serializers import (
    AinTemouchentCommuneRateSerializer,
    AinTemouchentCommuneWriteSerializer,
    DeliveryServiceSerializer,
    DeliveryServiceWriteSerializer,
    HomeDeliveryRateSerializer,
    HomeDeliveryRateUpsertSerializer,
    StopdeskLocationSerializer,
    StopdeskLocationWriteSerializer,
    WilayaSerializer,
    WilayaWriteSerializer,
)
from .utils import (
    build_unique_commune_code,
    build_unique_stopdesk_id,
    is_official_wilaya_code,
)


@api_view(["GET"])
@permission_classes([AllowAny])
def checkout_config(request):
    active_services = DeliveryService.objects.filter(active=True)
    data = {
        "delivery_services": DeliveryServiceSerializer(
            active_services.order_by("name_fr", "id"),
            many=True,
        ).data,
        "ain_temouchent_communes": AinTemouchentCommuneRateSerializer(
            AinTemouchentCommuneRate.objects.filter(
                active=True,
                delivery_service__active=True,
            )
            .select_related("delivery_service")
            .order_by("delivery_service__name_fr", "commune_name_fr", "id"),
            many=True,
        ).data,
        "stopdesk_locations": StopdeskLocationSerializer(
            StopdeskLocation.objects.filter(
                active=True,
                delivery_service__active=True,
                wilaya__active=True,
            )
            .select_related("wilaya", "delivery_service")
            .order_by(
                "delivery_service__name_fr",
                "wilaya__code",
                "stopdesk_name_fr",
                "id",
            ),
            many=True,
        ).data,
        "home_delivery_rates": HomeDeliveryRateSerializer(
            HomeDeliveryRate.objects.filter(
                active=True,
                delivery_service__active=True,
                wilaya__active=True,
            )
            .select_related("wilaya", "delivery_service")
            .order_by("delivery_service__name_fr", "wilaya__code", "id"),
            many=True,
        ).data,
    }
    return Response(data)


@api_view(["POST"])
@permission_classes([AllowAny])
def shipping_quote(request):
    wilaya_code = request.data.get("wilayaCode", "")
    service_type = request.data.get("serviceType", "")
    try:
        rate = ShippingRate.objects.get(
            wilaya__code=wilaya_code,
            service_type=service_type,
            active=True,
        )
        return Response(
            {
                "wilayaCode": wilaya_code,
                "serviceType": service_type,
                "customerPrice": rate.customer_price,
                "operationalCost": rate.operational_cost,
                "active": rate.active,
            }
        )
    except ShippingRate.DoesNotExist:
        return Response({"customerPrice": 0, "operationalCost": 0, "active": False})


def _build_unique_service_slug(name_fr, exclude_pk=None):
    base_slug = slugify(name_fr) or "service"
    slug = base_slug
    suffix = 2
    queryset = DeliveryService.objects.all()
    if exclude_pk is not None:
        queryset = queryset.exclude(pk=exclude_pk)
    while queryset.filter(slug=slug).exists():
        slug = f"{base_slug}-{suffix}"
        suffix += 1
    return slug


def _admin_shipping_payload():
    return {
        "wilayas": WilayaSerializer(
            Wilaya.objects.order_by("code", "id"),
            many=True,
        ).data,
        "delivery_services": DeliveryServiceSerializer(
            DeliveryService.objects.order_by("name_fr", "id"),
            many=True,
        ).data,
        "ain_temouchent_communes": AinTemouchentCommuneRateSerializer(
            AinTemouchentCommuneRate.objects.select_related("delivery_service").order_by(
                "delivery_service__name_fr",
                "commune_name_fr",
                "id",
            ),
            many=True,
        ).data,
        "stopdesk_locations": StopdeskLocationSerializer(
            StopdeskLocation.objects.select_related("wilaya", "delivery_service").order_by(
                "delivery_service__name_fr",
                "wilaya__code",
                "stopdesk_name_fr",
                "id",
            ),
            many=True,
        ).data,
        "home_delivery_rates": HomeDeliveryRateSerializer(
            HomeDeliveryRate.objects.select_related("wilaya", "delivery_service").order_by(
                "delivery_service__name_fr",
                "wilaya__code",
                "id",
            ),
            many=True,
        ).data,
    }


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def admin_shipping_overview(request):
    return Response(_admin_shipping_payload())


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def admin_delivery_service_create(request):
    serializer = DeliveryServiceWriteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    service = DeliveryService.objects.create(
        slug=_build_unique_service_slug(data["name_fr"]),
        name_fr=data["name_fr"].strip(),
        name_ar=data.get("name_ar", "").strip(),
        supported_types=data["supported_types"],
        active=data.get("active", True),
    )
    return Response(DeliveryServiceSerializer(service).data, status=status.HTTP_201_CREATED)


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def admin_delivery_service_detail(request, pk):
    try:
        service = DeliveryService.objects.get(pk=pk)
    except DeliveryService.DoesNotExist:
        return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "DELETE":
        service.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = DeliveryServiceWriteSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    previous_types = set(service.supported_types)

    if "name_fr" in data:
        service.name_fr = data["name_fr"].strip()
    if "name_ar" in data:
        service.name_ar = data["name_ar"].strip()
    if "supported_types" in data:
        service.supported_types = data["supported_types"]
    if "active" in data:
        service.active = data["active"]
    service.save()

    next_types = set(service.supported_types)
    removed_types = previous_types - next_types
    if "home_delivery" in removed_types:
        service.home_delivery_rates.all().delete()
    if "stop_desk" in removed_types:
        service.stopdesks.all().delete()
    if "ain_temouchent" in removed_types:
        service.commune_rates.all().delete()

    return Response(DeliveryServiceSerializer(service).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def admin_wilaya_create(request):
    serializer = WilayaWriteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    if is_official_wilaya_code(data["code"]):
        return Response(
            {"code": ["Official wilayas are already bootstrapped and cannot be created manually."]},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if Wilaya.objects.filter(code=data["code"]).exists():
        return Response(
            {"code": ["A zone with this code already exists."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    wilaya = Wilaya.objects.create(
        code=data["code"],
        name_fr=data["name_fr"].strip(),
        name_ar=data.get("name_ar", "").strip(),
        active=data.get("active", True),
    )
    return Response(WilayaSerializer(wilaya).data, status=status.HTTP_201_CREATED)


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def admin_wilaya_detail(request, pk):
    try:
        wilaya = Wilaya.objects.get(pk=pk)
    except Wilaya.DoesNotExist:
        return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)

    if is_official_wilaya_code(wilaya.code):
        return Response(
            {"detail": "Official wilayas are managed by the shipping bootstrap."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if request.method == "DELETE":
        wilaya.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = WilayaWriteSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    if "code" in data and data["code"] != wilaya.code:
        if is_official_wilaya_code(data["code"]):
            return Response(
                {"code": ["This code belongs to an official wilaya."]},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if Wilaya.objects.exclude(pk=wilaya.pk).filter(code=data["code"]).exists():
            return Response(
                {"code": ["A zone with this code already exists."]},
                status=status.HTTP_400_BAD_REQUEST,
            )
        wilaya.code = data["code"]
    if "name_fr" in data:
        wilaya.name_fr = data["name_fr"].strip()
    if "name_ar" in data:
        wilaya.name_ar = data["name_ar"].strip()
    if "active" in data:
        wilaya.active = data["active"]
    wilaya.save()

    return Response(WilayaSerializer(wilaya).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def admin_ain_temouchent_commune_create(request):
    serializer = AinTemouchentCommuneWriteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    delivery_service = data["delivery_service"]

    commune = AinTemouchentCommuneRate.objects.create(
        delivery_service=delivery_service,
        commune_code=build_unique_commune_code(delivery_service, data["commune_name_fr"]),
        commune_name_fr=data["commune_name_fr"].strip(),
        commune_name_ar=data.get("commune_name_ar", "").strip(),
        price=data["price"],
        active=data.get("active", True),
    )
    return Response(
        AinTemouchentCommuneRateSerializer(commune).data,
        status=status.HTTP_201_CREATED,
    )


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def admin_ain_temouchent_commune_detail(request, pk):
    try:
        commune = AinTemouchentCommuneRate.objects.get(pk=pk)
    except AinTemouchentCommuneRate.DoesNotExist:
        return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "DELETE":
        commune.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = AinTemouchentCommuneWriteSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    if "delivery_service" in data:
        conflict = AinTemouchentCommuneRate.objects.exclude(pk=commune.pk).filter(
            delivery_service=data["delivery_service"],
            commune_code=commune.commune_code,
        )
        if conflict.exists():
            return Response(
                {"delivery_service_id": ["This place already exists for the selected service."]},
                status=status.HTTP_400_BAD_REQUEST,
            )
        commune.delivery_service = data["delivery_service"]
    if "commune_name_fr" in data:
        commune.commune_name_fr = data["commune_name_fr"].strip()
    if "commune_name_ar" in data:
        commune.commune_name_ar = data["commune_name_ar"].strip()
    if "price" in data:
        commune.price = data["price"]
    if "active" in data:
        commune.active = data["active"]

    try:
        commune.save()
    except IntegrityError:
        return Response(
            {"detail": "This place could not be saved."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    return Response(AinTemouchentCommuneRateSerializer(commune).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def admin_stopdesk_location_create(request):
    serializer = StopdeskLocationWriteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    wilaya = Wilaya.objects.get(code=data["wilaya_code"])
    delivery_service = data["delivery_service"]

    location = StopdeskLocation.objects.create(
        wilaya=wilaya,
        delivery_service=delivery_service,
        stopdesk_id=build_unique_stopdesk_id(
            delivery_service,
            wilaya,
            data["stopdesk_name_fr"],
        ),
        stopdesk_name_fr=data["stopdesk_name_fr"].strip(),
        stopdesk_name_ar=data.get("stopdesk_name_ar", "").strip(),
        price=data["price"],
        active=data.get("active", True),
    )
    return Response(
        StopdeskLocationSerializer(location).data,
        status=status.HTTP_201_CREATED,
    )


@api_view(["PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def admin_stopdesk_location_detail(request, pk):
    try:
        location = StopdeskLocation.objects.get(pk=pk)
    except StopdeskLocation.DoesNotExist:
        return Response({"detail": "not found"}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "DELETE":
        location.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    serializer = StopdeskLocationWriteSerializer(data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    if "wilaya_code" in data:
        location.wilaya = Wilaya.objects.get(code=data["wilaya_code"])
    if "delivery_service" in data:
        location.delivery_service = data["delivery_service"]
    if "stopdesk_name_fr" in data:
        location.stopdesk_name_fr = data["stopdesk_name_fr"].strip()
    if "stopdesk_name_ar" in data:
        location.stopdesk_name_ar = data["stopdesk_name_ar"].strip()
    if "price" in data:
        location.price = data["price"]
    if "active" in data:
        location.active = data["active"]
    location.save()

    return Response(StopdeskLocationSerializer(location).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def admin_home_delivery_rate_upsert(request):
    serializer = HomeDeliveryRateUpsertSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    service = data["delivery_service"]
    if "home_delivery" not in service.supported_types:
        return Response(
            {"delivery_service_id": ["Selected service does not support home delivery."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    wilaya = Wilaya.objects.get(code=data["wilaya_code"])
    rate, created = HomeDeliveryRate.objects.update_or_create(
        wilaya=wilaya,
        delivery_service=service,
        defaults={
            "price": data["price"],
            "active": data.get("active", True),
        },
    )
    return Response(
        HomeDeliveryRateSerializer(rate).data,
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
    )
