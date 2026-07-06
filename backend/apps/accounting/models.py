from django.db import models


class CapitalEntry(models.Model):
    KIND_CHOICES = [('initial', 'initial'), ('addition', 'addition')]
    kind = models.CharField(max_length=20, choices=KIND_CHOICES)
    amount = models.IntegerField()
    date = models.DateField()
    note = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-date', '-id']

    def __str__(self):
        return f"{self.kind}: {self.amount} DZD"


class ExpenseEntry(models.Model):
    PURPOSE_CHOICES = [
        ('products', 'products'), ('ads', 'ads'), ('workers', 'workers'),
        ('shipping', 'shipping'), ('packaging', 'packaging'), ('equipment', 'equipment'),
        ('rent_utilities', 'rent_utilities'), ('refund', 'refund'), ('other', 'other'),
    ]
    amount = models.IntegerField()
    purpose = models.CharField(max_length=30, choices=PURPOSE_CHOICES)
    custom_purpose_note = models.CharField(max_length=200, blank=True, default='')
    note = models.TextField(blank=True, default='')
    date = models.DateField()

    class Meta:
        ordering = ['-date', '-id']
        verbose_name_plural = 'expense entries'

    def __str__(self):
        return f"{self.purpose}: {self.amount} DZD"


class Worker(models.Model):
    name = models.CharField(max_length=100)
    role = models.CharField(max_length=100, blank=True, default='')
    phone = models.CharField(max_length=30, blank=True, default='')
    default_payment_note = models.CharField(max_length=200, blank=True, default='')
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class WorkerPayment(models.Model):
    worker = models.ForeignKey(Worker, on_delete=models.CASCADE, related_name='payments')
    amount = models.IntegerField()
    date = models.DateField()
    note = models.TextField(blank=True, default='')

    class Meta:
        ordering = ['-date', '-id']

    def __str__(self):
        return f"{self.worker.name}: {self.amount} DZD"
