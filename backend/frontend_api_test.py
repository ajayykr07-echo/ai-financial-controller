import os

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

import django

django.setup()

from django.contrib.auth import get_user_model
from django.test import Client
from expenses.models import Expense

User = get_user_model()


def test_login_and_dashboard_flow():
    User.objects.filter(username='demo').delete()
    User.objects.create_user(username='demo', password='demo123')
    client = Client(enforce_csrf_checks=False)

    login_response = client.post('/api/login/', {'username': 'demo', 'password': 'demo123'}, content_type='application/json')
    assert login_response.status_code == 200

    session_response = client.get('/api/session/')
    assert session_response.status_code == 200
    assert session_response.json()['authenticated'] is True

    response = client.get('/api/dashboard/')
    assert response.status_code == 200


def test_users_only_see_their_own_expenses():
    User.objects.filter(username__in=['owner', 'other']).delete()
    owner = User.objects.create_user(username='owner', password='owner-pass')
    other = User.objects.create_user(username='other', password='other-pass')
    Expense.objects.filter(user__in=[owner, other]).delete()
    Expense.objects.create(
        user=other,
        amount=25,
        category='Food',
        date='2026-08-23',
    )

    client = Client(enforce_csrf_checks=False)
    login_response = client.post(
        '/api/login/',
        {'username': 'owner', 'password': 'owner-pass'},
        content_type='application/json',
    )

    assert login_response.status_code == 200
    assert client.get('/api/expenses/').json() == []
    assert client.get('/api/dashboard/').json()['expense_count'] == 0
