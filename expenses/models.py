from django.db import models

class Expense(models.Model):
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    category = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    payment_method = models.CharField(max_length=50)
    date = models.DateField()

    def __str__(self):
        return f"{self.category} - ₹{self.amount}"

class Budget(models.Model):
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    month = models.DateField()

    def __str__(self):
        return f"Budget - ₹{self.amount} - {self.month}"