const modalEl = document.getElementById("addModal");
const modalForm = document.getElementById("modal-form");
const modalTitle = document.getElementById("modal-title");
const modalSubmitBtn = document.getElementById("modal-submit-btn");

const nameInput = document.getElementById("name-input");
const typeInput = document.getElementById("type-input");
const cycleInput = document.getElementById("cycle-input");
const priceInput = document.getElementById("price-input");
const dayInput = document.getElementById("day-input");

const table = document.getElementById("table-subscriptions");
const themeBtn = document.getElementById("theme-button");
const upcomingAlertEl = document.getElementById("upcoming-alert");

const totalPriceEl = document.getElementById("total-price");
const yearlyPriceEl = document.getElementById("yearly-price");
const yearlyTotalCardEl = document.getElementById("yearly-total-card");
const totalCountEl = document.getElementById("total-count");
const pausedCountEl = document.getElementById("paused-count");

const budgetTextEl = document.getElementById("budget-text");
const budgetPercentEl = document.getElementById("budget-percent");
const budgetBarEl = document.getElementById("budget-bar");
const budgetRemainingEl = document.getElementById("budget-remaining");
const editBudgetBtn = document.getElementById("edit-budget-btn");
const budgetEditBox = document.getElementById("budget-edit-box");
const budgetInput = document.getElementById("budget-input");
const saveBudgetBtn = document.getElementById("save-budget-btn");

const categoryBreakdownEl = document.getElementById("category-breakdown");
const searchInput = document.getElementById("search-input");
const filterSelect = document.getElementById("filter-select");
const sortSelect = document.getElementById("sort-select");

const defaultSubs = [
    { id: 1, name: "Spotify Öğrenci", type: "Müzik", cycle: "Aylık", price: 55, day: 5, active: true },
    { id: 2, name: "TOD", type: "Spor", cycle: "Aylık", price: 349, day: 15, active: true },
    { id: 3, name: "Amazon Prime", type: "Eğlence", cycle: "Aylık", price: 49, day: 20, active: true }
];

const savedSubs = localStorage.getItem("subtrack_v4");
let subscriptions = savedSubs ? JSON.parse(savedSubs) : defaultSubs;
let budgetLimit = Number(localStorage.getItem("budgetLimit_v2")) || 1000;
let editingId = null;

// tema ayarı
const savedTheme = localStorage.getItem("theme") || "light";
document.documentElement.setAttribute("data-bs-theme", savedTheme);
themeBtn.innerText = savedTheme === "dark" ? "Aydınlık Tema" : "Karanlık Tema";

const getMonthlyPrice = (sub) => {
    const price = Number(sub.price);
    return sub.cycle === "Yıllık" ? price / 12 : price;
};

const getDaysLeft = (payDay) => {
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = today.getDate();

    if (payDay === day) return 0;

    const targetDate = payDay > day
        ? new Date(year, month, payDay)
        : new Date(year, month + 1, payDay);

    const todayStart = new Date(year, month, day);
    return Math.ceil((targetDate - todayStart) / (1000 * 60 * 60 * 24));
};

const renderUpcomingAlert = (activeSubs) => {
    const upcoming = activeSubs.filter((sub) => getDaysLeft(sub.day || 1) <= 3);

    if (upcoming.length === 0) {
        upcomingAlertEl.classList.add("d-none");
        return;
    }

    const textList = upcoming.map((sub) => {
        const days = getDaysLeft(sub.day || 1);
        const dayText = days === 0 ? "Bugün" : `${days} gün kaldı`;
        return `<strong>${sub.name}</strong> — ${Number(sub.price).toLocaleString("tr-TR")} ₺ (${dayText})`;
    });

    upcomingAlertEl.innerHTML = `<span class="text-muted me-2">Yaklaşan ödeme:</span> ${textList.join(" &nbsp;•&nbsp; ")}`;
    upcomingAlertEl.classList.remove("d-none");
};

