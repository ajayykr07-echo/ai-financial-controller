const API_BASE = 'http://localhost:8000/api';

function getCookie(name) {
  return document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.split('=')[1];
}

async function ensureCsrfToken() {
  if (!getCookie('csrftoken')) {
    await fetch(`${API_BASE}/csrf/`, { credentials: 'include' });
  }
  return getCookie('csrftoken');
}

async function request(path, options = {}) {
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  const method = (options.method || 'GET').toUpperCase();
  const csrfToken = method !== 'GET' ? await ensureCsrfToken() : null;
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    cache: method === 'GET' ? 'no-store' : 'default',
    headers: {
      ...defaultHeaders,
      ...(csrfToken ? { 'X-CSRFToken': csrfToken } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    const message = data?.detail || data?.error || 'Request failed';
    throw new Error(message);
  }

  return data;
}

export const api = {
  login: (username, password) => request('/login/', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  }),
  logout: () => request('/logout/', { method: 'POST' }),
  getSession: () => request('/session/'),
  getDashboard: () => request('/dashboard/'),
  getExpenses: () => request('/expenses/'),
  createExpense: (payload) => request('/expenses/', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  updateExpense: (id, payload) => request(`/expenses/${id}/`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  }),
  deleteExpense: (id) => request(`/expenses/${id}/`, {
    method: 'DELETE',
  }),
  getBudgets: () => request('/budgets/'),
  createBudget: (payload) => request('/budgets/', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
};
