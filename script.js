// ===================================
// EARN CIRCLE - MAIN JAVASCRIPT
// ===================================


// DEFAULT DATA

const defaultState = {
    name: "Anujith",
    goal: 10000,

    shareEarnings: true,
    shareName: true,

    earnings: []
};


// LOAD SAVED DATA

let state;

try {
    const saved = localStorage.getItem("earnCircleData");

    state = saved
        ? { ...defaultState, ...JSON.parse(saved) }
        : { ...defaultState };

    if (!Array.isArray(state.earnings)) {
        state.earnings = [];
    }

} catch (error) {
    state = { ...defaultState };
}


function saveData() {
    localStorage.setItem("earnCircleData", JSON.stringify(state));
}


// HELPER FUNCTIONS

function getElement(id) {
    return document.getElementById(id);
}


function formatMoney(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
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


function getInitial(name) {
    return (name || "U").trim().charAt(0).toUpperCase();
}


function getTotalEarnings() {
    return state.earnings.reduce((total, item) => {
        return total + Number(item.amount);
    }, 0);
}


function getMonthlyEarnings() {
    const now = new Date();

    return state.earnings.reduce((total, item) => {

        const date = new Date(item.date + "T00:00:00");

        if (
            date.getMonth() === now.getMonth() &&
            date.getFullYear() === now.getFullYear()
        ) {
            return total + Number(item.amount);
        }

        return total;

    }, 0);
}


function getGoalPercentage(amount, goal) {
    if (goal <= 0) return 0;

    return Math.min(Math.round((amount / goal) * 100), 100);
}


// NAVIGATION

function showPage(pageName) {

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });

    const selectedPage = getElement(pageName);

    if (!selectedPage) return;

    selectedPage.classList.add("active");

    const selectedButton = document.querySelector(
        `.nav-btn[data-page="${pageName}"]`
    );

    if (selectedButton) {
        selectedButton.classList.add("active");
    }

    const titles = {
        dashboard: "Dashboard",
        earnings: "My Earnings",
        leaderboard: "Leaderboard",
        challenges: "Challenges",
        profile: "My Profile"
    };

    getElement("pageTitle").textContent = titles[pageName];

    renderAll();
}


document.querySelectorAll(".nav-btn").forEach(button => {

    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });

});


// PROFILE DISPLAY

function updateIdentity() {

    const initial = getInitial(state.name);

    getElement("topName").textContent = state.name;
    getElement("topAvatar").textContent = initial;
    getElement("profileAvatar").textContent = initial;
    getElement("welcomeName").textContent = state.name;

}


// DASHBOARD

function renderDashboard() {

    const total = getTotalEarnings();
    const monthly = getMonthlyEarnings();

    const percentage = getGoalPercentage(monthly, state.goal);

    getElement("totalEarnings").textContent = formatMoney(total);

    getElement("monthlyEarnings").textContent = formatMoney(monthly);

    getElement("totalRecords").textContent = state.earnings.length;

    getElement("goalProgress").textContent = percentage + "%";

    getElement("goalAmount").textContent = formatMoney(state.goal);

    getElement("goalBar").style.width = percentage + "%";

    getElement("goalMessage").textContent =
        percentage >= 100
            ? "Congratulations! You reached your goal!"
            : formatMoney(Math.max(state.goal - monthly, 0)) + " left to reach your goal.";

    renderRecentEarnings();

}


function renderRecentEarnings() {

    const container = getElement("recentEarnings");

    const recent = [...state.earnings]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5);

    if (recent.length === 0) {

        container.innerHTML = `
            <p class="empty-message">
                No earnings yet. Add your first earning!
            </p>
        `;

        return;
    }

    container.innerHTML = recent.map(item => `

        <div class="earning-item">

            <div>
                <strong>${escapeHtml(item.source)}</strong>
                <p>${escapeHtml(item.date)}</p>
            </div>

            <strong class="amount">
                ${formatMoney(item.amount)}
            </strong>

        </div>

    `).join("");

}


// EARNINGS PAGE

