from django.db import transaction
from django.db.models import Q, Sum
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status

from .models import Order, OrderItem
from .serializers import AdminOrderSerializer, OrderStatsSerializer, CheckoutSubmitSerializer, InStoreSaleSerializer
from apps.catalog.models import Product, ProductVariant
from apps.promotions.utils import resolve_storefront_variant_pricing
from config.pagination import DefaultPageNumberPagination


def _serialize_order(order, request=None):
    order.refresh_from_db()
    # Prefetch items
    return AdminOrderSerializer(order, context={'request': request}).data


def _apply_stock(order):
    """Decrement variant stock for all order items."""
    if order.stock_applied:
        return
    for item in order.items.select_related('variant').all():
        if item.variant:
            variant = ProductVariant.objects.select_for_update().get(pk=item.variant_id)
            if variant.stock_qty < item.quantity:
                raise ValueError('insufficient-stock')
            variant.stock_qty -= item.quantity
            variant.save()
    order.stock_applied = True
    order.save()


def _restore_stock(order):
    """Restore variant stock for all order items."""
    if not order.stock_applied:
        return
    for item in order.items.select_related('variant').all():
        if item.variant:
            variant = ProductVariant.objects.select_for_update().get(pk=item.variant_id)
            variant.stock_qty += item.quantity
            variant.save()
    order.stock_applied = False
    order.save()


def _recognize_revenue(order):
    order.revenue_recognized = True
    order.save()


def _clear_revenue(order):
    order.revenue_recognized = False
    order.save()


