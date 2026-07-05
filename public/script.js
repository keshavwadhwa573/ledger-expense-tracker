// script.js
// All frontend logic: handles login/register, and talks to the backend
// API using fetch(). The JWT token is stored in memory + localStorage so
// the user stays logged in across page refreshes.

const API_BASE = '/api';
let authToken = localStorage.getItem('token') || null;
let currentUsername = localStorage.getItem('username') || null;

// ---------- Element references ----------
const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const tabButtons = document.querySelectorAll('.tab-btn');
const logoutBtn = document.getElementById('logout-btn');
const welcomeMsg = document.getElementById('welcome-msg');

const expenseForm = document.getElementById('expense-form');
const budgetForm = document.getElementById('budget-form');
const expenseTableBody = document.getElementById('expense-table-body');
const emptyState = document.getElementById('empty-state');
const budgetList = document.getElementById('budget-list');
const categoryFilter = document.getElementById('category-filter');

// ---------- Init ----------
document.getElementById('expense-date').valueAsDate = new Date();

if (authToken) {
  showApp();
} else {
  showAuth();
}

// ---------- Tab switching (login/register) ----------
tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    tabButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    loginForm.classList.toggle('hidden', tab !== 'login');
    registerForm.classList.toggle('hidden', tab !== 'register');
  });
});

// ---------- Register ----------
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('register-username').value.trim();
  const password = document.getElementById('register-password').value;
  const errorEl = document.getElementById('register-error');
  errorEl.textContent = '';

  try {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (!res.ok) {
      errorEl.textContent = data.error;
      return;
    }
    // Auto-login after successful registration
    await loginRequest(username, password);
  } catch (err) {
    errorEl.textContent = 'Could not reach server';
  }
});

// ---------- Login ----------
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const errorEl = document.getElementById('login-error');
  errorEl.textContent = '';

  const ok = await loginRequest(username, password);
  if (!ok) errorEl.textContent = 'Invalid username or password';
});

async function loginRequest(username, password) {
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) return false;

    authToken = data.token;
    currentUsername = data.username;
    localStorage.setItem('token', authToken);
    localStorage.setItem('username', currentUsername);
    showApp();
    return true;
  } catch (err) {
    return false;
  }
}

// ---------- Logout ----------
logoutBtn.addEventListener('click', () => {
  authToken = null;
  currentUsername = null;
  localStorage.removeItem('token');
  localStorage.removeItem('username');
  showAuth();
});

function showAuth() {
  authScreen.classList.remove('hidden');
  appScreen.classList.add('hidden');
}

function showApp() {
  authScreen.classList.add('hidden');
  appScreen.classList.remove('hidden');
  welcomeMsg.textContent = `Signed in as ${currentUsername}`;
  loadExpenses();
  loadBudgets();
}

// ---------- Authenticated fetch helper ----------
// Wraps fetch() so every protected API call automatically includes the
// JWT token, and auto-logs-out the user if the token has expired.
async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
      ...options.headers
    }
  });

  if (res.status === 401 || res.status === 403) {
    showAuth();
    throw new Error('Session expired');
  }
  return res;
}

// ---------- Expenses ----------
expenseForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const payload = {
    amount: document.getElementById('expense-amount').value,
    category: document.getElementById('expense-category').value.trim(),
    note: document.getElementById('expense-note').value.trim(),
    expense_date: document.getElementById('expense-date').value
  };

  const res = await apiFetch('/expenses', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    expenseForm.reset();
    document.getElementById('expense-date').valueAsDate = new Date();
    loadExpenses();
    loadBudgets(); // budgets depend on spending totals, so refresh them too
  }
});

async function loadExpenses(category = '') {
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  const res = await apiFetch(`/expenses${query}`);
  const expenses = await res.json();

  renderCategoryFilter(expenses);
  renderExpenseTable(expenses);
}

function renderCategoryFilter(expenses) {
  const categories = [...new Set(expenses.map(e => e.category))];
  const currentValue = categoryFilter.value;
  categoryFilter.innerHTML = '<option value="">All categories</option>';
  categories.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    categoryFilter.appendChild(opt);
  });
  categoryFilter.value = currentValue;
}

function renderExpenseTable(expenses) {
  expenseTableBody.innerHTML = '';

  if (expenses.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  expenses.forEach(exp => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${formatDate(exp.expense_date)}</td>
      <td><span class="category-tag">${escapeHtml(exp.category)}</span></td>
      <td class="note">${escapeHtml(exp.note || '—')}</td>
      <td class="amount">$${Number(exp.amount).toFixed(2)}</td>
      <td><button class="row-delete" data-id="${exp.id}">Delete</button></td>
    `;
    expenseTableBody.appendChild(tr);
  });

  document.querySelectorAll('.row-delete').forEach(btn => {
    btn.addEventListener('click', async () => {
      await apiFetch(`/expenses/${btn.dataset.id}`, { method: 'DELETE' });
      loadExpenses(categoryFilter.value);
      loadBudgets();
    });
  });
}

categoryFilter.addEventListener('change', () => loadExpenses(categoryFilter.value));

// ---------- Budgets ----------
budgetForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const payload = {
    category: document.getElementById('budget-category').value.trim(),
    monthly_limit: document.getElementById('budget-limit').value
  };

  const res = await apiFetch('/budgets', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    budgetForm.reset();
    loadBudgets();
  }
});

async function loadBudgets() {
  const res = await apiFetch('/budgets');
  const budgets = await res.json();

  budgetList.innerHTML = '';
  budgets.forEach(b => {
    const div = document.createElement('div');
    div.className = `budget-item ${b.over_budget ? 'over' : ''}`;
    div.innerHTML = `
      <span>${escapeHtml(b.category)}${b.over_budget ? ' ⚠' : ''}</span>
      <span class="budget-figures">$${b.spent.toFixed(2)} / $${b.monthly_limit.toFixed(2)}</span>
    `;
    budgetList.appendChild(div);
  });
}

// ---------- Small helpers ----------
function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Prevents user-entered notes/categories from being rendered as raw HTML
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
