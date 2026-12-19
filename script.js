// ==========================================
// EARN CIRCLE - FINANCIAL TRACKER
// ==========================================
(async function protectDashboard() {

    const { data } = await supabaseClient.auth.getSession();

    if (!data.session) {
        window.location.href = "login.html";
        return;
    }

})();

const STORAGE_KEY = "earnCircleData";

const defaultState = {
    name: "Anujith",
    goal: 10000,
    shareEarnings: true,
    shareName: true,
    transactions: [],
    debts: []
};

let state;

// ==========================================
// LOAD DATA + MIGRATE OLD EARNINGS
// ==========================================

function loadData() {
    try {
        const saved = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "null"
        );

        if (!saved) {
            return { ...defaultState };
        }

        const loaded = {
            ...defaultState,
            ...saved
        };

        // Preserve previous earnings records.
        if (Array.isArray(saved.transactions)) {
            loaded.transactions = saved.transactions;
        } else {
            loaded.transactions = (saved.earnings || []).map(item => ({
                id: String(item.id || Date.now() + Math.random()),
                type: "income",
                amount: Number(item.amount) || 0,
                source: item.source || "Previous earnings",
                date: item.date || today(),
                notes: item.description || ""
            }));
        }

        loaded.debts = Array.isArray(saved.debts)
            ? saved.debts
            : [];

        return loaded;

    } catch (error) {
        console.error("Data loading error:", error);
        return { ...defaultState };
    }
}

state = loadData();

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function $(id) {
    return document.getElementById(id);
}

function today() {
    const date = new Date();
    const offset = date.getTimezoneOffset();

    return new Date(date.getTime() - offset * 60000)
        .toISOString()
        .slice(0, 10);
}

function money(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function initial(name) {
    return (name || "U").trim().charAt(0).toUpperCase();
}

function monthKey(dateString) {
    return String(dateString).slice(0, 7);
}

function isCurrentMonth(dateString) {
    return monthKey(dateString) === today().slice(0, 7);
}

function percentage(value, maximum) {
    if (maximum <= 0) return 0;

    return Math.min(100, (value / maximum) * 100);
}

function generateId() {
    return Date.now().toString() +
        Math.random().toString(16).slice(2);
}

// ==========================================
// FINANCIAL CALCULATIONS
// ==========================================

function sumTransactions(type) {
    return state.transactions
        .filter(item => item.type === type)
        .reduce((sum, item) => sum + Number(item.amount), 0);
}

function totalIncome() {
    return sumTransactions("income");
}

function totalExpenses() {
    return sumTransactions("expense");
}

function outstanding(type) {
    return state.debts
        .filter(item => item.type === type)
        .reduce((sum, item) => {
            const remaining =
                Number(item.amount) - Number(item.repaid || 0);

            return sum + Math.max(0, remaining);
        }, 0);
}

function borrowedTotal() {
    return outstanding("borrowed");
}

function lentTotal() {
    return outstanding("lent");
}

function netCash() {
    return totalIncome() - totalExpenses();
}

function adjustedPosition() {
    return netCash() - borrowedTotal() + lentTotal();
}

function monthlyTotal(type) {
    return state.transactions
        .filter(item =>
            item.type === type &&
            isCurrentMonth(item.date)
        )
        .reduce((sum, item) => sum + Number(item.amount), 0);
}

// ==========================================
// NAVIGATION
// ==========================================

const pageTitles = {
    dashboard: "Dashboard",
    finances: "Financial Overview",
    earnings: "Income",
    expenses: "Expenses",
    debts: "Debt Tracker",
    leaderboard: "Leaderboard",
    challenges: "Challenges",
    profile: "My Profile"
};

function showPage(pageName) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });

    const page = $(pageName);

    if (!page) return;

    page.classList.add("active");

    const button = document.querySelector(
        `.nav-btn[data-page="${pageName}"]`
    );

    if (button) {
        button.classList.add("active");
    }

    $("pageTitle").textContent =
        pageTitles[pageName] || "EarnCircle";

    renderAll();
}

document.querySelectorAll(".nav-btn").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

// ==========================================
// PROFILE IDENTITY
// ==========================================

function updateIdentity() {
    const letter = initial(state.name);

    $("topName").textContent = state.name;
    $("topAvatar").textContent = letter;
    $("profileAvatar").textContent = letter;
    $("welcomeName").textContent = state.name;
}

// ==========================================
// CHART DATA
// ==========================================

function lastSixMonths() {
    const result = [];
    const current = new Date();

    for (let i = 5; i >= 0; i--) {
        const date = new Date(
            current.getFullYear(),
            current.getMonth() - i,
            1
        );

        const key =
            date.getFullYear() + "-" +
            String(date.getMonth() + 1).padStart(2, "0");

        result.push({
            key,
            label: date.toLocaleDateString("en-IN", {
                month: "short"
            })
        });
    }

    return result;
}

