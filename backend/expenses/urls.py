from django.urls import path

from .views import (
    budget_list,
    csrf_token,
    dashboard,
    expense_detail,
    expense_list,
    login_view,
    logout_view,
    session_status,
)

urlpatterns = [
    path('csrf/', csrf_token, name='csrf_token'),
    path('login/', login_view, name='login'),
    path('logout/', logout_view, name='logout'),
    path('session/', session_status, name='session_status'),
    path('dashboard/', dashboard, name='dashboard'),
    path('expenses/', expense_list, name='expense_list'),
    path('expenses/<int:pk>/', expense_detail, name='expense_detail'),
    path('budgets/', budget_list, name='budget_list'),
]
