const STORAGE_KEY = 'expense-tracker-transactions';

const transactionForm = document.getElementById('transactionForm');
const titleInput = document.getElementById('transactionFormTitleInput');
const amountInput = document.getElementById('transactionFormAmountInput');
const dateInput = document.getElementById('transactionFormDateInput');
const typeSelect = document.getElementById('transactionFormTypeSelect');
const incomeList = document.getElementById('incomeList');
const expenseList = document.getElementById('expenseList');
const searchForm = document.getElementById('searchTransactionForm');
const searchInput = document.getElementById('searchTransactionFormTitleInput');
const balanceAmount = document.querySelector('.tracker-summary__balance-amount');
const incomeAmount = document.querySelector('.tracker-summary__stat-amount--income');
const expenseAmount = document.querySelector('.tracker-summary__stat-amount--expense');
const formHeading = document.querySelector('.tracker-form-section__heading');
const formSubmitButton = document.querySelector('.tracker-form__submit');

let transactions = loadTransactions();
let editingId = null;
let searchTerm = '';

function generateId() {
  return +new Date();
}

function loadTransactions() {
  const storedTransactions = localStorage.getItem(STORAGE_KEY);

  if (!storedTransactions) {
    return [];
  }

  try {
    const parsedTransactions = JSON.parse(storedTransactions);
    return Array.isArray(parsedTransactions)
      ? parsedTransactions.map((item) => ({
          id: item.id || generateId(),
          title: item.title || '',
          amount: Number(item.amount) || 0,
          date: item.date || '',
          type: item.type === 'expense' ? 'expense' : 'income',
        }))
      : [];
  } catch (error) {
    console.error('Gagal memuat transaksi:', error);
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);
}

function setDefaultDate() {
  if (!dateInput) {
    return;
  }

  dateInput.value = new Date().toISOString().split('T')[0];
}

function resetForm() {
  transactionForm.reset();
  editingId = null;
  setDefaultDate();
  if (typeSelect) {
    typeSelect.value = 'income';
  }
  if (formHeading) {
    formHeading.textContent = 'Tambah Pencatatan Baru';
  }
  if (formSubmitButton) {
    formSubmitButton.textContent = 'Catat Sekarang';
  }
}

function updateDashboard() {
  const totalIncome = transactions.reduce((total, transaction) => {
    return transaction.type === 'income' ? total + Number(transaction.amount) : total;
  }, 0);

  const totalExpense = transactions.reduce((total, transaction) => {
    return transaction.type === 'expense' ? total + Number(transaction.amount) : total;
  }, 0);

  const balance = totalIncome - totalExpense;

  if (balanceAmount) {
    balanceAmount.textContent = formatCurrency(balance);
  }

  if (incomeAmount) {
    incomeAmount.textContent = formatCurrency(totalIncome);
  }

  if (expenseAmount) {
    expenseAmount.textContent = formatCurrency(totalExpense);
  }
}

function getVisibleTransactions() {
  const keyword = searchTerm.trim().toLowerCase();

  if (!keyword) {
    return transactions;
  }

  return transactions.filter((transaction) => transaction.title.toLowerCase().includes(keyword));
}

function createTransactionCard(transaction) {
  const card = document.createElement('div');
  card.setAttribute('data-testid', 'transactionItem');
  card.className = 'tracker-transaction-item';

  const icon = document.createElement('div');
  icon.className = `tracker-transaction-item__icon tracker-transaction-item__icon--${transaction.type === 'income' ? 'income' : 'expense'}`;
  icon.textContent = transaction.type === 'income' ? '↗' : '↘';

  const detail = document.createElement('div');
  detail.className = 'tracker-transaction-item__detail';

  const title = document.createElement('h3');
  title.setAttribute('data-testid', 'transactionItemTitle');
  title.className = 'tracker-transaction-item__title';
  title.textContent = transaction.title;

  const amount = document.createElement('p');
  amount.setAttribute('data-testid', 'transactionItemAmount');
  amount.className = 'tracker-transaction-item__amount';
  amount.classList.add(transaction.type === 'income' ? 'tracker-transaction-item__amount--income' : 'tracker-transaction-item__amount--expense');
  amount.textContent = `Nominal: ${formatCurrency(transaction.amount)}`;

  const date = document.createElement('p');
  date.setAttribute('data-testid', 'transactionItemDate');
  date.className = 'tracker-transaction-item__date';
  date.textContent = `Tanggal: ${transaction.date || '-'}`;

  const type = document.createElement('p');
  type.setAttribute('data-testid', 'transactionItemType');
  type.className = 'tracker-transaction-item__type';
  type.textContent = `Tipe: ${transaction.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}`;

  const right = document.createElement('div');
  right.className = 'tracker-transaction-item__right';

  const actions = document.createElement('div');
  actions.className = 'tracker-transaction-item__actions';

  const editButton = document.createElement('button');
  editButton.setAttribute('data-testid', 'transactionItemEditButton');
  editButton.className = 'tracker-transaction-item__btn';
  editButton.textContent = 'Edit';
  editButton.addEventListener('click', () => startEditing(transaction.id));

  const toggleButton = document.createElement('button');
  toggleButton.setAttribute('data-testid', 'transactionItemEditTypeButton');
  toggleButton.className = 'tracker-transaction-item__btn';
  toggleButton.textContent = 'Ubah Tipe';
  toggleButton.addEventListener('click', () => toggleTransactionType(transaction.id));

  const deleteButton = document.createElement('button');
  deleteButton.setAttribute('data-testid', 'transactionItemDeleteButton');
  deleteButton.className = 'tracker-transaction-item__btn';
  deleteButton.textContent = 'Hapus';
  deleteButton.addEventListener('click', () => deleteTransaction(transaction.id));

  actions.append(editButton, toggleButton, deleteButton);
  right.append(actions);

  detail.append(title, amount, date, type);
  card.append(icon, detail, right);

  return card;
}

