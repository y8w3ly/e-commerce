from collections import defaultdict
from datetime import datetime, timedelta

from django.db.models import Q
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.orders.models import Order, OrderItem
from apps.catalog.models import Product, Category, ProductVariant
from apps.promotions.models import ProductPromotion
from apps.promotions.utils import get_active_promoted_product_ids


def _parse_date(s):
    if not s:
        return None
    return datetime.strptime(s, '%Y-%m-%d').date()


def _get_range_bounds(range_key, filters):
    today = timezone.localdate()
    if range_key == 'today':
        return today, today
    if range_key == '7d':
        return today - timedelta(days=6), today
    if range_key == '30d':
        return today - timedelta(days=29), today
    if range_key == 'month':
        return today.replace(day=1), today
    # custom
    start = _parse_date(filters.get('dateFrom')) or today.replace(day=1)
    end = _parse_date(filters.get('dateTo')) or today
    if start > end:
        start, end = end, start
    return start, end


def _format_currency(value):
    formatted = f"{abs(value):,}".replace(',', ' ')
    return f"{formatted} DZD" if value >= 0 else f"-{formatted} DZD"


def _get_filtered_orders(range_key, filters):
    start, end = _get_range_bounds(range_key, filters)
    qs = Order.objects.prefetch_related('items__product', 'items__variant').filter(
        created_at__date__gte=start, created_at__date__lte=end
    )
    source = filters.get('source', 'all')
    if source != 'all':
        qs = qs.filter(source=source)
    return list(qs), start, end


def _get_active_promotion_count():
    today = timezone.localdate()
    return ProductPromotion.objects.filter(is_active=True).filter(
        Q(starts_at__isnull=True) | Q(starts_at__lte=today)
    ).filter(
        Q(ends_at__isnull=True) | Q(ends_at__gte=today)
    ).count()


def _get_order_date(order):
    if timezone.is_aware(order.created_at):
        return timezone.localtime(order.created_at).date()
    return order.created_at.date()


def _allocate_order_coupon_discount(order):
    items = list(order.items.all())
    subtotal = sum(item.line_total for item in items)
    remaining_discount = max(0, int(order.discount or 0))
    remaining_subtotal = subtotal
    allocations = {}

    for index, item in enumerate(items):
        if remaining_discount <= 0 or remaining_subtotal <= 0:
            allocated = 0
        elif index == len(items) - 1:
            allocated = min(remaining_discount, item.line_total)
        else:
            allocated = round(remaining_discount * item.line_total / remaining_subtotal)
            allocated = max(0, min(allocated, remaining_discount, item.line_total))

        allocations[item.id] = allocated
        remaining_discount -= allocated
        remaining_subtotal -= item.line_total

    return allocations


def _is_item_promoted(item, promoted_ids):
    return (item.product_id in promoted_ids) or (item.final_unit_sold_price < item.unit_sell_price)


