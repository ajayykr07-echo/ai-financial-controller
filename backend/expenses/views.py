from datetime import date

from django.contrib.auth import authenticate, login, logout
from django.db.models import Sum
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Budget, Expense
from .serializers import BudgetSerializer, ExpenseSerializer


@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({'detail': 'CSRF cookie set.'})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def session_status(request):
    return Response({
        'authenticated': True,
        'username': request.user.username,
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    username = (request.data.get('username') or '').strip()
    password = request.data.get('password') or ''

    if not username or not password:
        return Response({'detail': 'Username and password are required.'}, status=status.HTTP_400_BAD_REQUEST)

    user = authenticate(request, username=username, password=password)
    if user is None:
        return Response({'detail': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)

    login(request, user)
    return Response({'username': user.username})


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    logout(request)
    return Response({'detail': 'Logged out successfully.'})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard(request):
    expenses = Expense.objects.filter(user=request.user).order_by('-date')
    total_expenses = expenses.aggregate(total=Sum('amount'))['total'] or 0

    today = timezone.now().date()
    monthly_expenses = Expense.objects.filter(date__year=today.year, date__month=today.month).aggregate(total=Sum('amount'))['total'] or 0

    category_expenses = list(
        expenses.values('category').annotate(total=Sum('amount')).order_by('-total')
    )

    current_budget = Budget.objects.filter(
        user=request.user, month__year=today.year, month__month=today.month
    ).order_by('-month').first()
    remaining_budget = None
    if current_budget is not None:
        remaining_budget = float(current_budget.amount) - float(monthly_expenses)

    response = {
        'total_expenses': float(total_expenses),
        'expense_count': expenses.count(),
        'monthly_expenses': float(monthly_expenses),
        'category_expenses': category_expenses,
        'budget': BudgetSerializer(current_budget).data if current_budget else None,
        'remaining_budget': remaining_budget,
    }
    return Response(response)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def expense_list(request):
    if request.method == 'GET':
        expenses = Expense.objects.filter(user=request.user).order_by('-date')
        serializer = ExpenseSerializer(expenses, many=True)
        return Response(serializer.data)

    serializer = ExpenseSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET', 'PUT', 'DELETE'])
@permission_classes([IsAuthenticated])
def expense_detail(request, pk):
    try:
        expense = Expense.objects.get(pk=pk, user=request.user)
    except Expense.DoesNotExist:
        return Response({'detail': 'Expense not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'GET':
        return Response(ExpenseSerializer(expense).data)

    if request.method == 'PUT':
        serializer = ExpenseSerializer(expense, data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    expense.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def budget_list(request):
    if request.method == 'GET':
        budgets = Budget.objects.filter(user=request.user).order_by('-month')
        serializer = BudgetSerializer(budgets, many=True)
        return Response(serializer.data)

    serializer = BudgetSerializer(data=request.data)
    if serializer.is_valid():
        budget, created = Budget.objects.update_or_create(
            user=request.user,
            month=serializer.validated_data['month'],
            defaults={'amount': serializer.validated_data['amount']},
        )
        return Response(
            BudgetSerializer(budget).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
