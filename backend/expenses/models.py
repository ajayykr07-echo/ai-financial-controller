from django.db import models
from django.conf import settings


class Expense(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True)
    CATEGORY_CHOICES = [
        ('Food', 'Food'),
        ('Transport', 'Transport'),
        ('Shopping', 'Shopping'),
        ('Bills', 'Bills'),
        ('Health', 'Health'),
        ('Entertainment', 'Entertainment'),
        ('Other', 'Other'),
    ]

    amount = models.DecimalField(max_digits=12, decimal_places=2)
    category = models.CharField(max_length=50, choices=CATEGORY_CHOICES, default='Other')
    description = models.TextField(blank=True, default='')
    payment_method = models.CharField(max_length=50, blank=True, default='Cash')
    date = models.DateField()

    def __str__(self):
        return f"{self.category} - ₹{self.amount}"


class Budget(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    month = models.DateField()

    class Meta:
        unique_together = ('user', 'month')

    def __str__(self):
        return f"Budget - ₹{self.amount} - {self.month}"
