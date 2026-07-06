from django.utils.text import slugify

from .models import AinTemouchentCommuneRate, StopdeskLocation
from .reference_data import WILAYA_BY_CODE


OFFICIAL_WILAYA_CODES = frozenset(WILAYA_BY_CODE.keys())


def is_official_wilaya_code(code: str) -> bool:
    return code in OFFICIAL_WILAYA_CODES


def normalize_zone_code(value: str) -> str:
    code = value.strip().upper()
    if code.isdigit() and len(code) == 1:
        return code.zfill(2)
    return code


def _build_unique_value(base_value: str, exists) -> str:
    candidate = base_value
    suffix = 2
    while exists(candidate):
        candidate = f"{base_value}-{suffix}"
        suffix += 1
    return candidate


def build_unique_commune_code(
    delivery_service,
    name_fr: str,
    exclude_pk=None,
) -> str:
    base_slug = slugify(name_fr) or "place"
    base_value = f"{delivery_service.slug}-{base_slug}"

    def exists(candidate: str) -> bool:
        queryset = AinTemouchentCommuneRate.objects.filter(
            delivery_service=delivery_service,
            commune_code=candidate,
        )
        if exclude_pk is not None:
            queryset = queryset.exclude(pk=exclude_pk)
        return queryset.exists()

    return _build_unique_value(base_value, exists)


def build_unique_stopdesk_id(
    delivery_service,
    wilaya,
    name_fr: str,
    exclude_pk=None,
) -> str:
    base_slug = slugify(name_fr) or "stopdesk"
    base_value = f"{delivery_service.slug}-{wilaya.code}-{base_slug}"

    def exists(candidate: str) -> bool:
        queryset = StopdeskLocation.objects.filter(stopdesk_id=candidate)
        if exclude_pk is not None:
            queryset = queryset.exclude(pk=exclude_pk)
        return queryset.exists()

    return _build_unique_value(base_value, exists)
