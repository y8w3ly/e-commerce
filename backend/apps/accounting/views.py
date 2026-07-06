from rest_framework import status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import CapitalEntry, ExpenseEntry, Worker, WorkerPayment
from .serializers import CapitalEntrySerializer, ExpenseEntrySerializer, WorkerSerializer, WorkerPaymentSerializer
from apps.orders.models import Order


def _expense_purpose_labels(purpose, custom_note=''):
    labels = {
        'products': ('Produits', 'المنتجات'),
        'ads': ('Publicite', 'الإعلانات'),
        'workers': ('Salaires', 'الأجور'),
        'shipping': ('Livraison', 'التوصيل'),
        'packaging': ('Emballage', 'التغليف'),
        'equipment': ('Equipement', 'المعدات'),
        'rent_utilities': ('Loyer / charges', 'الإيجار / المصاريف'),
        'refund': ('Remboursement', 'استرجاع'),
    }
    if purpose == 'other':
        return (f'Autre - {custom_note}', f'أخرى - {custom_note}') if custom_note else ('Autre', 'أخرى')
    return labels.get(purpose, (purpose, purpose))


def _build_accounting_data():
    capital_entries = list(CapitalEntry.objects.all())
    expenses = list(ExpenseEntry.objects.all())
    workers = list(Worker.objects.all())
    worker_payments = list(WorkerPayment.objects.select_related('worker').all())
    recognized_orders = list(Order.objects.filter(revenue_recognized=True).prefetch_related('items'))
    collected_orders = [order for order in recognized_orders if order.payment_status == 'paid']

    initial_capital = sum(e.amount for e in capital_entries if e.kind == 'initial')
    total_capital_added = sum(e.amount for e in capital_entries if e.kind == 'addition')
    total_expenses = sum(e.amount for e in expenses)
    total_worker_payments = sum(p.amount for p in worker_payments)

    gross_sales = sum(sum(item.line_total for item in order.items.all()) for order in recognized_orders)
    cost_of_goods_sold = sum(sum(item.unit_buy_price * item.quantity for item in order.items.all()) for order in recognized_orders)
    discounts_given = sum(order.discount for order in recognized_orders)
    shipping_collected = sum(order.shipping_fee for order in recognized_orders)
    realized_revenue = gross_sales - discounts_given
    collected_revenue = sum(order.total for order in collected_orders)

    overview = {
        'initial_capital': initial_capital,
        'total_capital_added': total_capital_added,
        'total_expenses': total_expenses,
        'total_worker_payments': total_worker_payments,
        'gross_sales': gross_sales,
        'cost_of_goods_sold': cost_of_goods_sold,
        'gross_profit': realized_revenue - cost_of_goods_sold,
        'discounts_given': discounts_given,
        'shipping_collected': shipping_collected,
        'realized_revenue': realized_revenue,
        'cash_collected': collected_revenue,
        'estimated_balance': initial_capital + total_capital_added + collected_revenue - total_expenses - total_worker_payments,
    }

    ledger_entries = []

    for entry in capital_entries:
        label_fr = 'Capital initial' if entry.kind == 'initial' else 'Ajout de capital'
        label_ar = '\u0631\u0623\u0633 \u0627\u0644\u0645\u0627\u0644 \u0627\u0644\u0623\u0648\u0644\u064a' if entry.kind == 'initial' else '\u0625\u0636\u0627\u0641\u0629 \u0631\u0623\u0633 \u0645\u0627\u0644'
        ledger_entries.append({
            'id': f'capital-{entry.id}', 'type': 'capital_in', 'date': str(entry.date),
            'label_fr': label_fr, 'label_ar': label_ar, 'amount': entry.amount, 'direction': 'in',
            'related_id': str(entry.id),
        })

    for entry in expenses:
        fr, ar = _expense_purpose_labels(entry.purpose, entry.custom_purpose_note)
        ledger_entries.append({
            'id': f'expense-{entry.id}', 'type': 'expense_out', 'date': str(entry.date),
            'label_fr': fr, 'label_ar': ar, 'amount': entry.amount, 'direction': 'out',
            'related_id': str(entry.id),
        })

    for payment in worker_payments:
        ledger_entries.append({
            'id': f'payment-{payment.id}', 'type': 'worker_payment_out', 'date': str(payment.date),
            'label_fr': f'Paiement {payment.worker.name}', 'label_ar': f'\u062f\u0641\u0639 {payment.worker.name}',
            'amount': payment.amount, 'direction': 'out', 'related_id': str(payment.id),
        })

    for order in collected_orders:
        entry_type = 'in_store_sale_in' if order.source == 'in_store' else 'order_revenue_in'
        label_fr = f'Encaissement boutique {order.order_number}' if order.source == 'in_store' else f'Encaissement commande {order.order_number}'
        label_ar = f'\u062a\u062d\u0635\u064a\u0644 \u0628\u064a\u0639 \u0627\u0644\u0645\u062a\u062c\u0631 {order.order_number}' if order.source == 'in_store' else f'\u062a\u062d\u0635\u064a\u0644 \u0637\u0644\u0628 {order.order_number}'
        ledger_entries.append({
            'id': f'order-{order.id}', 'type': entry_type,
            'date': order.created_at.strftime('%Y-%m-%d'),
            'label_fr': label_fr, 'label_ar': label_ar, 'amount': order.total,
            'direction': 'in', 'related_id': str(order.id),
        })

    ledger_entries.sort(key=lambda e: (e['date'], e['type'], e['id']))
    running_balance = 0
    for entry in ledger_entries:
        running_balance += entry['amount'] if entry['direction'] == 'in' else -entry['amount']
        entry['running_balance'] = running_balance

    cashflow_by_date = {}
    for entry in ledger_entries:
        key = entry['date'][:10]
        if key not in cashflow_by_date:
            cashflow_by_date[key] = {'date': key, 'money_in': 0, 'money_out': 0, 'balance': 0}
        if entry['direction'] == 'in':
            cashflow_by_date[key]['money_in'] += entry['amount']
        else:
            cashflow_by_date[key]['money_out'] += entry['amount']
        cashflow_by_date[key]['balance'] = entry['running_balance']

    cashflow_points = sorted(cashflow_by_date.values(), key=lambda p: p['date'])[-8:]

    return {
        'overview': overview,
        'cashflow_points': cashflow_points,
        'capital_entries': CapitalEntrySerializer(capital_entries, many=True).data,
        'expenses': ExpenseEntrySerializer(expenses, many=True).data,
        'workers': WorkerSerializer(workers, many=True).data,
        'worker_payments': WorkerPaymentSerializer(worker_payments, many=True).data,
        'ledger': ledger_entries,
    }


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def accounting_overview(request):
    return Response(_build_accounting_data())


class CapitalEntryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = CapitalEntrySerializer
    queryset = CapitalEntry.objects.all()
    pagination_class = None


class ExpenseEntryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = ExpenseEntrySerializer
    queryset = ExpenseEntry.objects.all()
    pagination_class = None


class WorkerViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = WorkerSerializer
    queryset = Worker.objects.all()
    pagination_class = None

    def destroy(self, request, *args, **kwargs):
        worker = self.get_object()
        if worker.payments.exists():
            return Response({'detail': 'worker-has-payments'}, status=status.HTTP_400_BAD_REQUEST)
        return super().destroy(request, *args, **kwargs)


class WorkerPaymentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = WorkerPaymentSerializer
    queryset = WorkerPayment.objects.select_related('worker').all()
    pagination_class = None
