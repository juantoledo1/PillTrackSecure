let pills = [];
let patients = [];
let currentPatient = "General";
let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let authToken = localStorage.getItem('pilltrack_token');

const PILL_COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#3b82f6', '#22c55e', '#f97316'];

// Selectors
const authContainer = document.getElementById('auth-container');
const mainApp = document.getElementById('main-app');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const showRegister = document.getElementById('show-register');
const showLogin = document.getElementById('show-login');
const notificationContainer = document.getElementById('notification-container');

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    if (authToken) {
        showApp();
    } else {
        showAuth();
    }
    setupAuthListeners();
});

function showAuth() {
    authContainer.style.display = 'flex';
    mainApp.style.display = 'none';
}

function showApp() {
    authContainer.style.display = 'none';
    mainApp.style.display = 'flex';
    init();
}

async function init() {
    await fetchPatients();
    if (!patients.includes(currentPatient)) {
        currentPatient = patients[0] || "General";
    }
    await fetchPills();
    setupEventListeners();
}

/**
 * Muestra una notificación profesional (Toast)
 * @param {string} message 
 * @param {'success' | 'error' | 'info'} type 
 */
function showNotification(message, type = 'info') {
    const notify = document.createElement('div');
    notify.className = `notification ${type}`;

    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️'
    };

    notify.innerHTML = `
        <span class="notification-icon">${icons[type]}</span>
        <span class="notification-message">${message}</span>
    `;

    notificationContainer.appendChild(notify);

    // Trigger animation
    setTimeout(() => notify.classList.add('show'), 10);

    // Auto-remove
    setTimeout(() => {
        notify.classList.remove('show');
        setTimeout(() => notify.remove(), 500);
    }, 4000);
}

function setupAuthListeners() {
    // Password Toggle Logic
    document.querySelectorAll('.toggle-password').forEach(button => {
        button.onclick = () => {
            const input = button.parentElement.querySelector('input');
            const isPassword = input.getAttribute('type') === 'password';
            input.setAttribute('type', isPassword ? 'text' : 'password');
            button.textContent = isPassword ? '🙈' : '👁️';
        };
    });

    showRegister.onclick = (e) => {
        e.preventDefault();
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('register-section').style.display = 'block';
    };
    showLogin.onclick = (e) => {
        e.preventDefault();
        document.getElementById('login-section').style.display = 'block';
        document.getElementById('register-section').style.display = 'none';
    };

    loginForm.onsubmit = async (e) => {
        e.preventDefault();
        const data = {
            username: document.getElementById('l-username').value,
            password: document.getElementById('l-password').value
        };
        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            if (res.ok) {
                const result = await res.json();
                authToken = result.token;
                localStorage.setItem('pilltrack_token', authToken);
                showNotification('¡Bienvenido de nuevo!', 'success');
                showApp();
            } else {
                showNotification('Usuario o contraseña incorrectos', 'error');
            }
        } catch (err) {
            showNotification('Error de conexión con el servidor', 'error');
        }
    };

    registerForm.onsubmit = async (e) => {
        e.preventDefault();
        const data = {
            username: document.getElementById('r-username').value,
            password: document.getElementById('r-password').value
        };
        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                body: JSON.stringify(data)
            });
            if (res.ok) {
                showNotification('¡Registro exitoso! Ya puedes entrar.', 'success');
                showLogin.click();
            } else {
                const err = await res.json();
                showNotification(err.error || 'Error al registrar.', 'error');
            }
        } catch (err) {
            showNotification('Error de conexión', 'error');
        }
    };
}

async function secureFetch(url, options = {}) {
    options.headers = options.headers || {};
    options.headers['Authorization'] = `Bearer ${authToken}`;
    const res = await fetch(url, options);
    if (res.status === 401) {
        localStorage.removeItem('pilltrack_token');
        location.reload();
    }
    return res;
}

async function fetchPatients() {
    try {
        const response = await secureFetch('/api/patients');
        patients = await response.json();
        renderPatientList();
    } catch (err) {
        console.error("Error fetching patients:", err);
    }
}

