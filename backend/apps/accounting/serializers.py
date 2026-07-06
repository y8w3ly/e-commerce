from rest_framework import serializers
from .models import CapitalEntry, ExpenseEntry, Worker, WorkerPayment


class CapitalEntrySerializer(serializers.ModelSerializer):
    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be greater than zero.')
        return value

    class Meta:
        model = CapitalEntry
        fields = ['id', 'kind', 'amount', 'date', 'note']


class ExpenseEntrySerializer(serializers.ModelSerializer):
    custom_purpose_note = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be greater than zero.')
        return value

    class Meta:
        model = ExpenseEntry
        fields = ['id', 'amount', 'purpose', 'custom_purpose_note', 'note', 'date']

    def validate(self, data):
        custom_note = (data.get('custom_purpose_note') or '').strip()
        data['custom_purpose_note'] = custom_note
        if data.get('purpose') == 'other' and not custom_note:
            raise serializers.ValidationError({'detail': 'expense-purpose-note-required'})
        return data


class WorkerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Worker
        fields = ['id', 'name', 'role', 'phone', 'default_payment_note', 'is_active']


class WorkerPaymentSerializer(serializers.ModelSerializer):
    worker_id = serializers.PrimaryKeyRelatedField(
        source='worker',
        queryset=Worker.objects.all(),
    )
    worker_name = serializers.CharField(source='worker.name', read_only=True)

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError('Amount must be greater than zero.')
        return value

    class Meta:
        model = WorkerPayment
        fields = ['id', 'worker_id', 'worker_name', 'amount', 'date', 'note']
