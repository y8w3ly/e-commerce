from django.db.models import Q
from django.utils import timezone

from .models import ProductPromotion


def _is_promotion_active(promotion, today):
    if not promotion.is_active:
        return False
    if promotion.starts_at and promotion.starts_at > today:
        return False
    if promotion.ends_at and promotion.ends_at < today:
        return False
    return True


def get_active_promotions_for_product(product):
    today = timezone.now().date()
    promotions = [
        promotion
        for promotion in product.product_promotions.all()
        if _is_promotion_active(promotion, today)
    ]
    promotions.sort(
        key=lambda promotion: (float(promotion.percentage), promotion.id),
        reverse=True,
    )
    return promotions


def get_primary_active_promotion(product):
    promotions = get_active_promotions_for_product(product)
    return promotions[0] if promotions else None


def resolve_storefront_variant_pricing(product, variant):
    current_price = variant.price
    compare_at_price = None
    promotion = None

    if variant.compare_at_price and variant.compare_at_price > variant.price:
        compare_at_price = variant.compare_at_price
    elif product.sale_price and product.sale_price < product.sell_price and variant.price < product.sell_price:
        compare_at_price = product.sell_price
    else:
        promotion = get_primary_active_promotion(product)
        if promotion:
            discounted_price = round(current_price * (1 - float(promotion.percentage) / 100))
            if discounted_price < current_price:
                compare_at_price = current_price
                current_price = discounted_price

    return current_price, compare_at_price, promotion


def get_active_promoted_product_ids():
    today = timezone.now().date()
    return list(
        ProductPromotion.objects.filter(is_active=True)
        .filter(
            Q(starts_at__isnull=True) | Q(starts_at__lte=today),
        )
        .filter(
            Q(ends_at__isnull=True) | Q(ends_at__gte=today),
        )
        .values_list('products__id', flat=True)
        .distinct()
    )
