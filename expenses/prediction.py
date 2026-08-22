from datetime import timedelta
import numpy as np
from sklearn.linear_model import LinearRegression


def predict_next_expense(expenses):
    if len(expenses) < 5:
        return None

    expenses = sorted(expenses, key=lambda x: x.date)

    start_date = expenses[0].date

    X = []
    y = []

    for expense in expenses:
        days = (expense.date - start_date).days
        X.append([days])
        y.append(float(expense.amount))

    model = LinearRegression()
    model.fit(X, y)

    next_day = (expenses[-1].date - start_date).days + 1

    prediction = model.predict([[next_day]])[0]

    return max(0, round(prediction, 2))