const renderBreakdown = (activeSubs, total) => {
    categoryBreakdownEl.innerHTML = "";

    if (total === 0) {
        categoryBreakdownEl.innerHTML = `<p class="text-muted small mb-0">Aktif abonelik bulunmuyor.</p>`;
        return;
    }

    const totalsByCategory = {};
    activeSubs.forEach((sub) => {
        totalsByCategory[sub.type] = (totalsByCategory[sub.type] || 0) + getMonthlyPrice(sub);
    });

    const sortedCategories = Object.entries(totalsByCategory).sort((a, b) => b[1] - a[1]);

    sortedCategories.forEach(([category, amount]) => {
        const percent = Math.round((amount / total) * 100);
        const itemHtml = `
            <div>
                <div class="d-flex justify-content-between small mb-1">
                    <span class="fw-medium">${category}</span>
                    <span class="text-muted tabular-nums">${Math.round(amount).toLocaleString("tr-TR")} ₺ (%${percent})</span>
                </div>
                <div class="progress custom-progress">
                    <div class="progress-bar category-bar" style="width: ${percent}%;"></div>
                </div>
            </div>
        `;
        categoryBreakdownEl.insertAdjacentHTML("beforeend", itemHtml);
    });
};

const updateStats = () => {
    const activeSubs = subscriptions.filter((item) => item.active !== false);
    const pausedCount = subscriptions.length - activeSubs.length;

    let total = 0;
    activeSubs.forEach((item) => {
        total += getMonthlyPrice(item);
    });

    const roundedTotal = Math.round(total);
    const yearlyTotal = Math.round(total * 12);
    const remaining = budgetLimit - roundedTotal;

    totalPriceEl.innerText = `${roundedTotal.toLocaleString("tr-TR")} ₺`;
    yearlyPriceEl.innerText = `Günlük ortalama: ${Math.round(total / 30).toLocaleString("tr-TR")} ₺`;
    yearlyTotalCardEl.innerText = `${yearlyTotal.toLocaleString("tr-TR")} ₺`;
    totalCountEl.innerText = activeSubs.length;
    pausedCountEl.innerText = `${pausedCount} duraklatıldı`;
    budgetTextEl.innerText = `${roundedTotal.toLocaleString("tr-TR")} / ${budgetLimit.toLocaleString("tr-TR")} ₺`;

    if (remaining >= 0) {
        budgetRemainingEl.innerText = `Kalan bütçe: ${remaining.toLocaleString("tr-TR")} ₺`;
    } else {
        budgetRemainingEl.innerText = `Limit ${Math.abs(remaining).toLocaleString("tr-TR")} ₺ aşıldı`;
    }

    const rawPercent = Math.round((total / budgetLimit) * 100);
    const barPercent = Math.min(rawPercent, 100);

    budgetPercentEl.innerText = `%${rawPercent}`;
    budgetBarEl.style.width = `${barPercent}%`;

    budgetBarEl.classList.remove("bg-success", "bg-warning", "bg-danger");
    if (total > budgetLimit) {
        budgetBarEl.classList.add("bg-danger");
    } else if (rawPercent >= 75) {
        budgetBarEl.classList.add("bg-warning");
    } else {
        budgetBarEl.classList.add("bg-success");
    }

    renderUpcomingAlert(activeSubs);
    renderBreakdown(activeSubs, total);
    localStorage.setItem("subtrack_v4", JSON.stringify(subscriptions));
};