def _generate_order_number(prefix='ZM'):
    last = Order.objects.filter(order_number__startswith=f'{prefix}-').order_by('-id').first()
    if last:
        try:
            num = int(last.order_number.split('-')[1]) + 1
        except (IndexError, ValueError):
            num = 1001
    else:
        num = 1001
    return f'{prefix}-{num}'


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def order_list(request):
    qs = Order.objects.prefetch_related('items').all()

    order_number = request.query_params.get('orderNumber', '').strip()
    if order_number:
        qs = qs.filter(order_number__icontains=order_number)

    customer_name = request.query_params.get('customerName', '').strip()
    if customer_name:
        qs = qs.filter(customer_name__icontains=customer_name)

    phone = request.query_params.get('phone', '').strip()
    if phone:
        qs = qs.filter(phone__icontains=phone)

    fulfillment_status = request.query_params.get('fulfillmentStatus', 'all')
    if fulfillment_status != 'all':
        qs = qs.filter(fulfillment_status=fulfillment_status)

    payment_status = request.query_params.get('paymentStatus', 'all')
    if payment_status != 'all':
        qs = qs.filter(payment_status=payment_status)

    source = request.query_params.get('source', 'all')
    if source != 'all':
        qs = qs.filter(source=source)

    date_from = request.query_params.get('dateFrom', '').strip()
    if date_from:
        qs = qs.filter(created_at__date__gte=date_from)

    date_to = request.query_params.get('dateTo', '').strip()
    if date_to:
        qs = qs.filter(created_at__date__lte=date_to)

    paginator = DefaultPageNumberPagination()
    page = paginator.paginate_queryset(qs, request)
    if page is not None:
        serializer = AdminOrderSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    serializer = AdminOrderSerializer(qs, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def order_detail(request, pk):
    try:
        order = Order.objects.prefetch_related('items').get(pk=pk)
    except Order.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    return Response(AdminOrderSerializer(order, context={'request': request}).data)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def order_delete(request, pk):
    try:
        order = Order.objects.prefetch_related('items').get(pk=pk)
    except Order.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    with transaction.atomic():
        if order.stock_applied:
            _restore_stock(order)
        order.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def order_stats(request):
    qs = Order.objects.all()
    today = timezone.now().date()
    today_orders = qs.filter(created_at__date=today)
    data = {
        'total_orders': qs.count(),
        'pending_orders': qs.filter(fulfillment_status='pending').count(),
        'delivered_orders': qs.filter(fulfillment_status='delivered').count(),
        'cancelled_orders': qs.filter(fulfillment_status='cancelled').count(),
        'today_sales_count': today_orders.exclude(fulfillment_status='cancelled').count(),
        'today_revenue': today_orders.filter(revenue_recognized=True).aggregate(
            total=Sum('total')
        )['total'] or 0,
    }
    return Response(data)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_order_status(request, pk):
    try:
        order = Order.objects.prefetch_related('items').get(pk=pk)
    except Order.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)

    next_status = request.data.get('fulfillment_status')
    if not next_status:
        return Response({'detail': 'fulfillment_status required'}, status=400)

    if order.fulfillment_status == next_status:
        return Response(_serialize_order(order, request))

    with transaction.atomic():
        if next_status in ('cancelled', 'returned'):
            _restore_stock(order)
            _clear_revenue(order)
            order.fulfillment_status = next_status
            order.save()
        else:
            if not order.stock_applied:
                _apply_stock(order)
            order.fulfillment_status = next_status
            if next_status in ('delivered', 'completed'):
                order.revenue_recognized = True
            else:
                order.revenue_recognized = False
            order.save()

    return Response(_serialize_order(order, request))


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_payment_status(request, pk):
    try:
        order = Order.objects.get(pk=pk)
    except Order.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    order.payment_status = request.data.get('payment_status', order.payment_status)
    order.save()
    return Response(_serialize_order(order, request))


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_order_notes(request, pk):
    try:
        order = Order.objects.get(pk=pk)
    except Order.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)
    order.notes = request.data.get('notes', '').strip()
    order.save()
    return Response(_serialize_order(order, request))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_order_item(request, pk):
    try:
        order = Order.objects.prefetch_related('items').get(pk=pk)
    except Order.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)

    variant_id = request.data.get('variant_id')
    quantity = int(request.data.get('quantity', 1))
    custom_sold_price = request.data.get('custom_sold_price')

    try:
        variant = ProductVariant.objects.select_related('product', 'color', 'size').get(pk=variant_id)
    except ProductVariant.DoesNotExist:
        return Response({'detail': 'variant not found'}, status=404)

    with transaction.atomic():
        if order.stock_applied:
            v = ProductVariant.objects.select_for_update().get(pk=variant_id)
            if v.stock_qty < quantity:
                return Response({'detail': 'insufficient-stock'}, status=400)
            v.stock_qty -= quantity
            v.save()

        unit_sell_price, _, _ = resolve_storefront_variant_pricing(variant.product, variant)
        final_price = int(custom_sold_price) if custom_sold_price else unit_sell_price
        buy_price = variant.product.buy_price if variant.product else round(unit_sell_price * 0.48)

        existing = order.items.filter(variant_id=variant_id).first()
        if existing:
            existing.quantity += quantity
            existing.line_total = existing.final_unit_sold_price * existing.quantity
            existing.save()
        else:
            img = ''
            ci = variant.product.color_images.filter(color=variant.color).order_by('-is_primary', 'order').first()
            if ci and ci.image:
                img = ci.image.url

            OrderItem.objects.create(
                order=order,
                product=variant.product,
                variant=variant,
                product_slug=variant.product.slug,
                product_name_fr=variant.product.name_fr,
                image=img,
                color=variant.color.name_fr,
                size=variant.size.label,
                quantity=quantity,
                unit_buy_price=buy_price,
                unit_sell_price=unit_sell_price,
                final_unit_sold_price=final_price,
                line_total=final_price * quantity,
            )

        # Recalculate totals
        items = order.items.all()
        order.subtotal = sum(i.line_total for i in items)
        order.total = order.subtotal + order.shipping_fee - order.discount
        order.save()

    return Response(_serialize_order(order, request))


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def remove_order_item(request, pk, item_id):
    try:
        order = Order.objects.prefetch_related('items').get(pk=pk)
    except Order.DoesNotExist:
        return Response({'detail': 'not found'}, status=404)

    try:
        item = order.items.get(pk=item_id)
    except OrderItem.DoesNotExist:
        return Response({'detail': 'item not found'}, status=404)

    if order.items.count() <= 1:
        return Response({'detail': 'cannot-remove-last-item'}, status=400)

    with transaction.atomic():
        if order.stock_applied and item.variant_id:
            v = ProductVariant.objects.select_for_update().get(pk=item.variant_id)
            v.stock_qty += item.quantity
            v.save()

        item.delete()

        items = order.items.all()
        order.subtotal = sum(i.line_total for i in items)
        order.total = order.subtotal + order.shipping_fee - order.discount
        order.save()

    return Response(_serialize_order(order, request))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def in_store_sale(request):
    serializer = InStoreSaleSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    d = serializer.validated_data

    try:
        product = Product.objects.get(pk=d['product_id'])
        variant = ProductVariant.objects.select_related('color', 'size').get(pk=d['variant_id'])
    except (Product.DoesNotExist, ProductVariant.DoesNotExist):
        return Response({'detail': 'product or variant not found'}, status=404)

    with transaction.atomic():
        v = ProductVariant.objects.select_for_update().get(pk=variant.pk)
        if v.stock_qty < d['quantity']:
            return Response({'detail': 'insufficient-stock'}, status=400)

        unit_sell_price, _, _ = resolve_storefront_variant_pricing(product, variant)
        final_price = d.get('custom_sold_price') or unit_sell_price
        buy_price = product.buy_price or round(unit_sell_price * 0.48)

        order_number = _generate_order_number('VB')
        order = Order.objects.create(
            order_number=order_number,
            source='in_store',
            created_at=timezone.now(),
            customer_name='Vente boutique',
            phone='0560000000',
            subtotal=final_price * d['quantity'],
            shipping_fee=0,
            discount=0,
            total=final_price * d['quantity'],
            payment_method='cash_in_store',
            payment_status='paid',
            fulfillment_status='delivered',
            notes=d.get('note', '').strip(),
            stock_applied=False,
            revenue_recognized=False,
        )

        img = ''
        ci = product.color_images.filter(color=variant.color).order_by('-is_primary', 'order').first()
        if ci and ci.image:
            img = ci.image.url

        OrderItem.objects.create(
            order=order,
            product=product,
            variant=variant,
            product_slug=product.slug,
            product_name_fr=product.name_fr,
            image=img,
            color=variant.color.name_fr,
            size=variant.size.label,
            quantity=d['quantity'],
            unit_buy_price=buy_price,
            unit_sell_price=unit_sell_price,
            final_unit_sold_price=final_price,
            line_total=final_price * d['quantity'],
        )

        _apply_stock(order)
        _recognize_revenue(order)

    return Response(_serialize_order(order, request), status=201)


