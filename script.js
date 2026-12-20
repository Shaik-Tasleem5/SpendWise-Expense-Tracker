
// =====================================
// SPENDWISE - COMPLETE EXPENSE TRACKER
// =====================================

// Get HTML elements
const dialog = document.getElementById("transactionDialog");
const transactionForm = document.getElementById("transactionForm");

const nameInput = document.getElementById("transactionName");
const amountInput = document.getElementById("transactionAmount");
const typeInput = document.getElementById("transactionType");
const categoryInput = document.getElementById("transactionCategory");
const dateInput = document.getElementById("transactionDate");

const searchInput = document.getElementById("searchInput");
const typeFilter = document.getElementById("typeFilter");
const categoryFilter = document.getElementById("categoryFilter");

const budgetForm = document.getElementById("budgetForm");
const budgetInput = document.getElementById("monthlyBudget");

// Load saved data from the browser
function loadTransactions() {
    try {
        const saved = JSON.parse(localStorage.getItem("spendwiseTransactions"));
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

let transactions = loadTransactions();
let monthlyBudget = Number(localStorage.getItem("spendwiseBudget")) || 0;
let editingId = null;

// Currency formatter
function formatCurrency(amount) {
    return Number(amount).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2
    });
}

// Get today's date in local time
function getTodayDate() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Check whether a transaction belongs to this month
function isThisMonth(dateString) {
    const date = new Date(dateString + "T12:00:00");
    const today = new Date();

    return (
        date.getFullYear() === today.getFullYear() &&
        date.getMonth() === today.getMonth()
    );
}

// Save transactions
function saveTransactions() {
    localStorage.setItem(
        "spendwiseTransactions",
        JSON.stringify(transactions)
    );
}

// Category icons
function getCategoryIcon(category) {
    const icons = {
        Food: "🍔",
        Shopping: "🛍️",
        Travel: "🚗",
        Salary: "💰",
        Education: "📚",
        Bills: "🧾",
        Health: "❤️",
        Entertainment: "🎬",
        Other: "💳"
    };

    return icons[category] || "💳";
}

// Calculate dashboard totals
function updateDashboard() {
    const income = transactions
        .filter(item => item.type === "income")
        .reduce((total, item) => total + Number(item.amount), 0);

    const expenses = transactions
        .filter(item => item.type === "expense")
        .reduce((total, item) => total + Number(item.amount), 0);

    const balance = income - expenses;

    document.getElementById("totalIncome").textContent =
        formatCurrency(income);

    document.getElementById("totalExpenses").textContent =
        formatCurrency(expenses);

    document.getElementById("totalBalance").textContent =
        formatCurrency(balance);

    updateMonthlyAnalytics();
    updateBudget();
}

// Create a transaction row safely
function createTransactionElement(item, showActions = false) {
    const row = document.createElement("div");
    row.className = "transaction-item";

    const info = document.createElement("div");
    info.className = "transaction-info";

    const icon = document.createElement("div");
    icon.className = "transaction-icon";
    icon.textContent = getCategoryIcon(item.category);

    const details = document.createElement("div");

    const title = document.createElement("h3");
    title.textContent = item.name;

    const subtitle = document.createElement("p");
    subtitle.textContent = `${item.category} • ${item.date}`;

    details.append(title, subtitle);
    info.append(icon, details);

    const right = document.createElement("div");
    right.className = "transaction-right";

    const amount = document.createElement("span");
    amount.className = "transaction-amount " +
        (item.type === "income" ? "amount-income" : "amount-expense");

    amount.textContent =
        (item.type === "income" ? "+ " : "- ") +
        formatCurrency(item.amount);

    right.appendChild(amount);

    if (showActions) {
        const actions = document.createElement("div");
        actions.className = "action-buttons";

        const editButton = document.createElement("button");
        editButton.className = "small-btn";
        editButton.textContent = "Edit";
        editButton.type = "button";
        editButton.addEventListener("click", () => editTransaction(item.id));

        const deleteButton = document.createElement("button");
        deleteButton.className = "small-btn delete-btn";
        deleteButton.textContent = "Delete";
        deleteButton.type = "button";
        deleteButton.addEventListener("click", () => deleteTransaction(item.id));

        actions.append(editButton, deleteButton);
        right.appendChild(actions);
    }

    row.append(info, right);
    return row;
}

