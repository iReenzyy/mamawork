// --- Данные по умолчанию (если ничего не настроено) ---
const defaultItems = {
    "Дрожжи": { 
        "Фрукта": 5, "Яблочный штрудель": 7, "Мак": 10, "Творог": 6, 
        "Капуста": 15, "Картошка": 12, "Пицца": 13, "Турка": 13, 
        "Плетенка": 13, "Шашлык": 16, "Печень": 11, "Сосиска": 5, 
        "Капуста с сосиской": 15, "Тыква-яблоко": 15 
    },
    "Слойка": { 
        "Синобон": 16, "Хачик": 11, "Чебурек": 11, "Кур/Гриб": 16, 
        "Сендвич": 16, "Самса": 15, "Сыр тв.": 3.5, "Сыр рулет": 6, 
        "Курица ананас": 14, "Грибы": 10, "Шпинат": 10, "Крученик": 11 
    },
    "Отгрузка": { 
        "Филе": 10, "Капуста": 16, "Кисл. сладк": 16, "Соус": 10, 
        "Отбивные": 25 
    },
    "Другое": { 
        "Мак": 14, "Котлеты": 17, "Тыква": 8 
    }
};

// --- Состояние приложения ---
let items = {};
let data = {};
let selectedDate = null;
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();

// --- Инициализация ---
function init() {
    loadData();
    renderHeader();
    renderCalendar();
    updateGrandTotal();
    
    // Регистрация PWA Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js')
            .then(() => console.log('Service Worker registered'))
            .catch(err => console.log('SW failed', err));
    }
}

function loadData() {
    try {
        data = JSON.parse(localStorage.getItem('salaryData')) || {};
    } catch (e) {
        data = {};
    }

    try {
        const savedItems = localStorage.getItem('bakeryItems');
        items = savedItems ? JSON.parse(savedItems) : JSON.parse(JSON.stringify(defaultItems));
    } catch (e) {
        items = JSON.parse(JSON.stringify(defaultItems));
    }
}

// --- Основные функции интерфейса ---

function renderHeader() {
    const date = new Date(currentYear, currentMonth);
    const monthName = date.toLocaleString('ru', { month: 'long', year: 'numeric' });
    document.getElementById("currentMonthDisplay").textContent = monthName.charAt(0).toUpperCase() + monthName.slice(1);
}

function renderCalendar() {
    const calendar = document.getElementById("calendar");
    calendar.innerHTML = "";
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    for (let i = 1; i <= daysInMonth; i++) {
        const dateKey = formatDateKey(currentYear, currentMonth, i);
        const btn = document.createElement("div");
        btn.className = "day-btn";
        btn.textContent = i;
        
        if (data[dateKey] && hasDataForDay(data[dateKey])) {
            btn.classList.add("has-data");
        }

        if (selectedDate === dateKey) {
            btn.classList.add("active");
        }

        btn.onclick = () => selectDate(i);
        calendar.appendChild(btn);
    }
}

function hasDataForDay(dayData) {
    for (let cat in dayData) {
        for (let item in dayData[cat]) {
            if (Number(dayData[cat][item]) > 0) return true;
        }
    }
    return false;
}

function formatDateKey(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function changeMonth(delta) {
    currentMonth += delta;
    if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    } else if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    }
    selectedDate = null;
    document.getElementById("details").innerHTML = `<div class="empty-state">Выберите день, чтобы заполнить данные</div>`;
    renderHeader();
    renderCalendar();
    updateGrandTotal();
}

function selectDate(day) {
    selectedDate = formatDateKey(currentYear, currentMonth, day);
    renderCalendar();
    renderDetailsForm();
}

function renderDetailsForm() {
    const container = document.getElementById("details");
    const dayNum = selectedDate.split('-')[2];
    
    let html = `
        <div class="day-details">
            <div class="day-header">
                <span>Дата: ${dayNum}.${String(currentMonth + 1).padStart(2, '0')}</span>
                <span id="dayTotalBadge" style="color: var(--primary); font-size: 16px;">0.00 грн</span>
            </div>
    `;

    Object.keys(items).forEach(category => {
        html += `<div class='category-title'>${category}</div>`;
        
        Object.keys(items[category]).forEach(item => {
            const price = items[category][item];
            const savedValue = data[selectedDate]?.[category]?.[item] || "";
            
            html += `
                <div class='item-row'>
                    <div class="item-info">
                        <span class="item-name">${item}</span>
                        <span class="item-price">${price} грн/ед.</span>
                    </div>
                    <input 
                        type='number' 
                        inputmode="decimal" 
                        step="any"
                        placeholder="0"
                        value='${savedValue}'
                        data-cat="${category}"
                        data-item="${item}"
                        oninput='handleInput(this)'
                    >
                </div>`;
        });
    });

    html += `<div class='day-total-block'>Итого за день: <span id="dayTotalBottom">0.00</span> грн</div>`;
    html += `</div>`;
    
    container.innerHTML = html;
    updateDayTotalUI();
}

function handleInput(input) {
    const category = input.dataset.cat;
    const item = input.dataset.item;
    const value = input.value;

    if (!data[selectedDate]) data[selectedDate] = {};
    if (!data[selectedDate][category]) data[selectedDate][category] = {};
    
    data[selectedDate][category][item] = value;
    
    if (value === "" || value === "0") {
        delete data[selectedDate][category][item];
    }

    localStorage.setItem('salaryData', JSON.stringify(data));
    updateDayTotalUI();
    updateGrandTotal();
    
    const dayIndex = parseInt(selectedDate.split('-')[2]);
    const calendarBtns = document.querySelectorAll('.day-btn');
    if (calendarBtns[dayIndex - 1]) {
         if (hasDataForDay(data[selectedDate])) {
             calendarBtns[dayIndex - 1].classList.add('has-data');
         } else {
             calendarBtns[dayIndex - 1].classList.remove('has-data');
         }
    }
}