function renderTransactions() {
  if (!incomeList || !expenseList) {
    return;
  }

  incomeList.innerHTML = '';
  expenseList.innerHTML = '';

  const visibleTransactions = getVisibleTransactions();
  const incomeTransactions = visibleTransactions.filter((transaction) => transaction.type === 'income');
  const expenseTransactions = visibleTransactions.filter((transaction) => transaction.type === 'expense');

  const renderEmptyState = (container, message) => {
    const emptyState = document.createElement('p');
    emptyState.className = 'tracker-transaction-list__empty';
    emptyState.textContent = message;
    container.appendChild(emptyState);
  };

  if (visibleTransactions.length === 0) {
    const message = searchTerm.trim()
      ? 'Tidak ada transaksi yang cocok dengan pencarian Anda.'
      : 'Belum ada transaksi. Tambahkan catatan pertama Anda.';
    renderEmptyState(incomeList, message);
    renderEmptyState(expenseList, message);
    return;
  }

  incomeTransactions.forEach((transaction) => {
    incomeList.appendChild(createTransactionCard(transaction));
  });

  expenseTransactions.forEach((transaction) => {
    expenseList.appendChild(createTransactionCard(transaction));
  });

  if (incomeTransactions.length === 0) {
    renderEmptyState(incomeList, 'Belum ada pemasukan yang tercatat.');
  }

  if (expenseTransactions.length === 0) {
    renderEmptyState(expenseList, 'Belum ada pengeluaran yang tercatat.');
  }
}

function commitTransactionChange() {
  saveTransactions();
  document.dispatchEvent(new Event('transaction:updated'));
}

function handleSubmit(event) {
  event.preventDefault();

  const title = titleInput.value.trim();
  const amount = Number(amountInput.value);
  const date = dateInput.value || new Date().toISOString().split('T')[0];
  const type = typeSelect.value;

  if (!title) {
    alert('Judul transaksi wajib diisi.');
    return;
  }

  if (!Number.isFinite(amount) || amount < 1) {
    alert('Nominal transaksi minimal 1 rupiah.');
    return;
  }

  if (editingId) {
    transactions = transactions.map((transaction) => {
      if (transaction.id === editingId) {
        return { ...transaction, title, amount, date, type };
      }
      return transaction;
    });
  } else {
    transactions.push({
      id: generateId(),
      title,
      amount,
      date,
      type,
    });
  }

  resetForm();
  commitTransactionChange();
}

function startEditing(transactionId) {
  const transaction = transactions.find((item) => item.id === transactionId);

  if (!transaction) {
    return;
  }

  editingId = transaction.id;
  titleInput.value = transaction.title;
  amountInput.value = transaction.amount;
  dateInput.value = transaction.date || new Date().toISOString().split('T')[0];
  typeSelect.value = transaction.type;

  if (formHeading) {
    formHeading.textContent = 'Perbarui Pencatatan';
  }
  if (formSubmitButton) {
    formSubmitButton.textContent = 'Simpan Perubahan';
  }

  titleInput.focus();
}

function deleteTransaction(transactionId) {
  transactions = transactions.filter((transaction) => transaction.id !== transactionId);
  commitTransactionChange();
}

function toggleTransactionType(transactionId) {
  transactions = transactions.map((transaction) => {
    if (transaction.id !== transactionId) {
      return transaction;
    }

    return {
      ...transaction,
      type: transaction.type === 'income' ? 'expense' : 'income',
    };
  });

  commitTransactionChange();
}

function initializeApp() {
  resetForm();
  updateDashboard();
  renderTransactions();
}

transactionForm.addEventListener('submit', handleSubmit);
searchForm.addEventListener('submit', (event) => event.preventDefault());
searchInput.addEventListener('input', (event) => {
  searchTerm = event.target.value;
  renderTransactions();
});

document.addEventListener('transaction:updated', () => {
  updateDashboard();
  renderTransactions();
});

initializeApp();