(function () {
  "use strict";

  const STORAGE_KEY = "wallet_data_v1";
  const SESSION_KEY = "wallet_auth";

  const defaults = {
    password: "0000",
    categories: [
      { id: "cat_food", name: "Продукты" },
      { id: "cat_transport", name: "Транспорт" }
    ],
    transactions: []
  };

  const state = {
    period: "day",
    data: loadData()
  };

  const el = {
    authSection: document.getElementById("authSection"),
    appSection: document.getElementById("appSection"),

    loginForm: document.getElementById("loginForm"),
    loginPassword: document.getElementById("loginPassword"),
    loginError: document.getElementById("loginError"),
    logoutBtn: document.getElementById("logoutBtn"),

    balanceValue: document.getElementById("balanceValue"),

    transactionForm: document.getElementById("transactionForm"),
    transactionType: document.getElementById("transactionType"),
    transactionAmount: document.getElementById("transactionAmount"),
    categorySelectWrap: document.getElementById("categorySelectWrap"),
    expenseCategory: document.getElementById("expenseCategory"),
    transactionComment: document.getElementById("transactionComment"),
    transactionError: document.getElementById("transactionError"),

    categoryForm: document.getElementById("categoryForm"),
    newCategoryName: document.getElementById("newCategoryName"),
    categoryError: document.getElementById("categoryError"),
    categoryList: document.getElementById("categoryList"),

    periodButtons: Array.from(document.querySelectorAll(".periodBtn")),
    periodIncome: document.getElementById("periodIncome"),
    periodExpense: document.getElementById("periodExpense"),
    periodDiff: document.getElementById("periodDiff"),
    categoryStats: document.getElementById("categoryStats"),

    tipsList: document.getElementById("tipsList"),
    transactionList: document.getElementById("transactionList"),

    passwordForm: document.getElementById("passwordForm"),
    oldPassword: document.getElementById("oldPassword"),
    newPassword: document.getElementById("newPassword"),
    confirmPassword: document.getElementById("confirmPassword"),
    passwordError: document.getElementById("passwordError"),
    passwordSuccess: document.getElementById("passwordSuccess")
  };

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(defaults));
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const firstData = cloneDefaults();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(firstData));
        return firstData;
      }

      const parsed = JSON.parse(raw);
      return {
        password: typeof parsed.password === "string" ? parsed.password : "0000",
        categories: sanitizeCategories(parsed.categories),
        transactions: sanitizeTransactions(parsed.transactions)
      };
    } catch (error) {
      const resetData = cloneDefaults();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resetData));
      return resetData;
    }
  }

  function sanitizeCategories(items) {
    if (!Array.isArray(items) || !items.length) {
      return cloneDefaults().categories;
    }

    const safe = items.filter((item) => {
      return item && typeof item.id === "string" && typeof item.name === "string" && item.name.trim();
    });

    return safe.length ? safe : cloneDefaults().categories;
  }

  function sanitizeTransactions(items) {
    if (!Array.isArray(items)) {
      return [];
    }
    return items.filter((tx) => {
      return tx &&
        (tx.type === "income" || tx.type === "expense") &&
        typeof tx.amount === "number" &&
        tx.amount > 0 &&
        Number.isFinite(tx.amount) &&
        typeof tx.createdAt === "string";
    });
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
  }

  function setAuth(value) {
    if (value) {
      sessionStorage.setItem(SESSION_KEY, "1");
    } else {
      sessionStorage.removeItem(SESSION_KEY);
    }
  }

  function isAuth() {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  }

  function onlyDigits(value) {
    return value.replace(/\D+/g, "");
  }

  function parseAmount(text) {
    const amount = Number(onlyDigits(text));
    return Number.isFinite(amount) ? amount : 0;
  }

  function formatMoney(number) {
    return `${new Intl.NumberFormat("ru-RU").format(number)} ₽`;
  }

  function uid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }

  function clearMessages() {
    el.loginError.textContent = "";
    el.transactionError.textContent = "";
    el.categoryError.textContent = "";
    el.passwordError.textContent = "";
    el.passwordSuccess.textContent = "";
  }

  function escapeHtml(text) {
    return String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function getCategoryName(categoryId) {
    const category = state.data.categories.find((item) => item.id === categoryId);
    return category ? category.name : "Без категории";
  }

  function startOfDay(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function startOfWeek(date) {
    const d = startOfDay(date);
    const day = d.getDay();
    const shift = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + shift);
    return d;
  }

  function startOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }

  function periodRange(period) {
    const now = new Date();
    let start = startOfDay(now);

    if (period === "week") {
      start = startOfWeek(now);
    } else if (period === "month") {
      start = startOfMonth(now);
    }

    const end = new Date(start);
    if (period === "day") {
      end.setDate(end.getDate() + 1);
    } else if (period === "week") {
      end.setDate(end.getDate() + 7);
    } else {
      end.setMonth(end.getMonth() + 1);
    }

    return { start, end };
  }

  function getTransactionsByPeriod(period) {
    const range = periodRange(period);
    return state.data.transactions.filter((tx) => {
      const date = new Date(tx.createdAt);
      return date >= range.start && date < range.end;
    });
  }

  function calcTotals(items) {
    let income = 0;
    let expense = 0;

    items.forEach((tx) => {
      if (tx.type === "income") {
        income += tx.amount;
      } else {
        expense += tx.amount;
      }
    });

    return { income, expense, diff: income - expense };
  }

  function getBalance() {
    return calcTotals(state.data.transactions).diff;
  }

  function renderAuthState() {
    const auth = isAuth();
    el.authSection.classList.toggle("hidden", auth);
    el.appSection.classList.toggle("hidden", !auth);
    if (auth) {
      renderAll();
    }
  }

  function renderCategories() {
    el.expenseCategory.innerHTML = "";
    el.categoryList.innerHTML = "";

    state.data.categories.forEach((category) => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = category.name;
      el.expenseCategory.appendChild(option);

      const li = document.createElement("li");
      li.textContent = category.name;
      el.categoryList.appendChild(li);
    });
  }

  function renderBalance() {
    el.balanceValue.textContent = formatMoney(getBalance());
  }

  function renderTransactions() {
    el.transactionList.innerHTML = "";

    const list = [...state.data.transactions]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);

    if (!list.length) {
      const li = document.createElement("li");
      li.textContent = "Операций пока нет.";
      el.transactionList.appendChild(li);
      return;
    }

    list.forEach((tx) => {
      const li = document.createElement("li");
      const label = tx.type === "income"
        ? "Доход"
        : `Расход (${getCategoryName(tx.categoryId)})`;
      const sign = tx.type === "income" ? "+" : "-";
      const date = new Date(tx.createdAt).toLocaleString("ru-RU");
      const comment = tx.comment ? `, ${escapeHtml(tx.comment)}` : "";
      li.textContent = `${date}: ${label}${comment} — ${sign}${formatMoney(tx.amount)}`;
      el.transactionList.appendChild(li);
    });
  }

  function renderStats() {
    const periodData = getTransactionsByPeriod(state.period);
    const totals = calcTotals(periodData);

    el.periodIncome.textContent = formatMoney(totals.income);
    el.periodExpense.textContent = formatMoney(totals.expense);
    el.periodDiff.textContent = formatMoney(totals.diff);

    const expenseByCategory = {};
    periodData.forEach((tx) => {
      if (tx.type !== "expense") {
        return;
      }
      const key = tx.categoryId || "no_category";
      expenseByCategory[key] = (expenseByCategory[key] || 0) + tx.amount;
    });

    el.categoryStats.innerHTML = "";
    const keys = Object.keys(expenseByCategory);
    if (!keys.length) {
      const li = document.createElement("li");
      li.textContent = "Нет расходов в выбранном периоде.";
      el.categoryStats.appendChild(li);
      return;
    }

    keys
      .sort((a, b) => expenseByCategory[b] - expenseByCategory[a])
      .forEach((key) => {
        const li = document.createElement("li");
        li.textContent = `${getCategoryName(key)}: ${formatMoney(expenseByCategory[key])}`;
        el.categoryStats.appendChild(li);
      });
  }

  function renderTips() {
    el.tipsList.innerHTML = "";

    const monthData = getTransactionsByPeriod("month");
    const totals = calcTotals(monthData);

    const expenseItems = monthData.filter((tx) => tx.type === "expense");
    const expenseByCategory = {};

    expenseItems.forEach((tx) => {
      const key = tx.categoryId || "no_category";
      expenseByCategory[key] = (expenseByCategory[key] || 0) + tx.amount;
    });

    const tips = [];

    if (!expenseItems.length) {
      tips.push("Добавьте расходы, чтобы получить советы.");
    } else {
      if (totals.expense > totals.income) {
        tips.push("Расходы выше доходов. Установите лимит расходов на неделю.");
      }

      const sortedCategories = Object.keys(expenseByCategory)
        .sort((a, b) => expenseByCategory[b] - expenseByCategory[a]);

      if (sortedCategories.length) {
        const topKey = sortedCategories[0];
        const topValue = expenseByCategory[topKey];
        const share = Math.round((topValue / totals.expense) * 100);
        if (share >= 40) {
          tips.push(`Категория "${getCategoryName(topKey)}" занимает ${share}% расходов.`);
        }
      }

      if (totals.expense <= totals.income) {
        tips.push("Часть остатка можно откладывать в резерв.");
      }
    }

    tips.forEach((tip) => {
      const li = document.createElement("li");
      li.textContent = tip;
      el.tipsList.appendChild(li);
    });
  }

  function updateCategoryVisibility() {
    const expense = el.transactionType.value === "expense";
    el.categorySelectWrap.classList.toggle("hidden", !expense);
  }

  function renderAll() {
    renderCategories();
    renderBalance();
    renderStats();
    renderTips();
    renderTransactions();
    updateCategoryVisibility();
  }

  function bindDigitInputs() {
    const inputs = [
      el.loginPassword,
      el.transactionAmount,
      el.oldPassword,
      el.newPassword,
      el.confirmPassword
    ];

    inputs.forEach((input) => {
      input.addEventListener("input", () => {
        input.value = onlyDigits(input.value);
      });
    });
  }

  function bindEvents() {
    el.loginForm.addEventListener("submit", (event) => {
      event.preventDefault();
      clearMessages();

      const password = onlyDigits(el.loginPassword.value.trim());
      if (!password) {
        el.loginError.textContent = "Введите пароль.";
        return;
      }

      if (password !== state.data.password) {
        el.loginError.textContent = "Неверный пароль.";
        return;
      }

      setAuth(true);
      renderAuthState();
    });

    el.logoutBtn.addEventListener("click", () => {
      setAuth(false);
      renderAuthState();
    });

    el.transactionType.addEventListener("change", updateCategoryVisibility);

    el.transactionForm.addEventListener("submit", (event) => {
      event.preventDefault();
      clearMessages();

      const type = el.transactionType.value;
      const amount = parseAmount(el.transactionAmount.value);
      const categoryId = el.expenseCategory.value;
      const comment = el.transactionComment.value.trim();

      if (!amount || amount <= 0) {
        el.transactionError.textContent = "Введите корректную сумму. Только цифры.";
        return;
      }

      if (type === "expense" && !categoryId) {
        el.transactionError.textContent = "Выберите категорию для расхода.";
        return;
      }

      state.data.transactions.push({
        id: uid(),
        type,
        amount,
        categoryId: type === "expense" ? categoryId : null,
        comment,
        createdAt: new Date().toISOString()
      });

      saveData();
      el.transactionForm.reset();
      el.transactionType.value = "income";
      renderAll();
    });

    el.categoryForm.addEventListener("submit", (event) => {
      event.preventDefault();
      clearMessages();

      const name = el.newCategoryName.value.trim();
      if (!name) {
        el.categoryError.textContent = "Введите название категории.";
        return;
      }

      const exists = state.data.categories.some(
        (item) => item.name.toLowerCase() === name.toLowerCase()
      );
      if (exists) {
        el.categoryError.textContent = "Такая категория уже есть.";
        return;
      }

      state.data.categories.push({
        id: `cat_${Date.now()}`,
        name
      });

      saveData();
      el.categoryForm.reset();
      renderAll();
    });

    el.periodButtons.forEach((button) => {
      button.addEventListener("click", () => {
        state.period = button.dataset.period;
        el.periodButtons.forEach((btn) => btn.classList.remove("active"));
        button.classList.add("active");
        renderStats();
      });
    });

    el.passwordForm.addEventListener("submit", (event) => {
      event.preventDefault();
      clearMessages();

      const oldPass = onlyDigits(el.oldPassword.value.trim());
      const newPass = onlyDigits(el.newPassword.value.trim());
      const confirmPass = onlyDigits(el.confirmPassword.value.trim());

      if (!oldPass || !newPass || !confirmPass) {
        el.passwordError.textContent = "Заполните все поля.";
        return;
      }

      if (oldPass !== state.data.password) {
        el.passwordError.textContent = "Старый пароль неверный.";
        return;
      }

      if (newPass.length < 4) {
        el.passwordError.textContent = "Новый пароль минимум 4 цифры.";
        return;
      }

      if (newPass !== confirmPass) {
        el.passwordError.textContent = "Пароли не совпадают.";
        return;
      }

      state.data.password = newPass;
      saveData();
      el.passwordForm.reset();
      el.passwordSuccess.textContent = "Пароль обновлен.";
    });
  }

  bindDigitInputs();
  bindEvents();
  renderAuthState();
})();