function chartData() {
    return lastSixMonths().map(month => {
        const income = state.transactions
            .filter(item =>
                item.type === "income" &&
                monthKey(item.date) === month.key
            )
            .reduce((sum, item) => sum + Number(item.amount), 0);

        const expense = state.transactions
            .filter(item =>
                item.type === "expense" &&
                monthKey(item.date) === month.key
            )
            .reduce((sum, item) => sum + Number(item.amount), 0);

        return {
            ...month,
            income,
            expense
        };
    });
}

function renderIncomeExpenseChart(containerId) {
    const container = $(containerId);

    if (!container) return;

    const data = chartData();

    const max = Math.max(
        1,
        ...data.map(item =>
            Math.max(item.income, item.expense)
        )
    );

    container.innerHTML = data.map(item => {
        const incomeHeight =
            percentage(item.income, max);

        const expenseHeight =
            percentage(item.expense, max);

        return `
            <div class="chart-month">

                <div class="bar-pair">

                    <div
                        class="bar income-bar"
                        style="height:${incomeHeight}%"
                        title="Income: ${money(item.income)}">
                    </div>

                    <div
                        class="bar expense-bar"
                        style="height:${expenseHeight}%"
                        title="Expenses: ${money(item.expense)}">
                    </div>

                </div>

                <span>${escapeHtml(item.label)}</span>

            </div>
        `;
    }).join("");
}

// ==========================================
// DEBT CHART
// ==========================================

function renderDebtChart() {
    const container = $("debtChart");

    if (!container) return;

    const borrowed = borrowedTotal();
    const lent = lentTotal();

    const max = Math.max(1, borrowed, lent);

    container.innerHTML = `

        <div class="debt-meter">

            <div class="debt-meter-label">
                <span>You owe</span>
                <strong>${money(borrowed)}</strong>
            </div>

            <div class="debt-meter-track">
                <div
                    class="debt-meter-fill borrowed-fill"
                    style="width:${percentage(borrowed, max)}%">
                </div>
            </div>

        </div>

        <div class="debt-meter">

            <div class="debt-meter-label">
                <span>Owed to you</span>
                <strong>${money(lent)}</strong>
            </div>

            <div class="debt-meter-track">
                <div
                    class="debt-meter-fill lent-fill"
                    style="width:${percentage(lent, max)}%">
                </div>
            </div>

        </div>

    `;
}

// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {
    const income = totalIncome();
    const expenses = totalExpenses();

    $("totalIncome").textContent = money(income);
    $("totalExpenses").textContent = money(expenses);

    $("totalBorrowed").textContent =
        money(borrowedTotal());

    $("totalLent").textContent =
        money(lentTotal());

    $("netBalance").textContent =
        money(netCash());

    $("adjustedPosition").textContent =
        money(adjustedPosition());

    const monthIncome = monthlyTotal("income");
    const monthExpenses = monthlyTotal("expense");

    $("monthIncome").textContent = money(monthIncome);
    $("monthExpenses").textContent = money(monthExpenses);

    $("monthRemaining").textContent =
        money(monthIncome - monthExpenses);

    const spendingRate = percentage(
        monthExpenses,
        Math.max(1, monthIncome)
    );

    $("expenseBar").style.width =
        spendingRate + "%";

    $("expenseMessage").textContent =
        monthIncome === 0
            ? "Add income to see your monthly spending ratio."
            : monthExpenses > monthIncome
                ? "Your spending is higher than your income this month."
                : "You're spending within your recorded monthly income.";

    renderIncomeExpenseChart("dashboardChart");
    renderRecentActivity();
}

// ==========================================
// FINANCIAL OVERVIEW
// ==========================================

function renderFinances() {
    renderIncomeExpenseChart("financeChart");
    renderDebtChart();

    $("overviewBorrowed").textContent =
        money(borrowedTotal());

    $("overviewLent").textContent =
        money(lentTotal());

    $("overviewIncome").textContent =
        money(totalIncome());

    $("overviewExpenses").textContent =
        money(totalExpenses());

    $("overviewCash").textContent =
        money(netCash());

    $("overviewAdjusted").textContent =
        money(adjustedPosition());
}

// ==========================================
// RECENT ACTIVITY
// ==========================================

