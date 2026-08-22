from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required
from django.db.models import Sum
from django.utils import timezone

from .models import Expense, Budget
from .forms import ExpenseForm
from .ai_model import detect_anomalies
from .prediction import predict_next_expense


@login_required
def expense_list(request):

    expenses = Expense.objects.all()

    # Total expenses
    total_expenses = Expense.objects.aggregate(
        total=Sum('amount')
    )['total'] or 0

    expense_count = expenses.count()

    # Current month
    current_month = timezone.now().month
    current_year = timezone.now().year

    monthly_expenses = Expense.objects.filter(
        date__month=current_month,
        date__year=current_year
    ).aggregate(
        total=Sum('amount')
    )['total'] or 0

    # Expenses by category
    category_expenses = (
        Expense.objects
        .values('category')
        .annotate(total=Sum('amount'))
        .order_by('-total')
    )

    categories = [
        item['category']
        for item in category_expenses
    ]

    category_totals = [
        float(item['total'])
        for item in category_expenses
    ]

    # Highest spending category
    top_category = None
    top_category_amount = 0

    if category_expenses:
        top_category = category_expenses[0]['category']
        top_category_amount = float(
            category_expenses[0]['total']
        )

    # AI anomaly detection
    anomalies = detect_anomalies(list(expenses))

    # AI expense prediction
    predicted_expense = predict_next_expense(list(expenses))

    # Current budget
    current_budget = Budget.objects.order_by('-month').first()

    remaining_budget = None
    budget_percentage = None
    budget_exceeded = False

    if current_budget:

        remaining_budget = (
            float(current_budget.amount)
            - float(monthly_expenses)
        )

        budget_percentage = (
            float(monthly_expenses)
            / float(current_budget.amount)
        ) * 100

        budget_exceeded = remaining_budget < 0

    # Add expense
    if request.method == 'POST':

        form = ExpenseForm(request.POST)

        if form.is_valid():

            form.save()

            return redirect('expense_list')

    else:

        form = ExpenseForm()

    return render(
        request,
        'expenses/expense_list.html',
        {
            'expenses': expenses,
            'form': form,
            'total_expenses': total_expenses,
            'expense_count': expense_count,
            'monthly_expenses': monthly_expenses,
            'category_expenses': category_expenses,
            'categories': categories,
            'category_totals': category_totals,
            'top_category': top_category,
            'top_category_amount': top_category_amount,
            'anomalies': anomalies,
            'predicted_expense': predicted_expense,
            'current_budget': current_budget,
            'remaining_budget': remaining_budget,
            'budget_percentage': budget_percentage,
            'budget_exceeded': budget_exceeded,
        }
    )