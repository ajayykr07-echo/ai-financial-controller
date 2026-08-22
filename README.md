# AI Financial Controller

An AI-powered personal finance management web application built with Django and Python.

##  Features

- User authentication
- Add and manage expenses
- Expense dashboard
- Monthly spending analysis
- Monthly budget tracking
- Remaining budget calculation
- Category-wise spending visualization
- AI-based unusual expense detection
- AI expense prediction
- Highest spending category insight

##  AI/ML Features

### 1. Expense Anomaly Detection

Uses **Isolation Forest** from Scikit-learn to identify unusual expenses.

### 2. Expense Prediction

Uses **Linear Regression** to estimate the user's next expense based on previous spending data.

### 3. Spending Insight

Analyzes expense categories and identifies the category with the highest spending.

##  Technologies Used

- Python
- Django
- SQLite
- HTML
- CSS
- JavaScript
- Chart.js
- NumPy
- Scikit-learn

##  Project Structure

```text
ai-financial-controller/
│
├── manage.py
├── db.sqlite3
├── requirements.txt
│
├── config/
│
└── expenses/
    ├── migrations/
    ├── templates/
    ├── models.py
    ├── views.py
    ├── forms.py
    ├── ai_model.py
    ├── prediction.py
    └── urls.py