const renderTable = () => {
    table.innerHTML = "";

    const searchText = searchInput.value.toLowerCase().trim();
    const selectedCategory = filterSelect.value;
    const sortBy = sortSelect.value;

    let filtered = subscriptions.filter((sub) => {
        const matchesName = sub.name.toLowerCase().includes(searchText);
        const matchesCategory = selectedCategory === "Tümü" || sub.type === selectedCategory;
        return matchesName && matchesCategory;
    });

    if (sortBy === "price-desc") {
        filtered.sort((a, b) => getMonthlyPrice(b) - getMonthlyPrice(a));
    } else if (sortBy === "price-asc") {
        filtered.sort((a, b) => getMonthlyPrice(a) - getMonthlyPrice(b));
    } else if (sortBy === "day-asc") {
        filtered.sort((a, b) => getDaysLeft(a.day || 1) - getDaysLeft(b.day || 1));
    }

    if (filtered.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted py-5 small">
                    Gösterilecek abonelik bulunamadı.
                </td>
            </tr>
        `;
    } else {
        filtered.forEach((sub) => {
            const firstLetter = sub.name.charAt(0).toUpperCase();
            const payDay = sub.day || 1;
            const daysLeft = getDaysLeft(payDay);
            const isActive = sub.active !== false;
            const cycleLabel = sub.cycle === "Yıllık" ? "/ yıl" : "/ ay";

            let dayBadge = "";
            if (!isActive) {
                dayBadge = `<span class="day-pill pill-neutral">Duraklatıldı</span>`;
            } else if (daysLeft === 0) {
                dayBadge = `<span class="day-pill pill-today">Bugün</span>`;
            } else if (daysLeft <= 3) {
                dayBadge = `<span class="day-pill pill-soon">${daysLeft} gün</span>`;
            } else {
                dayBadge = `<span class="day-pill pill-neutral">${daysLeft} gün</span>`;
            }

            const newRow = `
                <tr class="${isActive ? "" : "row-paused"}" data-row-id="${sub.id}">
                    <th scope="row" class="ps-3 fw-normal">
                        <div class="d-flex align-items-center gap-2">
                            <span class="sub-avatar">${firstLetter}</span>
                            <div>
                                <div class="sub-name">${sub.name}</div>
                                <div class="sub-category">${sub.type}</div>
                            </div>
                        </div>
                    </th>
                    <td class="text-muted small text-nowrap">
                        Her ayın ${payDay}'i ${dayBadge}
                    </td>
                    <td class="fw-semibold small tabular-nums text-nowrap">
                        ${Number(sub.price).toLocaleString("tr-TR")} ₺ <span class="text-muted fw-normal">${cycleLabel}</span>
                    </td>
                    <td class="text-end pe-3 text-nowrap">
                        <button type="button" class="row-action-btn" onclick="toggleStatus(${sub.id})">
                            ${isActive ? "Duraklat" : "Aktifleştir"}
                        </button>
                        <button type="button" class="row-action-btn" onclick="openEditModal(${sub.id})">Düzenle</button>
                        <button type="button" class="row-action-btn delete-btn" onclick="deleteRow(${sub.id})">Sil</button>
                    </td>
                </tr>
            `;
            table.insertAdjacentHTML("beforeend", newRow);
        });
    }

    updateStats();
};

const openEditModal = (id) => {
    const item = subscriptions.find((el) => el.id === id);
    if (!item) return;

    editingId = id;
    nameInput.value = item.name;
    typeInput.value = item.type;
    cycleInput.value = item.cycle || "Aylık";
    priceInput.value = item.price;
    dayInput.value = item.day || 1;

    modalTitle.innerText = "Aboneliği Düzenle";
    modalSubmitBtn.innerText = "Güncelle";

    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
};

modalEl.addEventListener("hidden.bs.modal", () => {
    editingId = null;
    modalForm.reset();
    modalTitle.innerText = "Yeni Abonelik Ekle";
    modalSubmitBtn.innerText = "Kaydet";
});

modalForm.addEventListener("submit", (e) => {
    e.preventDefault();

    if (editingId !== null) {
        const item = subscriptions.find((el) => el.id === editingId);
        if (item) {
            item.name = nameInput.value.trim();
            item.type = typeInput.value;
            item.cycle = cycleInput.value;
            item.price = Number(priceInput.value);
            item.day = Number(dayInput.value);
        }
    } else {
        subscriptions.push({
            id: Date.now(),
            name: nameInput.value.trim(),
            type: typeInput.value,
            cycle: cycleInput.value,
            price: Number(priceInput.value),
            day: Number(dayInput.value),
            active: true
        });
    }

    renderTable();
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.hide();
});

const toggleStatus = (id) => {
    const item = subscriptions.find((el) => el.id === id);
    if (!item) return;

    item.active = item.active === false ? true : false;
    renderTable();
};

const deleteRow = (id) => {
    subscriptions = subscriptions.filter((element) => element.id !== id);
    renderTable();
};

editBudgetBtn.addEventListener("click", () => {
    budgetInput.value = budgetLimit;
    budgetEditBox.classList.toggle("d-none");
    budgetInput.focus();
});

saveBudgetBtn.addEventListener("click", () => {
    const newLimit = Number(budgetInput.value);
    if (newLimit > 0) {
        budgetLimit = newLimit;
        localStorage.setItem("budgetLimit_v2", budgetLimit);
        budgetEditBox.classList.add("d-none");
        updateStats();
    }
});

searchInput.addEventListener("input", renderTable);
filterSelect.addEventListener("change", renderTable);
sortSelect.addEventListener("change", renderTable);

themeBtn.addEventListener("click", () => {
    const theme = document.documentElement.getAttribute("data-bs-theme");
    const newTheme = theme === "dark" ? "light" : "dark";

    document.documentElement.setAttribute("data-bs-theme", newTheme);
    themeBtn.innerText = newTheme === "dark" ? "Aydınlık Tema" : "Karanlık Tema";
    localStorage.setItem("theme", newTheme);
});

renderTable();