async function fetchPills() {
    try {
        const response = await secureFetch(`/api/pills?patient=${encodeURIComponent(currentPatient)}`);
        pills = await response.json();
        pills.forEach((p, i) => p.color = PILL_COLORS[i % PILL_COLORS.length]);

        renderStockList();
        renderCalendar();
        document.getElementById('current-patient-display').textContent = `Paciente: ${currentPatient}`;
    } catch (err) {
        console.error("Error fetching pills:", err);
    }
}

function renderPatientList() {
    const list = document.getElementById('patient-list');
    list.innerHTML = '';
    patients.forEach(p => {
        const li = document.createElement('li');
        li.className = 'patient-item';
        if (p === currentPatient) li.classList.add('active');

        const nameSpan = document.createElement('span');
        nameSpan.className = 'patient-name';
        nameSpan.textContent = p;
        nameSpan.onclick = () => switchPatient(p);

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete-patient';
        deleteBtn.innerHTML = '×';
        deleteBtn.title = 'Eliminar paciente';
        deleteBtn.onclick = (e) => {
            e.stopPropagation();
            deletePatient(p);
        };

        li.appendChild(nameSpan);
        if (p !== "General") li.appendChild(deleteBtn);
        list.appendChild(li);
    });
}

function switchPatient(name) {
    currentPatient = name;
    renderPatientList();
    fetchPills();
    const sidebar = document.querySelector('.sidebar');
    if (window.innerWidth <= 1024) sidebar.classList.remove('open');
}

function renderStockList() {
    const list = document.getElementById('stock-list');
    list.innerHTML = '';
    pills.forEach(pill => {
        const div = document.createElement('div');
        div.className = 'pill-card';
        div.style.borderLeftColor = pill.color;
        const endDate = pill.end_date ? new Date(pill.end_date) : null;
        const formattedDate = endDate ? endDate.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) : 'N/A';
        const isLow = pill.current_stock / pill.dosage_per_day < 7;
        div.innerHTML = `
            <h3>${pill.name}</h3>
            <div class="pill-info"><strong>Dosis:</strong> ${pill.dosage_per_day} ${pill.unit}/día</div>
            <div class="pill-info"><strong>Stock:</strong> <span class="pill-stock ${isLow ? 'danger' : ''}">${pill.current_stock}</span> ${pill.unit}</div>
            <div class="pill-info"><strong>Termina:</strong> ${formattedDate}</div>
            <div class="pill-actions">
                <button class="btn-sm btn-topup" onclick="openTopup(${pill.id})">Recargar</button>
                <button class="btn-sm btn-delete" onclick="deletePill(${pill.id})">Borrar</button>
            </div>
        `;
        list.appendChild(div);
    });
}

function renderCalendar() {
    const grid = document.getElementById('calendar-grid');
    const monthYear = document.getElementById('calendar-month');
    const headers = Array.from(grid.querySelectorAll('.calendar-day-header'));
    grid.innerHTML = '';
    headers.forEach(h => grid.appendChild(h));

    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    let startOffset = firstDay === 0 ? 6 : firstDay - 1;

    for (let i = 0; i < startOffset; i++) {
        const div = document.createElement('div');
        div.className = 'calendar-day empty';
        grid.appendChild(div);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let d = 1; d <= daysInMonth; d++) {
        const div = document.createElement('div');
        div.className = 'calendar-day';
        const date = new Date(currentYear, currentMonth, d);
        if (date.toDateString() === today.toDateString()) div.classList.add('today');

        div.innerHTML = `<span class="day-number">${d}</span><div class="event-container"></div>`;
        const container = div.querySelector('.event-container');

        pills.forEach(pill => {
            const end = new Date(pill.end_date);
            end.setHours(23, 59, 59, 999);
            if (end.getFullYear() === currentYear && end.getMonth() === currentMonth && end.getDate() === d) {
                const ev = document.createElement('div');
                ev.className = 'event-pill depletion';
                ev.textContent = `🛑 ${pill.name}`;
                container.appendChild(ev);
            } else if (date >= today && date <= end) {
                const ev = document.createElement('div');
                ev.className = 'event-pill';
                ev.style.backgroundColor = pill.color;
                ev.textContent = pill.name;
                container.appendChild(ev);
            }
        });
        grid.appendChild(div);
    }
    const monthNames = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    monthYear.textContent = `${monthNames[currentMonth]} ${currentYear}`;
}