@api_view(['POST'])
@permission_classes([AllowAny])
def checkout_submit(request):
    serializer = CheckoutSubmitSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    d = serializer.validated_data

    # Resolve delivery fee
    shipping_fee = 0
    wilaya_name_fr = ''
    wilaya_name_ar = ''
    commune_name_fr = ''
    commune_name_ar = ''
    stopdesk_name_fr = ''
    stopdesk_name_ar = ''

    if d['service_type'] == 'ain_temouchent':
        from apps.shipping.models import AinTemouchentCommuneRate
        commune_code = d.get('commune_code', '')
        delivery_service_id = d.get('delivery_service_id', '')
        rate = AinTemouchentCommuneRate.objects.filter(
            commune_code=commune_code,
            delivery_service_id=delivery_service_id,
            active=True,
        ).first()
        if rate:
            shipping_fee = rate.price
            commune_name_fr = rate.commune_name_fr
            commune_name_ar = rate.commune_name_ar
    elif d['service_type'] == 'stop_desk':
        from apps.shipping.models import StopdeskLocation
        stopdesk_id = d.get('stopdesk_id', '')
        delivery_service_id = d.get('delivery_service_id', '')
        loc = StopdeskLocation.objects.select_related('wilaya').filter(
            stopdesk_id=stopdesk_id,
            delivery_service_id=delivery_service_id,
            active=True,
        ).first()
        if loc:
            shipping_fee = loc.price
            wilaya_name_fr = loc.wilaya.name_fr
            wilaya_name_ar = loc.wilaya.name_ar
            stopdesk_name_fr = loc.stopdesk_name_fr
            stopdesk_name_ar = loc.stopdesk_name_ar
    elif d['service_type'] == 'home_delivery':
        from apps.shipping.models import HomeDeliveryRate, Wilaya
        wilaya_code = d.get('wilaya_code', '')
        delivery_service_id = d.get('delivery_service_id', '')
        rate = HomeDeliveryRate.objects.select_related('wilaya').filter(
            wilaya__code=wilaya_code,
            delivery_service_id=delivery_service_id,
            active=True,
        ).first()
        if rate:
            shipping_fee = rate.price
            wilaya_name_fr = rate.wilaya.name_fr
            wilaya_name_ar = rate.wilaya.name_ar

    # Apply coupon
    discount = 0
    coupon_code = d.get('coupon_code', '').strip()
    subtotal = 0

    # Resolve items & calculate subtotal
    item_data_list = []
    for item_input in d['items']:
        variant_id = item_input['variantId']
        quantity = int(item_input['quantity'])
        try:
            variant = ProductVariant.objects.select_related('product', 'color', 'size').get(pk=variant_id)
        except ProductVariant.DoesNotExist:
            return Response({'detail': f'variant {variant_id} not found'}, status=400)
        item_data_list.append((variant, quantity))
        unit_sell_price, _, _ = resolve_storefront_variant_pricing(variant.product, variant)
        subtotal += unit_sell_price * quantity

    with transaction.atomic():
        if coupon_code:
            from apps.promotions.models import Coupon
            try:
                coupon = Coupon.objects.select_for_update().get(code__iexact=coupon_code)
                if coupon.is_usable:
                    if not coupon.minimum_order_value or subtotal >= coupon.minimum_order_value:
                        if coupon.type == 'percentage':
                            discount = min(subtotal, round(subtotal * float(coupon.value) / 100))
                        else:
                            discount = min(subtotal, int(coupon.value))
                        coupon.used_count += 1
                        coupon.save(update_fields=['used_count'])
            except Coupon.DoesNotExist:
                pass

        total = subtotal + shipping_fee - discount

        order_number = _generate_order_number('ZM')
        order = Order.objects.create(
            order_number=order_number,
            source='online',
            created_at=timezone.now(),
            customer_name=d['customer_name'],
            phone=d['phone'],
            wilaya_code=d.get('wilaya_code', ''),
            wilaya_name_fr=wilaya_name_fr,
            wilaya_name_ar=wilaya_name_ar,
            commune_name_fr=commune_name_fr,
            commune_name_ar=commune_name_ar,
            address_line=d.get('address', ''),
            stopdesk_name_fr=stopdesk_name_fr,
            stopdesk_name_ar=stopdesk_name_ar,
            service_type=d['service_type'],
            subtotal=subtotal,
            shipping_fee=shipping_fee,
            discount=discount,
            total=total,
            payment_method='cod',
            payment_status='unpaid',
            fulfillment_status='pending',
            notes=d.get('notes', '').strip(),
            stock_applied=False,
            revenue_recognized=False,
        )

        for variant, quantity in item_data_list:
            product = variant.product
            unit_sell_price, _, _ = resolve_storefront_variant_pricing(product, variant)
            buy_price = product.buy_price or round(unit_sell_price * 0.48)
            img = ''
            ci = product.color_images.filter(color=variant.color).order_by('-is_primary', 'order').first()
            if ci and ci.image:
                img = ci.image.url

            OrderItem.objects.create(
                order=order,
                product=product,
                variant=variant,
                product_slug=product.slug,
                product_name_fr=product.name_fr,
                image=img,
                color=variant.color.name_fr,
                size=variant.size.label,
                quantity=quantity,
                unit_buy_price=buy_price,
                unit_sell_price=unit_sell_price,
                final_unit_sold_price=unit_sell_price,
                line_total=unit_sell_price * quantity,
            )

        _apply_stock(order)

    return Response({
        'orderId': order.id,
        'orderNumber': order.order_number,
        'total': order.total,
    }, status=201)