// Display recent transactions on dashboard
function displayRecentTransactions() {
    const container = document.getElementById("recentTransactions");
    container.replaceChildren();

    const recent = [...transactions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5);

    if (recent.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No transactions yet. Add your first transaction!";
        container.appendChild(message);
        return;
    }

    recent.forEach(item => {
        container.appendChild(createTransactionElement(item));
    });
}

// Display all transactions, with search and filters
function displayAllTransactions() {
    const container = document.getElementById("allTransactions");
    const emptyMessage = document.getElementById("emptyTransactions");

    container.replaceChildren();

    const searchText = searchInput.value.toLowerCase().trim();
    const selectedType = typeFilter.value;
    const selectedCategory = categoryFilter.value;

    const filtered = [...transactions]
        .filter(item => {
            const matchesSearch =
                item.name.toLowerCase().includes(searchText) ||
                item.category.toLowerCase().includes(searchText);

            const matchesType =
                selectedType === "all" || item.type === selectedType;

            const matchesCategory =
                selectedCategory === "all" ||
                item.category === selectedCategory;

            return matchesSearch && matchesType && matchesCategory;
        })
        .sort((a, b) => b.date.localeCompare(a.date));

    emptyMessage.hidden = filtered.length !== 0;

    filtered.forEach(item => {
        container.appendChild(createTransactionElement(item, true));
    });
}

// Display all transaction sections
function refreshPage() {
    updateDashboard();
    displayRecentTransactions();
    displayAllTransactions();
}

// Open the dialog for a new transaction
function openAddDialog() {
    editingId = null;
    transactionForm.reset();

    document.getElementById("dialogTitle").textContent = "Add Transaction";
    dateInput.value = getTodayDate();
    typeInput.value = "expense";

    dialog.showModal();
    nameInput.focus();
}

// Open the dialog with existing transaction details
function editTransaction(id) {
    const item = transactions.find(transaction => transaction.id === id);

    if (!item) return;

    editingId = id;

    document.getElementById("dialogTitle").textContent = "Edit Transaction";

    nameInput.value = item.name;
    amountInput.value = item.amount;
    typeInput.value = item.type;
    categoryInput.value = item.category;
    dateInput.value = item.date;

    dialog.showModal();
}

// Delete a transaction
function deleteTransaction(id) {
    const confirmed = confirm("Are you sure you want to delete this transaction?");

    if (!confirmed) return;

    transactions = transactions.filter(item => item.id !== id);

    saveTransactions();
    refreshPage();
}

// Add or update a transaction
transactionForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const name = nameInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    if (!name || !Number.isFinite(amount) || amount <= 0 || !date) {
        alert("Please enter valid transaction details.");
        return;
    }

    if (editingId !== null) {
        const item = transactions.find(transaction => transaction.id === editingId);

        if (item) {
            item.name = name;
            item.amount = amount;
            item.type = type;
            item.category = category;
            item.date = date;
        }
    } else {
        const newTransaction = {
            id: Date.now().toString() + Math.random().toString(16).slice(2),
            name,
            amount,
            type,
            category,
            date
        };

        transactions.push(newTransaction);
    }

    saveTransactions();
    refreshPage();

    dialog.close();
    transactionForm.reset();
    editingId = null;
});

// Close dialog buttons
document.getElementById("closeDialog").addEventListener("click", () => {
    dialog.close();
});

document.getElementById("cancelDialog").addEventListener("click", () => {
    dialog.close();
});

// Add transaction buttons
document.getElementById("openTransactionBtn")
    .addEventListener("click", openAddDialog);

document.getElementById("openTransactionBtn2")
    .addEventListener("click", openAddDialog);

