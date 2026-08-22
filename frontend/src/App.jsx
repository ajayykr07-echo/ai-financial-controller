import { useEffect, useMemo, useState } from 'react';
import { api } from './api';

const emptyExpense = {
  amount: '',
  category: 'Food',
  description: '',
  payment_method: 'Cash',
  date: new Date().toISOString().slice(0, 10),
};

const emptyBudget = {
  amount: '',
  month: new Date().toISOString().slice(0, 7),
};

function App() {
  const [authState, setAuthState] = useState('loading');
  const [username, setUsername] = useState('');
  const [loginForm, setLoginForm] = useState({ username: 'demo', password: 'demo123' });
  const [authError, setAuthError] = useState('');
  const [dashboard, setDashboard] = useState({
    total_expenses: 0,
    expense_count: 0,
    monthly_expenses: 0,
    category_expenses: [],
    remaining_budget: 0,
    budget: null,
  });
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [expenseForm, setExpenseForm] = useState(emptyExpense);
  const [budgetForm, setBudgetForm] = useState(emptyBudget);
  const [expenseError, setExpenseError] = useState('');
  const [expenseSaved, setExpenseSaved] = useState(false);
  const [isSavingExpense, setIsSavingExpense] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [expenseSearch, setExpenseSearch] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('All');
  const [budgetError, setBudgetError] = useState('');
  const [budgetSaved, setBudgetSaved] = useState(false);

  const monthlyBudget = useMemo(() => {
    if (!dashboard.budget) return 0;
    return Number(dashboard.budget.amount || 0);
  }, [dashboard.budget]);

  const budgetProgress = monthlyBudget > 0
    ? Math.min((Number(dashboard.monthly_expenses || 0) / monthlyBudget) * 100, 100)
    : 0;
  const highestCategoryTotal = Math.max(
    ...(dashboard.category_expenses || []).map((item) => Number(item.total || 0)),
    1,
  );
  const filteredExpenses = expenses.filter((expense) => {
    const search = expenseSearch.trim().toLowerCase();
    const matchesSearch = !search || [expense.category, expense.description, expense.payment_method]
      .some((value) => value?.toLowerCase().includes(search));
    const matchesCategory = expenseCategory === 'All' || expense.category === expenseCategory;
    return matchesSearch && matchesCategory;
  });

  async function loadDashboardData() {
    try {
      const [dashboardData, expenseData, budgetData] = await Promise.all([
        api.getDashboard(),
        api.getExpenses(),
        api.getBudgets(),
      ]);

      setDashboard(dashboardData);
      setExpenses(expenseData);
      setBudgets(budgetData);
      setLastUpdated(new Date());
    } catch (error) {
      console.error(error);
    }
  }

  async function checkSession() {
    try {
      const session = await api.getSession();
      setAuthState(session.authenticated ? 'authenticated' : 'unauthenticated');
      setUsername(session.username || '');
      if (session.authenticated) {
        loadDashboardData();
      }
    } catch (error) {
      setAuthState('unauthenticated');
      setUsername('');
    }
  }

  useEffect(() => {
    checkSession();
  }, []);

  async function handleLogin(event) {
    event.preventDefault();
    setAuthError('');

    try {
      const data = await api.login(loginForm.username, loginForm.password);
      setUsername(data.username);
      setAuthState('authenticated');
      await loadDashboardData();
    } catch (error) {
      setAuthError(error.message);
    }
  }

  async function handleLogout() {
    try {
      await api.logout();
      setAuthState('unauthenticated');
      setUsername('');
      setExpenses([]);
      setBudgets([]);
      setDashboard({
        total_expenses: 0,
        expense_count: 0,
        monthly_expenses: 0,
        category_expenses: [],
        remaining_budget: 0,
        budget: null,
      });
    } catch (error) {
      console.error(error);
    }
  }

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadDashboardData();
    setIsRefreshing(false);
  }

  async function handleExpenseSubmit(event) {
    event.preventDefault();
    setExpenseError('');
    setExpenseSaved(false);

    if (Number(expenseForm.amount) <= 0) {
      setExpenseError('Enter an amount greater than zero.');
      return;
    }

    try {
      setIsSavingExpense(true);
      await api.createExpense({
        ...expenseForm,
        amount: Number(expenseForm.amount),
      });
      setExpenseForm(emptyExpense);
      setExpenseSaved(true);
      await loadDashboardData();
    } catch (error) {
      setExpenseError(error.message);
    } finally {
      setIsSavingExpense(false);
    }
  }

  async function handleBudgetSubmit(event) {
    event.preventDefault();
    setBudgetError('');
    setBudgetSaved(false);
    const amount = Number(budgetForm.amount);

    if (!Number.isInteger(amount) || amount <= 0) {
      setBudgetError('Enter a whole budget amount greater than zero.');
      return;
    }

    try {
      await api.createBudget({
        amount,
        month: `${budgetForm.month}-01`,
      });
      setBudgetForm(emptyBudget);
      setBudgetSaved(true);
      await loadDashboardData();
    } catch (error) {
      setBudgetError(error.message);
    }
  }

  async function handleDeleteExpense(id) {
    try {
      await api.deleteExpense(id);
      await loadDashboardData();
    } catch (error) {
      alert(error.message);
    }
  }

  if (authState === 'loading') {
    return <div className="auth-page"><p>Checking your session...</p></div>;
  }

  if (authState === 'unauthenticated') {
    return (
      <div className="auth-page">
        <form onSubmit={handleLogin} className="auth-card">
          <div className="brand-mark" aria-hidden="true">₹</div>
          <p className="auth-kicker">Private finance workspace</p>
          <h1>AI Expense Controller</h1>
          <p className="auth-copy">Sign in to access your personal spending dashboard.</p>
          <label>
            Username
            <input
              autoComplete="username"
              value={loginForm.username}
              onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
            />
          </label>
          {authError ? <div className="error-box">{authError}</div> : null}
          <button type="submit">Login</button>
          <p className="auth-footer"><span className="status-dot" /> Session-protected account</p>
        </form>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Welcome back</p>
          <h1>{username}'s finances</h1>
        </div>
        <div className="account-actions">
          <div className="account-chip"><span className="avatar">{username.charAt(0).toUpperCase()}</span><span><small>Signed in as</small>{username}</span></div>
          <button className="logout-btn" onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">Personal finance overview</p>
          <h2>{new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening'}, {username}</h2>
        </div>
        <div className="heading-actions">
          <span className="secure-badge">Private account</span>
          <button className="refresh-btn" type="button" onClick={handleRefresh} disabled={isRefreshing}>
            {isRefreshing ? 'Refreshing...' : 'Refresh data'}
          </button>
        </div>
      </div>

      <main className="dashboard-grid">
        <section className="panel">
          <div className="section-heading">
            <div>
              <p className="panel-kicker">Overview</p>
              <h2>Summary</h2>
            </div>
            <span className="month-label">
              {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              {lastUpdated ? ` · Updated ${lastUpdated.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}
            </span>
          </div>
          <div className="stats-grid">
            <div className="stat-card">
              <span>Total expenses</span>
              <strong>₹{Number(dashboard.total_expenses || 0).toFixed(2)}</strong>
            </div>
            <div className="stat-card">
              <span>Monthly spend</span>
              <strong>₹{Number(dashboard.monthly_expenses || 0).toFixed(2)}</strong>
            </div>
            <div className="stat-card">
              <span>Records</span>
              <strong>{dashboard.expense_count || 0}</strong>
            </div>
            <div className="stat-card">
              <span>Budget</span>
              <strong>₹{monthlyBudget.toFixed(2)}</strong>
            </div>
            <div className="stat-card">
              <span>Remaining</span>
              <strong className={Number(dashboard.remaining_budget || 0) < 0 ? 'negative' : ''}>
                ₹{Number(dashboard.remaining_budget || 0).toFixed(2)}
              </strong>
            </div>
          </div>
          <div className="budget-progress">
            <div className="progress-label">
              <span>{monthlyBudget ? `${budgetProgress.toFixed(0)}% of budget used` : 'No budget set for this month'}</span>
              <span>₹{Number(dashboard.monthly_expenses || 0).toFixed(2)} / ₹{monthlyBudget.toFixed(2)}</span>
            </div>
            <div className="progress-track" aria-label={`${budgetProgress.toFixed(0)} percent of budget used`}>
              <div className={`progress-value ${budgetProgress >= 100 ? 'over-budget' : ''}`} style={{ width: `${budgetProgress}%` }} />
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="section-heading">
            <div>
              <p className="panel-kicker">Quick entry</p>
              <h2>Add Expense</h2>
            </div>
            <span className="form-hint">Required fields marked *</span>
          </div>
          <form onSubmit={handleExpenseSubmit} className="expense-form">
            <label>Amount *<input type="number" min="0.01" step="0.01" placeholder="0.00" value={expenseForm.amount} onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} required /></label>
            <label>Category<select value={expenseForm.category} onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}>
              <option value="Food">Food</option>
              <option value="Transport">Transport</option>
              <option value="Shopping">Shopping</option>
              <option value="Bills">Bills</option>
              <option value="Health">Health</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Other">Other</option>
            </select></label>
            <label>Description<input type="text" placeholder="What was it for?" value={expenseForm.description} onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })} /></label>
            <label>Payment method<select value={expenseForm.payment_method} onChange={(e) => setExpenseForm({ ...expenseForm, payment_method: e.target.value })}>
              <option value="Cash">Cash</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Debit Card">Debit Card</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Net Banking">Net Banking</option>
              <option value="Digital Wallet">Digital Wallet</option>
              <option value="Other">Other</option>
            </select></label>
            <label>Date *<input type="date" value={expenseForm.date} onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })} required /></label>
            {expenseError ? <div className="error-box" role="alert">{expenseError}</div> : null}
            {expenseSaved ? <div className="success-box" role="status">Expense saved to your account.</div> : null}
            <button type="submit" disabled={isSavingExpense}>{isSavingExpense ? 'Saving...' : 'Save Expense'}</button>
          </form>
        </section>

        <section className="panel">
          <div className="section-heading">
            <div><p className="panel-kicker">Monthly guardrail</p><h2>Set Budget</h2></div>
            <span className="form-hint">Whole numbers only</span>
          </div>
          <form onSubmit={handleBudgetSubmit} className="budget-form">
            <input
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              placeholder="Monthly amount"
              value={budgetForm.amount}
              onChange={(e) => setBudgetForm({ ...budgetForm, amount: e.target.value })}
              required
            />
            <input
              type="month"
              value={budgetForm.month}
              onChange={(e) => setBudgetForm({ ...budgetForm, month: e.target.value })}
              required
            />
            <div className="budget-presets" aria-label="Budget presets">
              {[10000, 25000, 50000].map((preset) => (
                <button key={preset} type="button" onClick={() => { setBudgetForm({ ...budgetForm, amount: String(preset) }); setBudgetError(''); setBudgetSaved(false); }}>
                  ₹{preset.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
            {budgetError ? <div className="error-box" role="alert">{budgetError}</div> : null}
            {budgetSaved ? <div className="success-box" role="status">Budget saved for {budgetForm.month}.</div> : null}
            <button type="submit">Save Budget</button>
          </form>
        </section>

        <section className="panel full-width">
          <div className="section-heading"><div><p className="panel-kicker">Where it goes</p><h2>Spending by Category</h2></div></div>
          <div className="category-list">
            {(dashboard.category_expenses || []).length ? dashboard.category_expenses.map((item) => (
              <div key={item.category} className="category-row">
                <div className="category-name"><span>{item.category}</span><div className="category-track"><div className="category-value" style={{ width: `${(Number(item.total || 0) / highestCategoryTotal) * 100}%` }} /></div></div>
                <strong>₹{Number(item.total || 0).toFixed(2)}</strong>
              </div>
            )) : <p className="empty-state">Your category breakdown will appear after your first expense.</p>}
          </div>
        </section>

        <section className="panel full-width">
          <div className="section-heading expense-list-heading">
            <div><p className="panel-kicker">Your activity</p><h2>Recent Expenses</h2></div>
            <span className="month-label">Showing {filteredExpenses.length} of {expenses.length}</span>
          </div>
          <div className="expense-filters">
            <input
              type="search"
              aria-label="Search expenses"
              placeholder="Search description, category, or payment..."
              value={expenseSearch}
              onChange={(e) => setExpenseSearch(e.target.value)}
            />
            <select aria-label="Filter expenses by category" value={expenseCategory} onChange={(e) => setExpenseCategory(e.target.value)}>
              <option value="All">All categories</option>
              <option value="Food">Food</option>
              <option value="Transport">Transport</option>
              <option value="Shopping">Shopping</option>
              <option value="Bills">Bills</option>
              <option value="Health">Health</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Other">Other</option>
            </select>
            {(expenseSearch || expenseCategory !== 'All') ? <button className="clear-filter-btn" type="button" onClick={() => { setExpenseSearch(''); setExpenseCategory('All'); }}>Clear filters</button> : null}
          </div>
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Description</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.length ? filteredExpenses.map((expense) => (
                <tr key={expense.id}>
                  <td>{expense.category}</td>
                  <td>₹{Number(expense.amount).toFixed(2)}</td>
                  <td>{expense.date}</td>
                  <td>{expense.description || '-'}</td>
                  <td>
                    <button className="danger-btn" onClick={() => handleDeleteExpense(expense.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              )) : <tr><td colSpan="5" className="empty-state">{expenses.length ? 'No expenses match your filters.' : 'No expenses recorded yet.'}</td></tr>}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}

export default App;
