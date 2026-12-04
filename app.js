const STORAGE_KEY = 'mint-wallet-v1';
const seedState = {
  balance: 23830,
  transactions: [
    { id: 't1', type: 'credit', amount: 8000, category: 'Education', note: 'Scholarship credit', createdAt: '2026-12-03T10:20:00' },
    { id: 't2', type: 'debit', amount: 860, category: 'Food & drink', note: 'Groceries', createdAt: '2026-12-02T18:05:00' },
    { id: 't3', type: 'debit', amount: 220, category: 'Food & drink', note: 'Coffee with a friend', createdAt: '2026-12-02T14:40:00' },
    { id: 't4', type: 'debit', amount: 90, category: 'Transport', note: 'Metro ride', createdAt: '2026-12-01T09:15:00' },
    { id: 't5', type: 'credit', amount: 2000, category: 'Personal', note: 'Demo deposit', createdAt: '2026-11-29T12:00:00' }
  ]
};
let state = loadState();
let activeFilter = 'all';
let toastTimer;
const list = document.querySelector('#transaction-list');
const balanceNode = document.querySelector('#balance');
const toast = document.querySelector('#toast');

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Number.isFinite(saved.balance) && Array.isArray(saved.transactions)) return saved;
  } catch { /* Use demo data when storage is unavailable or invalid. */ }
  return structuredClone(seedState);
}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch { showToast('This browser could not save the demo data.'); }
}
function money(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2 }).format(value);
}
function shortMoney(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
}
function niceDate(value) {
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(new Date(value));
}
function iconFor(tx) {
  if (tx.type === 'credit') return '↙';
  if (tx.category === 'Transport') return '↗';
  if (tx.category === 'Food & drink') return '⌂';
  return '▣';
}
function render() {
  const incoming = state.transactions.filter(tx => tx.type === 'credit').reduce((sum, tx) => sum + tx.amount, 0);
  const outgoing = state.transactions.filter(tx => tx.type === 'debit').reduce((sum, tx) => sum + tx.amount, 0);
  balanceNode.textContent = money(state.balance);
  document.querySelector('#income-total').textContent = shortMoney(incoming);
  document.querySelector('#spending-total').textContent = shortMoney(outgoing);
  document.querySelector('#transaction-count').textContent = state.transactions.length;
  const transactions = state.transactions.filter(tx => activeFilter === 'all' || tx.type === activeFilter);
  list.replaceChildren();
  document.querySelector('#empty-state').classList.toggle('hidden', transactions.length > 0);
  transactions.slice(0, 8).forEach(tx => {
    const row = document.createElement('div');
    row.className = 'transaction-row';
    const info = document.createElement('div');
    info.className = 'transaction-info';
    const icon = document.createElement('span');
    icon.className = `transaction-icon ${tx.type}`;
    icon.textContent = iconFor(tx);
    const text = document.createElement('div');
    const title = document.createElement('div');
    title.className = 'transaction-title';
    title.textContent = tx.note || (tx.type === 'credit' ? 'Demo funds added' : 'Demo purchase');
    const category = document.createElement('div');
    category.className = 'transaction-category';
    category.textContent = tx.category;
    text.append(title, category);
    info.append(icon, text);
    const date = document.createElement('span');
    date.className = 'transaction-date';
    date.textContent = niceDate(tx.createdAt);
    const amount = document.createElement('span');
    amount.className = `transaction-amount ${tx.type}`;
    amount.textContent = `${tx.type === 'credit' ? '+' : '−'}${money(tx.amount)}`;
    row.append(info, date, amount);
    list.append(row);
  });
}
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}
document.querySelector('#transaction-form').addEventListener('submit', event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const amount = Number(form.get('amount'));
  const type = form.get('type');
  if (!Number.isFinite(amount) || amount <= 0) return showToast('Enter an amount greater than zero.');
  if (type === 'debit' && amount > state.balance) return showToast('That demo purchase is larger than the wallet balance.');
  state.balance += type === 'credit' ? amount : -amount;
  state.transactions.unshift({
    id: crypto.randomUUID(), type, amount,
    category: String(form.get('category')),
    note: String(form.get('note')).trim() || (type === 'credit' ? 'Demo funds added' : 'Demo purchase'),
    createdAt: new Date().toISOString()
  });
  saveState();
  render();
  event.currentTarget.reset();
  document.querySelector('input[name="type"][value="credit"]').checked = true;
  showToast(type === 'credit' ? 'Demo funds added to the wallet.' : 'Demo purchase recorded.');
});
document.querySelectorAll('.filter').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.filter').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  activeFilter = button.dataset.filter;
  render();
}));
document.querySelector('#add-funds-shortcut').addEventListener('click', () => {
  document.querySelector('input[name="type"][value="credit"]').checked = true;
  document.querySelector('#amount').focus();
  document.querySelector('#quick-action').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
document.querySelector('#reset-demo').addEventListener('click', () => {
  state = structuredClone(seedState);
  activeFilter = 'all';
  document.querySelectorAll('.filter').forEach(item => item.classList.toggle('active', item.dataset.filter === 'all'));
  saveState();
  render();
  showToast('Demo wallet restored to its starting state.');
});
document.querySelector('#export-csv').addEventListener('click', () => {
  const rows = [['Date', 'Type', 'Category', 'Note', 'Amount (INR)'], ...state.transactions.map(tx => [tx.createdAt, tx.type, tx.category, tx.note, tx.amount])];
  const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.download = 'mint-demo-transactions.csv';
  link.click();
  URL.revokeObjectURL(link.href);
  showToast('Demo activity exported as CSV.');
});
document.querySelector('#today-label').textContent = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date());
render();