// Search and filter events
searchInput.addEventListener("input", displayAllTransactions);
typeFilter.addEventListener("change", displayAllTransactions);
categoryFilter.addEventListener("change", displayAllTransactions);

// Save monthly budget
budgetForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const amount = Number(budgetInput.value);

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Please enter a valid budget amount.");
        return;
    }

    monthlyBudget = amount;
    localStorage.setItem("spendwiseBudget", String(monthlyBudget));

    updateBudget();
    alert("Your monthly budget has been saved!");
});

// Update monthly budget display
function updateBudget() {
    const monthlyExpenses = transactions
        .filter(item => item.type === "expense" && isThisMonth(item.date))
        .reduce((total, item) => total + Number(item.amount), 0);

    document.getElementById("monthlySpent").textContent =
        formatCurrency(monthlyExpenses);

    const remainingElement = document.getElementById("budgetRemaining");
    const progressElement = document.getElementById("budgetProgress");
    const messageElement = document.getElementById("budgetMessage");

    if (monthlyBudget <= 0) {
        remainingElement.textContent = "Not set";
        progressElement.style.width = "0%";
        progressElement.classList.remove("over-budget");
        messageElement.textContent = "Set a budget to start tracking your spending.";
        budgetInput.value = "";
        return;
    }

    budgetInput.value = monthlyBudget;

    const remaining = monthlyBudget - monthlyExpenses;
    const percentage = (monthlyExpenses / monthlyBudget) * 100;

    remainingElement.textContent = formatCurrency(remaining);

    progressElement.style.width = Math.min(percentage, 100) + "%";
    progressElement.classList.toggle("over-budget", percentage > 100);

    if (remaining < 0) {
        messageElement.textContent =
            `You are over budget by ${formatCurrency(Math.abs(remaining))}.`;
    } else {
        messageElement.textContent =
            `${Math.min(percentage, 100).toFixed(1)}% of your monthly budget used.`;
    }
}

// Update analytics for the current month
function updateMonthlyAnalytics() {
    const monthlyTransactions = transactions.filter(item => isThisMonth(item.date));

    const income = monthlyTransactions
        .filter(item => item.type === "income")
        .reduce((total, item) => total + Number(item.amount), 0);

    const expenses = monthlyTransactions
        .filter(item => item.type === "expense")
        .reduce((total, item) => total + Number(item.amount), 0);

    document.getElementById("monthIncome").textContent =
        formatCurrency(income);

    document.getElementById("monthExpenses").textContent =
        formatCurrency(expenses);

    document.getElementById("monthCount").textContent =
        monthlyTransactions.length;

    displayCategoryAnalytics(monthlyTransactions);
}

// Show category-wise expenses
function displayCategoryAnalytics(monthlyTransactions) {
    const container = document.getElementById("categoryAnalytics");
    container.replaceChildren();

    const totals = {};

    monthlyTransactions
        .filter(item => item.type === "expense")
        .forEach(item => {
            totals[item.category] =
                (totals[item.category] || 0) + Number(item.amount);
        });

    const categories = Object.entries(totals)
        .sort((a, b) => b[1] - a[1]);

    if (categories.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-message";
        message.textContent = "No expenses recorded this month yet.";
        container.appendChild(message);
        return;
    }

    const highestAmount = categories[0][1];

    categories.forEach(([category, amount]) => {
        const row = document.createElement("div");
        row.className = "category-row";

        const label = document.createElement("div");
        label.className = "category-label";

        const categoryName = document.createElement("span");
        categoryName.textContent = `${getCategoryIcon(category)} ${category}`;

        const categoryAmount = document.createElement("strong");
        categoryAmount.textContent = formatCurrency(amount);

        label.append(categoryName, categoryAmount);

        const track = document.createElement("div");
        track.className = "category-track";

        const fill = document.createElement("div");
        fill.className = "category-fill";
        fill.style.width = (amount / highestAmount * 100) + "%";

        track.appendChild(fill);
        row.append(label, track);
        container.appendChild(row);
    });
}

// Highlight the navigation link for the current section
document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});

// Start the application
refreshPage();