function updateDayTotalUI() {
    if (!selectedDate) return;
    let total = 0;
    const inputs = document.querySelectorAll('#details input');
    inputs.forEach(inp => {
        const cat = inp.dataset.cat;
        const item = inp.dataset.item;
        const val = parseFloat(inp.value) || 0;
        const price = items[cat]?.[item] || 0;
        total += val * price;
    });

    const formattedTotal = total.toFixed(2);
    document.getElementById("dayTotalBadge").textContent = `${formattedTotal} грн`;
    document.getElementById("dayTotalBottom").textContent = formattedTotal;
}

function updateGrandTotal() {
    let grandTotal = 0;
    Object.keys(data).forEach(dayKey => {
        const [year, month] = dayKey.split('-');
        if (parseInt(year) === currentYear && parseInt(month) === currentMonth + 1) {
            Object.keys(data[dayKey]).forEach(category => {
                Object.keys(data[dayKey][category] || {}).forEach(item => {
                    const weight = parseFloat(data[dayKey][category][item]) || 0;
                    if (items[category] && items[category][item]) {
                        grandTotal += weight * items[category][item];
                    }
                });
            });
        }
    });

    document.getElementById("grandTotal").textContent = `${grandTotal.toFixed(2)} грн`;
}

// --- Логика Настроек ---

function toggleSettings() {
    const panel = document.getElementById('settingsPanel');
    const content = document.getElementById('mainContent');
    
    if (panel.classList.contains('hidden')) {
        renderSettingsList();
        panel.classList.remove('hidden');
        content.style.display = 'none';
        window.scrollTo(0, 0);
    } else {
        panel.classList.add('hidden');
        content.style.display = 'block';
        updateGrandTotal();
        if (selectedDate) renderDetailsForm(); 
    }
}

function renderSettingsList() {
    const container = document.getElementById('settingsList');
    let html = '';
    
    Object.keys(items).forEach(category => {
        html += `
            <div class='category-title' style="display: flex; justify-content: space-between; align-items: center; margin-top: 15px;">
                <span style="font-weight: bold;">${category}</span>
                <button onclick="addNewItem('${category}')" style="padding: 4px 8px; font-size: 12px; border-radius: 4px; background: #4f46e5; color: white; border: none; cursor: pointer;">+ Добавить</button>
            </div>`;
            
        Object.keys(items[category]).forEach(item => {
            const price = items[category][item];
            html += `
                <div class="setting-item" style="display: flex; gap: 8px; margin-bottom: 8px; align-items: center;">
                    <input 
                        type="text" 
                        class="setting-input" 
                        value="${item}" 
                        style="flex: 2; width: 100%;"
                        onchange="updateItemName('${category}', '${item}', this.value)"
                        placeholder="Название"
                    >
                    <input 
                        type="number" 
                        class="setting-input" 
                        value="${price}" 
                        style="flex: 1; width: 100%;"
                        onchange="updatePrice('${category}', '${item}', this.value)"
                        placeholder="Цена"
                    >
                    <button onclick="deleteItem('${category}', '${item}')" style="padding: 6px; background: #ff4d4d; color: white; border: none; border-radius: 4px; cursor: pointer; display: flex; align-items: center; justify-content: center;">❌</button>
                </div>
            `;
        });
    });
    container.innerHTML = html;
}

function updateItemName(category, oldName, newName) {
    newName = newName.trim();
    if (!newName || newName === oldName) {
        renderSettingsList(); // Возврат к старому значению в UI
        return;
    }
    if (items[category][newName] !== undefined) {
        alert("Такая позиция уже существует.");
        renderSettingsList();
        return;
    }

    // Перенос цены
    items[category][newName] = items[category][oldName];
    delete items[category][oldName];

    // Миграция истории (чтобы не слетели данные за прошлые дни)
    Object.keys(data).forEach(dateKey => {
        if (data[dateKey][category] && data[dateKey][category][oldName] !== undefined) {
            data[dateKey][category][newName] = data[dateKey][category][oldName];
            delete data[dateKey][category][oldName];
        }
    });

    localStorage.setItem('bakeryItems', JSON.stringify(items));
    localStorage.setItem('salaryData', JSON.stringify(data));
    renderSettingsList();
}

function updatePrice(category, item, newPrice) {
    items[category][item] = parseFloat(newPrice) || 0;
    localStorage.setItem('bakeryItems', JSON.stringify(items));
}

function addNewItem(category) {
    const name = prompt("Введите название новой позиции:");
    if (!name || name.trim() === "") return;
    
    if (items[category][name.trim()] !== undefined) {
        alert("Такая позиция уже существует.");
        return;
    }

    const price = prompt("Введите цену (грн/ед.):", "0");
    if (price === null) return;
    
    const parsedPrice = parseFloat(price.replace(',', '.'));
    if (isNaN(parsedPrice)) {
        alert("Некорректная цена.");
        return;
    }

    items[category][name.trim()] = parsedPrice;
    localStorage.setItem('bakeryItems', JSON.stringify(items));
    renderSettingsList();
}

function deleteItem(category, item) {
    if (confirm(`Точно удалить позицию "${item}"?`)) {
        delete items[category][item];
        localStorage.setItem('bakeryItems', JSON.stringify(items));
        renderSettingsList();
    }
}

function resetToDefaults() {
    if(confirm("Вы уверены? Это сбросит все цены и позиции к изначальным!")) {
        items = JSON.parse(JSON.stringify(defaultItems));
        localStorage.setItem('bakeryItems', JSON.stringify(items));
        renderSettingsList();
    }
}

// Запуск
init();