def _enrich_items(orders, filters, promoted_ids):
    category_filter = filters.get('category', 'all')
    product_filter = filters.get('productId', 'all')
    promo_filter = filters.get('promotion', 'all')

    product_category_map = {}
    if category_filter != 'all' or True:
        for p in Product.objects.select_related('category').all():
            product_category_map[p.id] = p.category.slug if p.category else None

    lines = []
    for order in orders:
        coupon_allocations = _allocate_order_coupon_discount(order)
        for item in order.items.all():
            is_promoted = _is_item_promoted(item, promoted_ids)
            cat = product_category_map.get(item.product_id)

            if category_filter != 'all' and cat != category_filter:
                continue
            if product_filter != 'all':
                try:
                    if item.product_id != int(product_filter):
                        continue
                except (ValueError, TypeError):
                    continue
            if promo_filter == 'promoted' and not is_promoted:
                continue
            if promo_filter == 'regular' and is_promoted:
                continue

            coupon_discount = coupon_allocations.get(item.id, 0)
            manual_discount = max(0, item.unit_sell_price - item.final_unit_sold_price) * item.quantity
            net_line_revenue = item.line_total - coupon_discount
            gross_profit = net_line_revenue - (item.unit_buy_price * item.quantity)
            lines.append({
                'order': order,
                'item': item,
                'category': cat,
                'is_promoted': is_promoted,
                'net_line_revenue': net_line_revenue,
                'gross_profit': gross_profit,
                'coupon_discount': coupon_discount,
                'manual_discount': manual_discount,
                'discount_value': coupon_discount + manual_discount,
            })
    return lines


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analytics_overview(request):
    range_key = request.query_params.get('range', '30d')
    filters = {
        'category': request.query_params.get('category', 'all'),
        'productId': request.query_params.get('productId', 'all'),
        'source': request.query_params.get('source', 'all'),
        'promotion': request.query_params.get('promotion', 'all'),
        'dateFrom': request.query_params.get('dateFrom', ''),
        'dateTo': request.query_params.get('dateTo', ''),
    }

    orders, start, end = _get_filtered_orders(range_key, filters)
    promoted_ids = set(get_active_promoted_product_ids())
    lines = _enrich_items(orders, filters, promoted_ids)
    realized_lines = [l for l in lines if l['order'].revenue_recognized]
    sold_lines = [l for l in lines if l['order'].fulfillment_status != 'cancelled']

    # KPIs
    non_cancelled = [o for o in orders if o.fulfillment_status != 'cancelled']
    recognized = [o for o in orders if o.revenue_recognized]
    non_cancelled_non_returned = [
        o for o in orders if o.fulfillment_status not in ('cancelled', 'returned')
    ]
    total_orders = len(orders)
    delivered = sum(1 for o in orders if o.fulfillment_status == 'delivered')
    cancelled = sum(1 for o in orders if o.fulfillment_status == 'cancelled')
    avg_order = (
        round(sum((o.subtotal - o.discount) for o in non_cancelled_non_returned) / len(non_cancelled_non_returned))
        if non_cancelled_non_returned
        else 0
    )
    gross_profit = sum(l['gross_profit'] for l in realized_lines)
    coupon_discounts = sum(l['coupon_discount'] for l in realized_lines)
    manual_adjustments = sum(l['manual_discount'] for l in realized_lines)
    total_discounts = coupon_discounts + manual_adjustments
    shipping_collected = sum(o.shipping_fee for o in recognized)
    total_revenue = sum(l['net_line_revenue'] for l in realized_lines)

    kpis = [
        {'id': 'total_revenue', 'labelFr': 'Revenus produits nets', 'labelAr': '\u0625\u064a\u0631\u0627\u062f \u0627\u0644\u0645\u0646\u062a\u062c\u0627\u062a \u0627\u0644\u0635\u0627\u0641\u064a', 'value': total_revenue, 'formattedValue': _format_currency(total_revenue)},
        {'id': 'total_orders', 'labelFr': 'Total commandes', 'labelAr': '\u0625\u062c\u0645\u0627\u0644\u064a \u0627\u0644\u0637\u0644\u0628\u0627\u062a', 'value': total_orders, 'formattedValue': str(total_orders)},
        {'id': 'delivered_orders', 'labelFr': 'Commandes livrees', 'labelAr': '\u0627\u0644\u0637\u0644\u0628\u0627\u062a \u0627\u0644\u0645\u0633\u0644\u0651\u0645\u0629', 'value': delivered, 'formattedValue': str(delivered)},
        {'id': 'cancelled_orders', 'labelFr': 'Commandes annulees', 'labelAr': '\u0627\u0644\u0637\u0644\u0628\u0627\u062a \u0627\u0644\u0645\u0644\u063a\u0627\u0629', 'value': cancelled, 'formattedValue': str(cancelled)},
        {'id': 'average_order_value', 'labelFr': 'Panier moyen', 'labelAr': '\u0645\u062a\u0648\u0633\u0637 \u0642\u064a\u0645\u0629 \u0627\u0644\u0637\u0644\u0628', 'value': avg_order, 'formattedValue': _format_currency(avg_order)},
        {'id': 'gross_profit', 'labelFr': 'Profit brut', 'labelAr': '\u0627\u0644\u0631\u0628\u062d \u0627\u0644\u0625\u062c\u0645\u0627\u0644\u064a', 'value': gross_profit, 'formattedValue': _format_currency(gross_profit)},
        {'id': 'discounts_given', 'labelFr': 'Reductions accordees', 'labelAr': '\u0625\u062c\u0645\u0627\u0644\u064a \u0627\u0644\u062a\u062e\u0641\u064a\u0636\u0627\u062a', 'value': total_discounts, 'formattedValue': _format_currency(total_discounts)},
        {'id': 'shipping_collected', 'labelFr': 'Livraison collectee', 'labelAr': '\u0625\u064a\u0631\u0627\u062f \u0627\u0644\u062a\u0648\u0635\u064a\u0644', 'value': shipping_collected, 'formattedValue': _format_currency(shipping_collected)},
    ]

    # Revenue points
    revenue_by_date = defaultdict(lambda: {'revenue': 0, 'orders': 0, 'grossProfit': 0})
    for order in orders:
        key = _get_order_date(order)
        revenue_by_date[key]['orders'] += 1
    for l in realized_lines:
        key = _get_order_date(l['order'])
        revenue_by_date[key]['revenue'] += l['net_line_revenue']
        revenue_by_date[key]['grossProfit'] += l['gross_profit']

    revenue_points = [
        {'date': key.strftime('%m/%d'), **values}
        for key, values in sorted(revenue_by_date.items())
    ]

    # Top products
    product_agg = defaultdict(lambda: {'unitsSold': 0, 'revenue': 0, 'grossProfit': 0})
    product_meta = {}
    for l in realized_lines:
        pid = l['item'].product_id
        product_agg[pid]['unitsSold'] += l['item'].quantity
        product_agg[pid]['revenue'] += l['net_line_revenue']
        product_agg[pid]['grossProfit'] += l['gross_profit']
        if pid not in product_meta:
            product_meta[pid] = {'name': l['item'].product_name_fr, 'image': l['item'].image, 'category': l['category'] or ''}

    top_products = sorted(
        [{'productId': pid, 'productNameFr': product_meta[pid]['name'], 'image': product_meta[pid]['image'],
          'category': product_meta[pid]['category'], 'averageSoldPrice': round(v['revenue'] / v['unitsSold']) if v['unitsSold'] else 0, **v}
         for pid, v in product_agg.items()],
        key=lambda x: -x['revenue']
    )[:8]

    # Category analytics
    all_categories = list(Category.objects.values_list('slug', flat=True))
    cat_agg = {c: {'unitsSold': 0, 'revenue': 0, 'grossProfit': 0} for c in all_categories}
    total_cat_revenue = sum(l['net_line_revenue'] for l in realized_lines)
    for l in realized_lines:
        cat = l['category']
        if cat and cat in cat_agg:
            cat_agg[cat]['unitsSold'] += l['item'].quantity
            cat_agg[cat]['revenue'] += l['net_line_revenue']
            cat_agg[cat]['grossProfit'] += l['gross_profit']

    categories = sorted(
        [{'category': c, 'salesShare': round(v['revenue'] / total_cat_revenue * 100) if total_cat_revenue else 0, **v}
         for c, v in cat_agg.items()],
        key=lambda x: -x['revenue']
    )

    # Order analytics
    completed = sum(1 for o in orders if o.fulfillment_status == 'completed')
    returned = sum(1 for o in orders if o.fulfillment_status == 'returned')
    pending_count = sum(1 for o in orders if o.fulfillment_status in ('pending', 'confirmed', 'preparing', 'shipped'))

    status_breakdown = defaultdict(int)
    for o in orders:
        status_breakdown[o.fulfillment_status] += 1

    order_analytics = {
        'totalOrders': total_orders,
        'deliveredOrders': delivered,
        'completedOrders': completed,
        'returnedOrders': returned,
        'cancelledOrders': cancelled,
        'pendingOrders': pending_count,
        'averageOrderValue': avg_order,
        'averageItemsPerOrder': (
            round(
                sum(sum(i.quantity for i in o.items.all()) for o in non_cancelled_non_returned)
                / len(non_cancelled_non_returned),
                1,
            )
            if non_cancelled_non_returned
            else 0
        ),
        'onlineOrders': sum(1 for o in orders if o.source == 'online'),
        'inStoreOrders': sum(1 for o in orders if o.source == 'in_store'),
        'cancellationRate': round(cancelled / total_orders * 100) if total_orders else 0,
        'deliveredRate': round((delivered + completed) / total_orders * 100) if total_orders else 0,
        'paidOrders': sum(1 for o in non_cancelled if o.payment_status == 'paid'),
        'unpaidOrders': sum(1 for o in non_cancelled if o.payment_status == 'unpaid'),
        'statusBreakdown': dict(status_breakdown),
    }

    # Revenue accounting
    gross_sales = sum(o.subtotal for o in recognized)
    cogs = sum(l['item'].unit_buy_price * l['item'].quantity for l in realized_lines)
    unpaid_amount = sum(
        o.total for o in non_cancelled if o.payment_status == 'unpaid'
    )
    custom_impact = sum(
        (l['item'].final_unit_sold_price - l['item'].unit_sell_price) * l['item'].quantity
        for l in lines if l['order'].source == 'in_store' and l['order'].fulfillment_status != 'cancelled'
    )

    revenue_accounting = {
        'grossSales': gross_sales,
        'costOfGoodsSold': cogs,
        'grossProfit': sum(l['gross_profit'] for l in realized_lines),
        'discountsGiven': coupon_discounts + manual_adjustments,
        'shippingRevenue': shipping_collected,
        'realizedRevenue': total_revenue,
        'unpaidAmount': unpaid_amount,
        'netRevenueProxy': total_revenue,
        'customSoldPriceImpact': custom_impact,
    }

    # Promotion analytics
    promoted_lines = [l for l in realized_lines if l['is_promoted']]
    promo_revenue = sum(l['net_line_revenue'] for l in promoted_lines)
    promo_profit = sum(l['gross_profit'] for l in promoted_lines)
    coupon_usage = sum(1 for o in non_cancelled if o.discount > 0)
    coupon_total = sum(o.discount for o in non_cancelled)
    profit_without = sum((l['item'].unit_sell_price - l['item'].unit_buy_price) * l['item'].quantity for l in promoted_lines)
    margin_impact = max(0, round((profit_without - promo_profit) / profit_without * 100)) if profit_without > 0 else 0

    top_promoted = sorted(
        [{'productId': pid, 'productNameFr': product_meta.get(pid, {}).get('name', ''),
          'image': product_meta.get(pid, {}).get('image', ''), 'category': product_meta.get(pid, {}).get('category', ''),
          'averageSoldPrice': round(v['revenue'] / v['unitsSold']) if v['unitsSold'] else 0, **v}
         for pid, v in {
             l['item'].product_id: {
                 'unitsSold': sum(x['item'].quantity for x in promoted_lines if x['item'].product_id == l['item'].product_id),
                 'revenue': sum(x['net_line_revenue'] for x in promoted_lines if x['item'].product_id == l['item'].product_id),
                 'grossProfit': sum(x['gross_profit'] for x in promoted_lines if x['item'].product_id == l['item'].product_id),
             } for l in promoted_lines
         }.items()],
        key=lambda x: -x['revenue']
    )[:4]

    promotion_analytics = {
        'activePromotions': _get_active_promotion_count(),
        'promotedProductsRevenue': promo_revenue,
        'promotedProductsProfit': promo_profit,
        'couponUsageCount': coupon_usage,
        'couponDiscountTotal': coupon_total,
        'marginImpactPercent': margin_impact,
        'topPromotedProducts': top_promoted,
    }

    # Inventory signals
    variant_sold = defaultdict(int)
    for l in sold_lines:
        variant_sold[l['item'].variant_id] += l['item'].quantity

    inventory_signals = []
    product_name_map = dict(Product.objects.values_list('id', 'name_fr'))
    for variant in ProductVariant.objects.select_related('color', 'size', 'product').filter(is_active=True):
        sold = variant_sold.get(variant.id, 0)
        label = f"{variant.color.name_fr} / {variant.size.label}"
        signal = None
        if variant.stock_qty == 0 and sold > 0:
            signal = 'out_of_stock'
        elif variant.stock_qty <= 3 and sold >= 2:
            signal = 'low_stock_bestseller'
        elif sold >= 3 and variant.stock_qty <= 5:
            signal = 'fast_moving'
        elif sold <= 1 and variant.stock_qty >= 6:
            signal = 'slow_moving'
        if signal:
            inventory_signals.append({
                'productId': variant.product_id,
                'productNameFr': product_name_map.get(variant.product_id, ''),
                'variantLabel': label,
                'stockQty': variant.stock_qty,
                'unitsSold': sold,
                'signalType': signal,
            })

    priority = {'out_of_stock': 1, 'low_stock_bestseller': 2, 'fast_moving': 3, 'slow_moving': 4}
    inventory_signals.sort(key=lambda s: (priority.get(s['signalType'], 5), -s['unitsSold'], s['stockQty']))
    inventory_signals = inventory_signals[:8]

    # Insights
    insights = []
    if categories and categories[0]['revenue'] > 0:
        insights.append({'id': 'top-category', 'messageFr': f"{categories[0]['category']} genere le plus de revenus sur la periode.",
                         'messageAr': f"{categories[0]['category']} \u062a\u062d\u0642\u0642 \u0623\u0639\u0644\u0649 \u0625\u064a\u0631\u0627\u062f \u062e\u0644\u0627\u0644 \u0647\u0630\u0647 \u0627\u0644\u0641\u062a\u0631\u0629."})
    if top_products and top_products[0]['unitsSold'] > 0:
        insights.append({'id': 'top-product', 'messageFr': f"{top_products[0]['productNameFr']} est le produit le plus vendu.",
                         'messageAr': f"{top_products[0]['productNameFr']} \u0647\u0648 \u0627\u0644\u0645\u0646\u062a\u062c \u0627\u0644\u0623\u0643\u062b\u0631 \u0628\u064a\u0639\u064b\u0627."})
    if order_analytics['cancellationRate'] >= 15:
        insights.append({'id': 'cancellation-rate', 'messageFr': f"Le taux d'annulation atteint {order_analytics['cancellationRate']}%.",
                         'messageAr': f"\u0646\u0633\u0628\u0629 \u0627\u0644\u0625\u0644\u063a\u0627\u0621 \u0628\u0644\u063a\u062a {order_analytics['cancellationRate']}%."})
    else:
        insights.append({'id': 'delivery-rate', 'messageFr': f"{order_analytics['deliveredRate']}% des commandes sont livrees.",
                         'messageAr': f"{order_analytics['deliveredRate']}% \u0645\u0646 \u0627\u0644\u0637\u0644\u0628\u0627\u062a \u062a\u0645 \u062a\u0633\u0644\u064a\u0645\u0647\u0627."})
    if promo_revenue > 0:
        insights.append({'id': 'promotion-impact', 'messageFr': f"Les promotions reduisent la marge d'environ {margin_impact}%.",
                         'messageAr': f"\u0627\u0644\u0639\u0631\u0648\u0636 \u062e\u0641\u0636\u062a \u0647\u0627\u0645\u0634 \u0627\u0644\u0631\u0628\u062d \u0628\u0646\u062d\u0648 {margin_impact}%."})
    if inventory_signals:
        s = inventory_signals[0]
        insights.append({'id': 'inventory-signal', 'messageFr': f"{s['productNameFr']} ({s['variantLabel']}) demande un restock.",
                         'messageAr': f"{s['productNameFr']} ({s['variantLabel']}) \u064a\u062d\u062a\u0627\u062c \u0625\u0639\u0627\u062f\u0629 \u062a\u0632\u0648\u064a\u062f."})

    return Response({
        'kpis': kpis,
        'revenuePoints': revenue_points,
        'topProducts': top_products,
        'categories': categories,
        'orderAnalytics': order_analytics,
        'revenueAccounting': revenue_accounting,
        'promotionAnalytics': promotion_analytics,
        'inventorySignals': inventory_signals,
        'insights': insights[:5],
    })