function renderRecentActivity() {
    const transactions = state.transactions.map(item => ({
        ...item,
        label: item.source,
        displayType: item.type
    }));

    const debts = state.debts.map(item => ({
        ...item,
        label: item.person || item.source,
        displayType: item.type
    }));

    const activity = [...transactions, ...debts]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 6);

    if (!activity.length) {
        $("recentActivity").innerHTML = `
            <p class="empty-state">
                No activity yet. Add your first record!
            </p>
        `;
        return;
    }

    const labels = {
        income: "Income",
        expense: "Expense",
        borrowed: "Borrowed",
        lent: "Lent"
    };

    $("recentActivity").innerHTML = activity.map(item => {

        const positive =
            item.displayType === "income" ||
            item.displayType === "lent";

        return `
            <div class="earning-item">

                <div>
                    <strong>${escapeHtml(item.label || "Record")}</strong>

                    <p>
                        ${labels[item.displayType]} ·
                        ${escapeHtml(item.date)}
                    </p>
                </div>

                <strong class="${positive ? "positive" : "negative"}">
                    ${money(item.amount)}
                </strong>

            </div>
        `;

    }).join("");
}

// ==========================================
// INCOME + EXPENSE TABLES
// ==========================================

function renderTransactionTable(type, containerId) {
    const container = $(containerId);

    if (!container) return;

    const items = state.transactions
        .filter(item => item.type === type)
        .sort((a, b) => b.date.localeCompare(a.date));

    if (!items.length) {
        container.innerHTML = `
            <tr>
                <td colspan="4">No records yet.</td>
            </tr>
        `;
        return;
    }

    container.innerHTML = items.map(item => `
        <tr>

            <td>${escapeHtml(item.source)}</td>

            <td>${escapeHtml(item.date)}</td>

            <td class="amount">
                ${money(item.amount)}
            </td>

            <td>
                <button
                    class="delete-btn"
                    onclick="deleteTransaction('${item.id}')">
                    Delete
                </button>
            </td>

        </tr>
    `).join("");
}

function deleteTransaction(id) {
    if (!confirm("Delete this transaction?")) return;

    state.transactions = state.transactions.filter(
        item => item.id !== id
    );

    saveData();
    renderAll();
}

// ==========================================
// DEBT TRACKER
// ==========================================

function renderDebts() {
    $("debtBorrowedCard").textContent =
        money(borrowedTotal());

    $("debtLentCard").textContent =
        money(lentTotal());

    const items = [...state.debts]
        .sort((a, b) => b.date.localeCompare(a.date));

    if (!items.length) {
        $("debtTable").innerHTML = `
            <tr>
                <td colspan="5">No debt records yet.</td>
            </tr>
        `;
        return;
    }

    $("debtTable").innerHTML = items.map(item => {

        const remaining = Math.max(
            0,
            Number(item.amount) - Number(item.repaid || 0)
        );

        const typeLabel =
            item.type === "borrowed"
                ? "You borrowed"
                : "You lent";

        return `
            <tr>

                <td>${typeLabel}</td>

                <td>${escapeHtml(item.person || "Not specified")}</td>

                <td>${money(item.amount)}</td>

                <td class="amount">
                    ${money(remaining)}
                </td>

                <td>

                    ${remaining > 0 ? `
                        <button
                            class="repay-btn"
                            onclick="repayDebt('${item.id}')">
                            Repay
                        </button>
                    ` : `
                        <span class="positive">Settled</span>
                    `}

                    <button
                        class="delete-btn"
                        onclick="deleteDebt('${item.id}')">
                        Delete
                    </button>

                </td>

            </tr>
        `;

    }).join("");
}

// ==========================================
// REPAYMENT
// ==========================================

function repayDebt(id) {
    const item = state.debts.find(
        debt => debt.id === id
    );

    if (!item) return;

    const remaining = Math.max(
        0,
        Number(item.amount) - Number(item.repaid || 0)
    );

    const answer = prompt(
        `Outstanding amount: ${money(remaining)}\nEnter repayment amount:`
    );

    if (answer === null) return;

    const amount = Number(answer);

    if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        amount > remaining
    ) {
        alert("Enter a valid repayment amount.");
        return;
    }

    item.repaid =
        Number(item.repaid || 0) + amount;

    saveData();
    renderAll();

    alert("Repayment recorded successfully!");
}

function deleteDebt(id) {
    if (!confirm("Delete this debt record?")) return;

    state.debts = state.debts.filter(
        item => item.id !== id
    );

    saveData();
    renderAll();
}

// ==========================================
// ADD RECORD FORM
// ==========================================

function openRecordForm(type) {
    $("recordForm").reset();

    $("recordType").value = type;
    $("dateInput").value = today();

    const titles = {
        income: "Add Income",
        expense: "Add Expense",
        borrowed: "Record Money Borrowed",
        lent: "Record Money Lent"
    };

    const hints = {
        income: "Record money you received.",
        expense: "Record money you spent.",
        borrowed: "Record money you borrowed.",
        lent: "Record money you lent."
    };

    $("modalTitle").textContent = titles[type];
    $("modalSubtitle").textContent = hints[type];

    $("descriptionLabel").textContent =
        type === "income"
            ? "Income Source"
            : type === "expense"
                ? "Expense Category"
                : "Description";

    $("sourceInput").placeholder =
        type === "income"
            ? "Freelancing, salary, business..."
            : type === "expense"
                ? "Food, travel, shopping..."
                : "Reason for the loan...";

    $("personField").classList.toggle(
        "hidden",
        type !== "borrowed" && type !== "lent"
    );

    $("recordModal").classList.add("show");
}

