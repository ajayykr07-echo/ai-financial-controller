import numpy as np
from sklearn.ensemble import IsolationForest


def detect_anomalies(expenses):
    if len(expenses) < 5:
        return set()

    amounts = np.array([
        [float(expense.amount)]
        for expense in expenses
    ])

    model = IsolationForest(
        contamination=0.2,
        random_state=42
    )

    predictions = model.fit_predict(amounts)

    anomalies = set()

    for expense, prediction in zip(expenses, predictions):
        if prediction == -1:
            anomalies.add(expense.id)

    return anomalies