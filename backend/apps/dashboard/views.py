from datetime import timedelta

from django.db.models import Count, F, Sum
from django.db.models.functions import TruncDate, TruncHour
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.catalog.models import Product
from apps.orders.models import Order
from apps.promotions.models import FeaturedHomepageProduct, TopBarSettings
from apps.settings_app.models import StoreSettings
from apps.shipping.models import (
    AinTemouchentCommuneRate,
    DeliveryService,
    HomeDeliveryRate,
    StopdeskLocation,
)


STATUS_ORDER = [
    "pending",
    "confirmed",
    "preparing",
    "shipped",
    "delivered",
    "cancelled",
]


def _label(fr, ar):
    return {"fr": fr, "ar": ar}


def _parse_range_key(value):
    return value if value in {"today", "7d", "30d"} else "7d"


def _window_for_range(range_key, now):
    if range_key == "today":
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif range_key == "7d":
        start = (now - timedelta(days=6)).replace(
            hour=0,
            minute=0,
            second=0,
            microsecond=0,
        )
    else:
        start = (now - timedelta(days=29)).replace(
            hour=0,
            minute=0,
            second=0,
            microsecond=0,
        )
    return start, now


def _status_counts_for_queryset(queryset):
    counts = {status: 0 for status in STATUS_ORDER}
    rows = queryset.values("fulfillment_status").annotate(count=Count("id"))
    for row in rows:
        status = row["fulfillment_status"]
        value = row["count"] or 0
        if status == "completed":
            counts["delivered"] += value
        elif status == "returned":
            counts["cancelled"] += value
        elif status in counts:
            counts[status] += value
    return counts


def _sales_points_for_queryset(queryset, range_key):
    if range_key == "today":
        grouped = (
            queryset.annotate(bucket=TruncHour("created_at"))
            .values("bucket")
            .annotate(revenue=Sum("total"), orders=Count("id"))
            .order_by("bucket")
        )
        return [
            {
                "date": timezone.localtime(item["bucket"]).strftime("%Hh"),
                "revenue": item["revenue"] or 0,
                "orders": item["orders"] or 0,
            }
            for item in grouped
            if item["bucket"] is not None
        ]

    grouped = (
        queryset.annotate(bucket=TruncDate("created_at"))
        .values("bucket")
        .annotate(revenue=Sum("total"), orders=Count("id"))
        .order_by("bucket")
    )
    return [
        {
            "date": item["bucket"].strftime("%d %b"),
            "revenue": item["revenue"] or 0,
            "orders": item["orders"] or 0,
        }
        for item in grouped
        if item["bucket"] is not None
    ]


def _percent_delta_label(current, previous):
    if previous <= 0:
        if current <= 0:
            return _label("0% vs période précédente", "0٪ مقارنة بالفترة السابقة")
        return _label("Nouveau", "جديد")

    delta = round(((current - previous) / previous) * 100)
    sign = "+" if delta > 0 else ""
    return _label(
        f"{sign}{delta}% vs période précédente",
        f"{sign}{delta}٪ مقارنة بالفترة السابقة",
    )


def _count_delta_label(current, previous):
    delta = current - previous
    sign = "+" if delta > 0 else ""
    return _label(
        f"{sign}{delta} vs période précédente",
        f"{sign}{delta} مقارنة بالفترة السابقة",
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard_data(request):
    range_key = _parse_range_key(request.query_params.get("range", "7d"))
    now = timezone.now()
    start, end = _window_for_range(range_key, now)
    period = end - start
    previous_start = start - period
    previous_end = start

    current_orders = Order.objects.filter(created_at__gte=start, created_at__lte=end)
    previous_orders = Order.objects.filter(
        created_at__gte=previous_start,
        created_at__lt=previous_end,
    )

    sales = _sales_points_for_queryset(current_orders, range_key)
    current_status_counts = _status_counts_for_queryset(current_orders)
    previous_status_counts = _status_counts_for_queryset(previous_orders)

    order_status = [
        {"status": status, "count": current_status_counts[status]}
        for status in STATUS_ORDER
    ]

    revenue = sum(point["revenue"] for point in sales)
    orders_count = sum(point["orders"] for point in sales)
    pending_orders = current_status_counts["pending"]

    previous_revenue = previous_orders.aggregate(total=Sum("total"))["total"] or 0
    previous_orders_count = previous_orders.count()
    previous_pending = previous_status_counts["pending"]

    kpis = [
        {
            "id": "revenue",
            "label": _label("Revenu", "الإيراد"),
            "value": revenue,
            "format": "currency",
            "delta": _percent_delta_label(revenue, previous_revenue),
            "note": _label("Web + boutique", "المتجر الإلكتروني + المعرض"),
        },
        {
            "id": "orders",
            "label": _label("Commandes", "الطلبات"),
            "value": orders_count,
            "format": "count",
            "delta": _count_delta_label(orders_count, previous_orders_count),
            "note": _label("Toutes sources", "جميع القنوات"),
        },
        {
            "id": "pendingOrders",
            "label": _label("Commandes en attente", "الطلبات المعلقة"),
            "value": pending_orders,
            "format": "count",
            "delta": _count_delta_label(pending_orders, previous_pending),
            "note": _label(
                "A confirmer par téléphone",
                "بانتظار التأكيد الهاتفي",
            ),
        },
    ]

    settings, _ = StoreSettings.objects.get_or_create(pk=1)
    top_bar, _ = TopBarSettings.objects.get_or_create(pk=1)
    published = Product.objects.filter(status="published").count()
    draft = Product.objects.filter(status="draft").count()
    featured_count = FeaturedHomepageProduct.objects.filter(is_active=True).count()
    has_address = bool(settings.address_fr.strip())
    social_count = sum(
        1
        for handle in [
            settings.facebook_handle,
            settings.instagram_handle,
            settings.tiktok_handle,
        ]
        if handle.strip()
    )
    delivery_configured = (
        DeliveryService.objects.filter(active=True).exists()
        and AinTemouchentCommuneRate.objects.filter(active=True).exists()
        and StopdeskLocation.objects.filter(active=True).exists()
        and HomeDeliveryRate.objects.filter(active=True).exists()
    )

    storefront_status = {
        "topBarActive": top_bar.is_visible,
        "featuredProductsConfigured": featured_count,
        "featuredProductsTarget": 4,
        "contactInfoCompleted": has_address,
        "socialLinksCompleted": social_count == 3,
        "deliveryPricingConfigured": delivery_configured,
        "publishedProducts": published,
        "draftProducts": draft,
    }

    promo_count = Product.objects.filter(
        sale_price__isnull=False,
        sale_price__gt=0,
        sale_price__lt=F("sell_price"),
    ).count()

    featured_products = (
        FeaturedHomepageProduct.objects.filter(is_active=True)
        .select_related("product")
        .prefetch_related("product__color_images__color")
        .order_by("order")[:4]
    )

    featured_list = []
    for featured in featured_products:
        image = featured.product.color_images.order_by("-is_primary", "order").first()
        image_url = image.image.url if image and image.image else ""
        featured_list.append(
            {
                "id": str(featured.product.id),
                "nameFr": featured.product.name_fr,
                "image": image_url,
            }
        )

    promotions_snapshot = {
        "productsOnSale": promo_count,
        "topBarActive": top_bar.is_visible,
        "featuredHomepageProducts": featured_list,
    }

    return Response(
        {
            "kpis": kpis,
            "sales": sales,
            "orderStatus": order_status,
            "storefrontStatus": storefront_status,
            "promotions": promotions_snapshot,
        }
    )