function closeRecordForm() {
    $("recordModal").classList.remove("show");
}

// ==========================================
// SAVE RECORD
// ==========================================

$("recordForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const type = $("recordType").value;
    const amount = Number($("amountInput").value);
    const source = $("sourceInput").value.trim();
    const date = $("dateInput").value;
    const person = $("personInput").value.trim();
    const notes = $("notesInput").value.trim();

    if (!["income", "expense", "borrowed", "lent"].includes(type)) {
        alert("Invalid record type.");
        return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid amount.");
        return;
    }

    if (!source || !date) {
        alert("Please complete all required fields.");
        return;
    }

    if (
        (type === "borrowed" || type === "lent") &&
        !person
    ) {
        alert("Please enter the person's name.");
        return;
    }

    const id = generateId();

    if (type === "income" || type === "expense") {

        state.transactions.push({
            id,
            type,
            amount,
            source,
            date,
            notes
        });

    } else {

        state.debts.push({
            id,
            type,
            amount,
            repaid: 0,
            source,
            person,
            date,
            notes
        });

    }

    saveData();
    closeRecordForm();
    renderAll();

    alert("Record saved successfully!");
});

// Close modal by clicking outside.
$("recordModal").addEventListener("click", function(event) {
    if (event.target === this) {
        closeRecordForm();
    }
});

// ==========================================
// LEADERBOARD
// ==========================================

function renderLeaderboard() {

    const users = [
        { name: "Rahul", amount: 18000 },
        { name: "Priya", amount: 14500 },
        { name: "Karan", amount: 12000 }
    ];

    if (state.shareName && state.shareEarnings) {
        users.push({
            name: state.name + " (You)",
            amount: monthlyTotal("income")
        });
    }

    users.sort((a, b) => b.amount - a.amount);

    $("leaderboardList").innerHTML =
        users.map((user, index) => `
            <div class="rank-item">

                <span>
                    <strong class="rank-number">
                        #${index + 1}
                    </strong>

                    ${escapeHtml(user.name)}
                </span>

                <strong class="rank-amount">
                    ${money(user.amount)}
                </strong>

            </div>
        `).join("");
}

// ==========================================
// CHALLENGES
// ==========================================

function renderChallenges() {

    const total = totalIncome();
    const monthly = monthlyTotal("income");

    $("challengeIncome").textContent =
        `${money(total)} / ${money(1000)}`;

    $("challengeGoal").textContent =
        money(state.goal);

    $("challengeOneBar").style.width =
        percentage(total, 1000) + "%";

    $("challengeTwoBar").style.width =
        percentage(monthly, state.goal) + "%";
}

// ==========================================
// PROFILE
// ==========================================

function loadProfile() {

    $("nameInput").value = state.name;
    $("goalInput").value = state.goal;

    $("shareEarnings").checked =
        state.shareEarnings;

    $("shareName").checked =
        state.shareName;
}

function saveProfile() {

    const name = $("nameInput").value.trim();
    const goal = Number($("goalInput").value);

    if (!name) {
        alert("Enter your name.");
        return;
    }

    if (!Number.isFinite(goal) || goal <= 0) {
        alert("Enter a valid monthly goal.");
        return;
    }

    state.name = name;
    state.goal = goal;

    state.shareEarnings =
        $("shareEarnings").checked;

    state.shareName =
        $("shareName").checked;

    saveData();
    renderAll();

    alert("Profile updated successfully!");
}

// ==========================================
// RENDER EVERYTHING
// ==========================================

function renderAll() {

    updateIdentity();

    renderDashboard();
    renderFinances();

    renderTransactionTable(
        "income",
        "incomeTable"
    );

    renderTransactionTable(
        "expense",
        "expenseTable"
    );

    renderDebts();
    renderLeaderboard();
    renderChallenges();
    loadProfile();
}

// ==========================================
// START APPLICATION
// ==========================================

renderAll();
showPage("dashboard");

async function logoutEarnCircle() {
    await supabaseClient.auth.signOut();
    window.location.href = "login.html";
}

async function loadUserName() {
    const { data: { user } } = await supabaseClient.auth.getUser();

    if (user) {
        const name = user.user_metadata.full_name || user.email;

        document.getElementById("topName").textContent = name;
        document.getElementById("topAvatar").textContent =
            name.charAt(0).toUpperCase();
    }
}

loadUserName();