function renderEarnings() {

    const table = getElement("earningsTable");

    if (state.earnings.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="4">No earnings recorded yet.</td>
            </tr>
        `;

        return;
    }

    const sorted = [...state.earnings]
        .sort((a, b) => b.date.localeCompare(a.date));

    table.innerHTML = sorted.map(item => `

        <tr>

            <td>${escapeHtml(item.source)}</td>

            <td>${escapeHtml(item.date)}</td>

            <td class="amount">
                ${formatMoney(item.amount)}
            </td>

            <td>
                <button
                    class="delete-btn"
                    onclick="deleteEarning('${item.id}')">
                    Delete
                </button>
            </td>

        </tr>

    `).join("");

}


// OPEN FORM

function openEarningForm() {

    getElement("earningForm").reset();

    getElement("dateInput").value =
        new Date().toISOString().slice(0, 10);

    getElement("earningModal").classList.add("show");

}


function closeEarningForm() {

    getElement("earningModal").classList.remove("show");

}


// ADD EARNINGS

getElement("earningForm").addEventListener("submit", function(event) {

    event.preventDefault();

    const amount = Number(getElement("amountInput").value);

    const source = getElement("sourceInput").value.trim();

    const date = getElement("dateInput").value;

    const description = getElement("descriptionInput").value.trim();

    const proofFile = getElement("proofInput").files[0];

    if (!Number.isFinite(amount) || amount <= 0) {
        alert("Enter a valid amount.");
        return;
    }

    if (!source || !date) {
        alert("Please fill in the required fields.");
        return;
    }

    const earning = {

        id: Date.now().toString(),

        amount: amount,

        source: source,

        date: date,

        description: description,

        proofName: proofFile ? proofFile.name : ""

    };

    state.earnings.push(earning);

    saveData();

    closeEarningForm();

    renderAll();

    alert("Earnings added successfully!");

});


// DELETE EARNINGS

function deleteEarning(id) {

    const confirmed = confirm("Delete this earning record?");

    if (!confirmed) return;

    state.earnings = state.earnings.filter(item => item.id !== id);

    saveData();

    renderAll();

}


// LEADERBOARD

function renderLeaderboard() {

    const container = getElement("leaderboardList");

    const users = [

        {
            name: "Rahul",
            amount: 18000
        },

        {
            name: "Priya",
            amount: 14500
        },

        {
            name: "Karan",
            amount: 12000
        }

    ];

    if (state.shareName && state.shareEarnings) {

        users.push({
            name: state.name,
            amount: getMonthlyEarnings(),
            currentUser: true
        });

    }

    users.sort((a, b) => b.amount - a.amount);

    container.innerHTML = users.map((user, index) => `

        <div class="rank-item">

            <div class="rank-left">

                <span class="rank-number">
                    #${index + 1}
                </span>

                <span class="rank-name">
                    ${escapeHtml(user.name)}
                    ${user.currentUser ? "(You)" : ""}
                </span>

            </div>

            <span class="rank-amount">
                ${formatMoney(user.amount)}
            </span>

        </div>

    `).join("");

}


// CHALLENGES

function renderChallenges() {

    const total = getTotalEarnings();

    const monthly = getMonthlyEarnings();

    const firstGoal = getGoalPercentage(total, 1000);

    const secondGoal = getGoalPercentage(monthly, state.goal);

    getElement("challengeOneBar").style.width = firstGoal + "%";

    getElement("challengeOneText").textContent =
        firstGoal + "% completed";

    getElement("challengeTwoBar").style.width = secondGoal + "%";

    getElement("challengeTwoText").textContent =
        secondGoal + "% completed";

    getElement("challengeGoal").textContent = formatMoney(state.goal);

}


// PROFILE

function loadProfile() {

    getElement("nameInput").value = state.name;

    getElement("goalInput").value = state.goal;

    getElement("shareEarnings").checked = state.shareEarnings;

    getElement("shareName").checked = state.shareName;

}


function saveProfile() {

    const name = getElement("nameInput").value.trim();

    const goal = Number(getElement("goalInput").value);

    if (!name) {
        alert("Please enter your name.");
        return;
    }

    if (!Number.isFinite(goal) || goal <= 0) {
        alert("Enter a valid monthly goal.");
        return;
    }

    state.name = name;

    state.goal = goal;

    state.shareEarnings =
        getElement("shareEarnings").checked;

    state.shareName =
        getElement("shareName").checked;

    saveData();

    renderAll();

    alert("Profile updated successfully!");

}


// RENDER EVERYTHING

function renderAll() {

    updateIdentity();

    renderDashboard();

    renderEarnings();

    renderLeaderboard();

    renderChallenges();

    loadProfile();

}


// CLOSE MODAL WHEN CLICKING OUTSIDE

getElement("earningModal").addEventListener("click", function(event) {

    if (event.target === this) {
        closeEarningForm();
    }

});


// START APPLICATION

renderAll();

showPage("dashboard");