function setupEventListeners() {
    document.getElementById('add-pill-btn').onclick = () => {
        document.getElementById('p-patient').value = currentPatient;
        document.getElementById('pill-modal').style.display = 'block';
    };

    document.getElementById('new-patient-btn').onclick = () => {
        document.getElementById('patient-modal').style.display = 'block';
    };

    document.getElementById('logout-btn').onclick = () => {
        localStorage.removeItem('pilltrack_token');
        showNotification('Sesión cerrada correctamente', 'info');
        location.reload();
    };

    document.querySelectorAll('.close-btn').forEach(b => {
        b.onclick = () => {
            document.getElementById('pill-modal').style.display = 'none';
            document.getElementById('topup-modal').style.display = 'none';
            document.getElementById('patient-modal').style.display = 'none';
        }
    });

    document.getElementById('pill-form').onsubmit = async (e) => {
        e.preventDefault();
        const data = {
            patient_name: document.getElementById('p-patient').value,
            name: document.getElementById('p-name').value,
            dosage_per_day: parseFloat(document.getElementById('p-dosage').value),
            current_stock: parseFloat(document.getElementById('p-stock').value),
            unit: document.getElementById('p-unit').value
        };
        const res = await secureFetch('/api/pills', {
            method: 'POST',
            body: JSON.stringify(data)
        });
        if (res.ok) {
            showNotification('Medicación guardada con éxito', 'success');
            document.getElementById('pill-modal').style.display = 'none';
            fetchPills();
        } else {
            showNotification('Error al guardar medicación', 'error');
        }
    };

    document.getElementById('topup-form').onsubmit = async (e) => {
        e.preventDefault();
        const id = document.getElementById('topup-pill-id').value;
        const amount = parseFloat(document.getElementById('topup-amount').value);
        const res = await secureFetch(`/api/pills/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ current_stock: amount })
        });
        if (res.ok) {
            showNotification('Stock recargado con éxito', 'success');
            document.getElementById('topup-modal').style.display = 'none';
            fetchPills();
        } else {
            showNotification('Error al recargar stock', 'error');
        }
    };

    document.getElementById('patient-form').onsubmit = async (e) => {
        e.preventDefault();
        const name = document.getElementById('new-patient-name').value;
        switchPatient(name);
        showNotification(`Paciente "${name}" seleccionado`, 'info');
        document.getElementById('patient-modal').style.display = 'none';
        document.getElementById('new-patient-name').value = '';
    };

    document.getElementById('prev-month').onclick = () => {
        currentMonth--;
        if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        renderCalendar();
    };

    document.getElementById('next-month').onclick = () => {
        currentMonth++;
        if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        renderCalendar();
    };

    const sidebar = document.querySelector('.sidebar');
    const menuToggle = document.getElementById('menu-toggle');
    if (menuToggle) {
        menuToggle.onclick = () => sidebar.classList.toggle('open');
    }
}

function openTopup(id) {
    document.getElementById('topup-pill-id').value = id;
    document.getElementById('topup-modal').style.display = 'block';
}

async function deletePill(id) {
    if (confirm('¿Borrar este medicamento?')) {
        const res = await secureFetch(`/api/pills/${id}`, { method: 'DELETE' });
        if (res.ok) {
            showNotification('Medicamento eliminado', 'info');
            fetchPills();
        }
    }
}

async function deletePatient(name) {
    if (confirm(`¿Eliminar al paciente "${name}" y todos sus datos?`)) {
        const res = await secureFetch(`/api/patients/${encodeURIComponent(name)}`, { method: 'DELETE' });
        if (res.ok) {
            showNotification(`Paciente "${name}" eliminado`, 'info');
            await fetchPatients();
            currentPatient = patients[0] || "General";
            fetchPills();
        }
    }
}
