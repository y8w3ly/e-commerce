from .models import (
    AinTemouchentCommuneRate,
    DeliveryService,
    HomeDeliveryRate,
    StopdeskLocation,
    Wilaya,
)
from .reference_data import (
    AIN_TEMOUCHENT_STARTER_COMMUNES,
    ALGERIA_WILAYAS,
    DEFAULT_DELIVERY_SERVICES,
    STOPDESK_DOUBLE_WILAYA_CODES,
    STOPDESK_PRICE_OFFSETS,
    get_example_home_delivery_price,
)


def bootstrap_shipping():
    summary = {
        "wilayas_created": 0,
        "services_created": 0,
        "communes_created": 0,
        "home_rates_created": 0,
        "stopdesks_created": 0,
    }

    for item in ALGERIA_WILAYAS:
        wilaya, created = Wilaya.objects.get_or_create(
            code=item["code"],
            defaults={
                "name_fr": item["name_fr"],
                "name_ar": item["name_ar"],
                "active": True,
            },
        )
        if created:
            summary["wilayas_created"] += 1
            continue

        changed_fields = []
        if wilaya.name_fr != item["name_fr"]:
            wilaya.name_fr = item["name_fr"]
            changed_fields.append("name_fr")
        if wilaya.name_ar != item["name_ar"]:
            wilaya.name_ar = item["name_ar"]
            changed_fields.append("name_ar")
        if not wilaya.active:
            wilaya.active = True
            changed_fields.append("active")
        if changed_fields:
            wilaya.save(update_fields=changed_fields)

    services = {}
    for item in DEFAULT_DELIVERY_SERVICES:
        service, created = DeliveryService.objects.get_or_create(
            slug=item["slug"],
            defaults={
                "name_fr": item["name_fr"],
                "name_ar": item["name_ar"],
                "supported_types": item["supported_types"],
                "active": item["active"],
            },
        )
        services[item["slug"]] = service
        if created:
            summary["services_created"] += 1
            continue

        changed_fields = []
        if service.name_fr != item["name_fr"]:
            service.name_fr = item["name_fr"]
            changed_fields.append("name_fr")
        if service.name_ar != item["name_ar"]:
            service.name_ar = item["name_ar"]
            changed_fields.append("name_ar")
        if service.supported_types != item["supported_types"]:
            service.supported_types = item["supported_types"]
            changed_fields.append("supported_types")
        if service.active != item["active"]:
            service.active = item["active"]
            changed_fields.append("active")
        if changed_fields:
            service.save(update_fields=changed_fields)

    boutique_service = services.get("livraison-boutique")
    zr_express_service = services.get("zr-express")

    if boutique_service:
        for item in AIN_TEMOUCHENT_STARTER_COMMUNES:
            commune, created = AinTemouchentCommuneRate.objects.get_or_create(
                delivery_service=boutique_service,
                commune_code=item["commune_code"],
                defaults={
                    "commune_name_fr": item["name_fr"],
                    "commune_name_ar": item["name_ar"],
                    "price": item["price"],
                    "active": True,
                },
            )
            if created:
                summary["communes_created"] += 1
                continue

            changed_fields = []
            if commune.commune_name_fr != item["name_fr"]:
                commune.commune_name_fr = item["name_fr"]
                changed_fields.append("commune_name_fr")
            if commune.commune_name_ar != item["name_ar"]:
                commune.commune_name_ar = item["name_ar"]
                changed_fields.append("commune_name_ar")
            if commune.price == 0 and item["price"] != 0:
                commune.price = item["price"]
                changed_fields.append("price")
            if changed_fields:
                commune.save(update_fields=changed_fields)

    if zr_express_service:
        for item in ALGERIA_WILAYAS:
            wilaya = Wilaya.objects.get(code=item["code"])
            home_price = get_example_home_delivery_price(wilaya.code)
            _home_rate, created = HomeDeliveryRate.objects.update_or_create(
                wilaya=wilaya,
                delivery_service=zr_express_service,
                defaults={
                    "price": home_price,
                    "active": True,
                },
            )
            if created:
                summary["home_rates_created"] += 1

            stopdesk_variants = STOPDESK_PRICE_OFFSETS[:1]
            if wilaya.code in STOPDESK_DOUBLE_WILAYA_CODES:
                stopdesk_variants = STOPDESK_PRICE_OFFSETS

            for variant in stopdesk_variants:
                stopdesk_id = f"{zr_express_service.slug}-{wilaya.code}-{variant['suffix']}"
                _stopdesk, created = StopdeskLocation.objects.update_or_create(
                    stopdesk_id=stopdesk_id,
                    defaults={
                        "wilaya": wilaya,
                        "delivery_service": zr_express_service,
                        "stopdesk_name_fr": variant["name_fr"],
                        "stopdesk_name_ar": variant["name_ar"],
                        "price": max(200, home_price + variant["price_delta"]),
                        "active": True,
                    },
                )
                if created:
                    summary["stopdesks_created"] += 1

    return summary
