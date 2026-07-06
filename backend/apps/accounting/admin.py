from django.contrib import admin
from .models import CapitalEntry, ExpenseEntry, Worker, WorkerPayment

admin.site.register(CapitalEntry)
admin.site.register(ExpenseEntry)
admin.site.register(Worker)
admin.site.register(WorkerPayment)
