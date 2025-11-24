// Global Variables
let events = [];
let selectedDate = new Date();
let currentMonth = new Date();
let editingEventId = null;
let notificationSound; // <-- Đã thêm

// Category Configuration
const categoryConfig = {
    work: { label: 'Công việc', color: '#3b82f6' },
    personal: { label: 'Cá nhân', color: '#10b981' },
    meeting: { label: 'Họp', color: '#f59e0b' },
    other: { label: 'Khác', color: '#8b5cf6' }
};

// Utility function to check if two dates are the same day (ignoring time)
function isSameDay(date1, date2) {
    if (!(date1 instanceof Date && date2 instanceof Date)) return false;
    return date1.getFullYear() === date2.getFullYear() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getDate() === date2.getDate();
}

// Utility function to format a date as DD/MM/YYYY
function formatDate(date) {
    if (!(date instanceof Date)) return '';
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
}

// THÊM: Hàm hiển thị Toast Notification
function showAppToast(message, type = 'success') {
    const toastElement = document.getElementById('appToast');
    const toastBody = document.getElementById('toast-message');
    const toastTitle = toastElement.querySelector('.toast-title');
    const icon = document.getElementById('toast-icon');

    // Cập nhật nội dung thông báo
    toastBody.textContent = message;

    // Cập nhật tiêu đề và icon dựa trên loại thông báo
    let titleText = 'Thông báo';
    let iconClass = 'bi-info-circle-fill text-primary';

    // Reset icon classes (chỉ giữ lại 'bi me-2')
    icon.className = 'bi me-2';

    if (type === 'success') {
        titleText = 'Thành công';
        iconClass = 'bi-check-circle-fill text-success';
    } else if (type === 'error') {
        titleText = 'Lỗi';
        iconClass = 'bi-x-circle-fill text-danger';
    } else if (type === 'warning') {
        titleText = 'Cảnh báo';
        iconClass = 'bi-exclamation-triangle-fill text-warning';
    }

    toastTitle.textContent = titleText;
    // Thêm các class cần thiết cho icon
    icon.classList.add(...iconClass.split(' '));

    // THÊM LOGIC PHÁT ÂM THANH
    if (notificationSound) {
        notificationSound.currentTime = 0;
        notificationSound.play().catch(e => console.warn("Lỗi phát âm thanh (có thể do trình duyệt chặn Autoplay):", e));
    }
    // KẾT THÚC LOGIC PHÁT ÂM THANH

    const toast = new bootstrap.Toast(toastElement, {
        delay: 5000 // Tùy chọn: Đặt thời gian hiển thị là 5 giây
    });
    toast.show();
}


// Initialize App
document.addEventListener('DOMContentLoaded', function () {
    loadEvents();
    initNavigation();
    initEventForm();
    renderDashboard();
    renderCalendar();

    // Khởi tạo Audio Element
    notificationSound = document.getElementById('notificationSound'); // <-- Đã thêm

    // Event listeners
    document.getElementById('search-input')?.addEventListener('input', filterEvents);
    document.getElementById('filter-category')?.addEventListener('change', filterEvents);
    document.getElementById('sort-by')?.addEventListener('change', filterEvents);
});

// Load Events from LocalStorage
function loadEvents() {
    const stored = localStorage.getItem('events');
    if (stored) {
        events = JSON.parse(stored).map(e => ({
            ...e,
            date: new Date(e.date)
        }));
    }
}

// Save Events to LocalStorage
function saveEventsToStorage() {
    localStorage.setItem('events', JSON.stringify(events));
}

// Navigation
function initNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const section = this.dataset.section;
            showSection(section);

            // Update active state
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
        });
    });

    // Bổ sung event listeners cho các nút chuyển tháng
    document.getElementById('prevMonth')?.addEventListener('click', () => changeMonth(-1));
    document.getElementById('nextMonth')?.addEventListener('click', () => changeMonth(1));
}

function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.add('d-none');
    });

    // Show selected section
    const section = document.getElementById(`${sectionName}-section`);
    if (section) {
        section.classList.remove('d-none');

        // Render content based on section
        switch (sectionName) {
            case 'dashboard':
                renderDashboard();
                break;
            case 'calendar':
                renderCalendar();
                break;
            case 'events':
                renderEventsList();
                break;
            case 'categories':
                renderCategories();
                break;
            case 'reports':
                renderReports();
                break;
            case 'settings':
                renderSettings();
                break;
        }
    }
}

// Dashboard
function renderDashboard() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayEvents = events.filter(e => isSameDay(e.date, today));
    const upcomingEvents = events
        .filter(e => e.date >= today)
        .sort((a, b) => a.date - b.date)
        .slice(0, 5);

    // Update statistics
    document.getElementById('total-events').textContent = events.length;
    document.getElementById('today-events').textContent = todayEvents.length;
    document.getElementById('upcoming-events').textContent = events.filter(e => e.date > today).length;

    // Render upcoming events
    const upcomingList = document.getElementById('upcoming-events-list');
    if (upcomingList) {
        if (upcomingEvents.length === 0) {
            upcomingList.innerHTML = '<p class="text-muted">Không có sự kiện sắp tới</p>';
        } else {
            upcomingList.innerHTML = upcomingEvents.map(event => `
                <div class="event-list-item">
                    <div class="d-flex justify-content-between align-items-start">
                        <div>
                            <h6 class="mb-1">${event.title}</h6>
                            <small class="text-muted">
                                <i class="bi bi-calendar"></i> ${formatDate(event.date)}
                                <i class="bi bi-clock ms-2"></i> ${event.startTime}
                            </small>
                        </div>
                        <span class="badge" style="background-color: ${categoryConfig[event.category].color};">${categoryConfig[event.category].label}</span>
                    </div>
                </div>
            `).join('');
        }
    }

    // Render category distribution
    renderCategoryDistribution();

    // Render today's events
    const todayEventsSection = document.getElementById('today-events-section');
    if (todayEventsSection) {
        if (todayEvents.length > 0) {
            todayEventsSection.innerHTML = `
                <div class="col-12">
                    <div class="card">
                        <div class="card-header">
                            <h5>Sự kiện hôm nay</h5>
                        </div>
                        <div class="card-body">
                            ${todayEvents.sort((a, b) => a.startTime.localeCompare(b.startTime)).map(event => `
                                <div class="event-card card mb-2" style="border-left: 5px solid ${categoryConfig[event.category].color};">
                                    <div class="card-body py-2">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <div>
                                                <h6 class="mb-0">${event.title}</h6>
                                                <small class="text-muted">${event.startTime} - ${event.endTime}</small>
                                            </div>
                                            <span class="badge" style="background-color: ${categoryConfig[event.category].color};">${categoryConfig[event.category].label}</span>
                                        </div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `;
        } else {
            todayEventsSection.innerHTML = '<p class="text-muted text-center mt-3">Không có sự kiện nào cho hôm nay.</p>';
        }
    }
}

function renderCategoryDistribution() {
    const categoryCount = {};
    events.forEach(event => {
        categoryCount[event.category] = (categoryCount[event.category] || 0) + 1;
    });

    const container = document.getElementById('category-distribution');
    if (!container) return;

    if (Object.keys(categoryCount).length === 0) {
        container.innerHTML = '<p class="text-muted">Chưa có sự kiện</p>';
        return;
    }

    container.innerHTML = Object.entries(categoryCount).map(([category, count]) => `
        <div class="d-flex justify-content-between align-items-center mb-2">
            <div class="d-flex align-items-center">
                <div style="width: 12px; height: 12px; background-color: ${categoryConfig[category].color}; border-radius: 3px; margin-right: 8px;"></div>
                <span>${categoryConfig[category].label}</span>
            </div>
            <span class="badge bg-secondary">${count}</span>
        </div>
    `).join('');
}

// Calendar
function renderCalendar() {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    // Update header
    document.getElementById('calendar-month-year').textContent =
        new Intl.DateTimeFormat('vi-VN', { year: 'numeric', month: 'long' }).format(currentMonth);

    // Calculate calendar grid
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const prevLastDay = new Date(year, month, 0);
    const firstDayOfWeek = firstDay.getDay(); // Sunday - Saturday : 0 - 6
    const lastDayDate = lastDay.getDate();
    const prevLastDayDate = prevLastDay.getDate();

    let calendarHTML = '<table class="calendar-table table-bordered">';
    calendarHTML += '<thead><tr>';
    ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].forEach(day => {
        calendarHTML += `<th>${day}</th>`;
    });
    calendarHTML += '</tr></thead><tbody><tr>';

    // Previous month days
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
        const day = prevLastDayDate - i;
        calendarHTML += `<td class="other-month">${day}</td>`;
    }

    // Current month days
    for (let day = 1; day <= lastDayDate; day++) {
        if ((firstDayOfWeek + day - 1) % 7 === 0 && day !== 1) {
            calendarHTML += '</tr><tr>';
        }

        const date = new Date(year, month, day);
        const hasEvent = events.some(e => isSameDay(e.date, date));
        const isToday = isSameDay(date, new Date());
        const isSelected = isSameDay(date, selectedDate);

        let classes = [];
        if (hasEvent) classes.push('has-event');
        if (isToday) classes.push('today');
        if (isSelected) classes.push('selected');

        calendarHTML += `<td class="${classes.join(' ')}" data-date="${date.toISOString()}" onclick="selectDate(new Date(${year}, ${month}, ${day}))">
                            ${day}
                            ${hasEvent ? '<div class="event-indicator"></div>' : ''}
                          </td>`;
    }

    // Next month days
    const totalCells = firstDayOfWeek + lastDayDate;
    const remainingCells = (totalCells <= 35 ? 35 : 42) - totalCells; // Max 5 or 6 rows

    for (let day = 1; day <= remainingCells; day++) {
        calendarHTML += `<td class="other-month">${day}</td>`;
    }

    calendarHTML += '</tr></tbody></table>';

    // Update the container
    document.getElementById('calendar-grid').innerHTML = calendarHTML;

    // Update selected date events
    renderEventsForSelectedDate();
}

function changeMonth(delta) {
    currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + delta, 1);
    renderCalendar();
}

function selectDate(date) {
    selectedDate = date;
    renderCalendar();
}

function renderEventsForSelectedDate() {
    const dateEvents = events.filter(e => isSameDay(e.date, selectedDate));

    document.getElementById('selected-date-title').textContent = formatDate(selectedDate);

    const container = document.getElementById('selected-date-events');
    if (!container) return; // Prevent error if element doesn't exist

    if (dateEvents.length === 0) {
        container.innerHTML = '<p class="text-muted">Không có sự kiện nào trong ngày này</p>';
    } else {
        container.innerHTML = dateEvents.sort((a, b) => a.startTime.localeCompare(b.startTime)).map(event => `
            <div class="event-card card mb-3" style="border-left: 5px solid ${categoryConfig[event.category].color};">
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start">
                        <div class="flex-grow-1">
                            <h5 class="card-title">${event.title}</h5>
                            <p class="card-text text-muted mb-2">${event.description || ''}</p>
                            <div class="d-flex gap-3">
                                <span class="badge" style="background-color: ${categoryConfig[event.category].color};">${categoryConfig[event.category].label}</span>
                                <small class="text-muted"><i class="bi bi-clock"></i> ${event.startTime} - ${event.endTime}</small>
                            </div>
                        </div>
                        <div class="d-flex gap-1">
                            <button class="btn btn-sm btn-outline-primary" onclick="editEvent('${event.id}')">
                                <i class="bi bi-pencil"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger" onclick="deleteEvent('${event.id}')">
                                <i class="bi bi-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');
    }
}

// Events List
function renderEventsList() {
    filterEvents();
}

function filterEvents() {
    const searchQuery = document.getElementById('search-input')?.value.toLowerCase() || '';
    const filterCategory = document.getElementById('filter-category')?.value || 'all';
    const sortBy = document.getElementById('sort-by')?.value || 'date';

    let filteredEvents = events.filter(event => {
        const matchesSearch = event.title.toLowerCase().includes(searchQuery) ||
            (event.description && event.description.toLowerCase().includes(searchQuery));
        const matchesCategory = filterCategory === 'all' || event.category === filterCategory;
        return matchesSearch && matchesCategory;
    });

    // Sort
    filteredEvents.sort((a, b) => {
        if (sortBy === 'date') {
            return a.date - b.date || a.startTime.localeCompare(b.startTime);
        }
        return a.title.localeCompare(b.title);
    });

    // Update count
    document.getElementById('events-count').textContent =
        `Hiển thị ${filteredEvents.length} / ${events.length} sự kiện`;

    // Render list
    const container = document.getElementById('events-list');
    if (!container) return;

    if (filteredEvents.length === 0) {
        container.innerHTML = `
            <div class="card p-4 text-center">
                <p class="mb-0 text-muted">Không tìm thấy sự kiện nào phù hợp.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filteredEvents.map(event => `
        <div class="event-card card mb-3" style="border-left: 5px solid ${categoryConfig[event.category].color};">
            <div class="card-body">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="flex-grow-1">
                        <h5 class="card-title">${event.title}</h5>
                        <p class="card-text text-muted mb-2">${event.description || ''}</p>
                        <div class="d-flex gap-3">
                            <span class="badge" style="background-color: ${categoryConfig[event.category].color};">${categoryConfig[event.category].label}</span>
                            <small class="text-muted"><i class="bi bi-calendar"></i> ${formatDate(event.date)}</small>
                            <small class="text-muted"><i class="bi bi-clock"></i> ${event.startTime} - ${event.endTime}</small>
                        </div>
                    </div>
                    <div class="d-flex gap-1">
                        <button class="btn btn-sm btn-outline-primary" onclick="editEvent('${event.id}')">
                            <i class="bi bi-pencil"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteEvent('${event.id}')">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
}

// Categories
function renderCategories() {
    const categoryCount = {};
    const categoryEvents = {};
    events.forEach(event => {
        categoryCount[event.category] = (categoryCount[event.category] || 0) + 1;
        if (!categoryEvents[event.category]) {
            categoryEvents[event.category] = [];
        }
        categoryEvents[event.category].push(event);
    });

    const total = events.length;

    // Overview
    const overview = document.getElementById('category-overview');
    if (!overview) return;

    if (total === 0) {
        overview.innerHTML = '<p class="text-muted">Chưa có sự kiện</p>';
    } else {
        overview.innerHTML = Object.entries(categoryConfig).map(([key, config]) => {
            const count = categoryCount[key] || 0;
            const percentage = total > 0 ? (count / total * 100).toFixed(0) : 0;
            return `
                <div class="mb-3">
                    <div class="d-flex justify-content-between mb-2">
                        <div class="d-flex align-items-center">
                            <div style="width: 16px; height: 16px; background-color: ${config.color}; border-radius: 4px; margin-right: 8px;"></div>
                            <span>${config.label}</span>
                        </div>
                        <div>
                            <span class="text-muted me-2">${count} sự kiện</span>
                            <span class="badge bg-secondary">${percentage}%</span>
                        </div>
                    </div>
                    <div class="progress">
                        <div class="progress-bar" role="progressbar" style="width: ${percentage}%; background-color: ${config.color}"></div>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Details
    const details = document.getElementById('category-details');
    if (!details) return;

    details.innerHTML = Object.entries(categoryConfig).map(([key, config]) => {
        const categoryEventsList = (categoryEvents[key] || []).sort((a, b) => a.date - b.date); // Sort by date
        return `
            <div class="col-md-6 mb-4">
                <div class="card event-card-${key}" style="border-left: 5px solid ${config.color};">
                    <div class="card-header d-flex justify-content-between align-items-center">
                        <h5 style="color: ${config.color};" class="mb-0">${config.label} (${categoryEventsList.length})</h5>
                    </div>
                    <div class="card-body">
                        ${categoryEventsList.length === 0 ? '<p class="text-muted">Không có sự kiện trong danh mục này.</p>' :
            categoryEventsList.slice(0, 3).map(event => `
                                <div class="event-list-item d-flex justify-content-between">
                                    <h6 class="mb-0">${event.title}</h6>
                                    <small class="text-muted">${formatDate(event.date)}</small>
                                </div>
                            `).join('')}
                        ${categoryEventsList.length > 3 ? `<p class="mt-2 text-center text-muted"><a href="#events" onclick="showSection('events'); document.getElementById('filter-category').value='${key}'; filterEvents();">Xem tất cả ${categoryEventsList.length} sự kiện</a></p>` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Reports
let monthlyChart = null;
let categoryChart = null;

function renderReports() {
    renderMonthlyChart();
    renderCategoryChart();
    renderReportsSummary();
}

function renderMonthlyChart() {
    const ctx = document.getElementById('monthly-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    // Get last 6 months data
    const monthsData = {};
    const today = new Date();
    for (let i = 5; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
        const label = new Intl.DateTimeFormat('vi-VN', { year: 'numeric', month: 'short' }).format(date);
        monthsData[key] = { label, count: 0 };
    }

    events.forEach(event => {
        // Use the correct year and month from the stored Date object
        const key = `${event.date.getFullYear()}-${event.date.getMonth() + 1}`;
        if (monthsData[key]) {
            monthsData[key].count++;
        }
    });

    const labels = Object.values(monthsData).map(m => m.label);
    const data = Object.values(monthsData).map(m => m.count);

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    monthlyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Số sự kiện',
                data: data,
                borderColor: '#0d6efd',
                backgroundColor: 'rgba(13, 110, 253, 0.1)',
                tension: 0.3,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

function renderCategoryChart() {
    const ctx = document.getElementById('category-chart');
    if (!ctx || typeof Chart === 'undefined') return;

    const categoryCount = {};
    events.forEach(event => {
        categoryCount[event.category] = (categoryCount[event.category] || 0) + 1;
    });

    const labels = Object.keys(categoryConfig).map(key => categoryConfig[key].label);
    const data = Object.keys(categoryConfig).map(key => categoryCount[key] || 0);
    const colors = Object.keys(categoryConfig).map(key => categoryConfig[key].color);

    if (categoryChart) {
        categoryChart.destroy();
    }

    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
        }
    });
}

function renderReportsSummary() {
    const totalEvents = events.length;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingEvents = events.filter(e => e.date > today).length;
    const completedEvents = events.filter(e => e.date < today).length;

    const summary = document.getElementById('reports-summary');
    if (!summary) return;

    summary.innerHTML = `
        <div class="row mb-4">
            <div class="col-md-4">
                <div class="report-item text-primary">
                    <h6 class="mb-1">Tổng sự kiện</h6>
                    <h3 class="font-weight-bold">${totalEvents}</h3>
                </div>
            </div>
            <div class="col-md-4">
                <div class="report-item text-success">
                    <h6 class="mb-1">Sự kiện sắp tới</h6>
                    <h3 class="font-weight-bold">${upcomingEvents}</h3>
                </div>
            </div>
            <div class="col-md-4">
                <div class="report-item text-warning">
                    <h6 class="mb-1">Sự kiện đã hoàn thành</h6>
                    <h3 class="font-weight-bold">${completedEvents}</h3>
                </div>
            </div>
        </div>
        <div class="mt-4">
            <h6>Top 10 sự kiện gần nhất</h6>
            <div class="list-group">
                ${events.sort((a, b) => b.date - a.date).slice(0, 10).map(event => `
                    <div class="list-group-item">
                        <div class="d-flex justify-content-between">
                            <div>
                                <h6 class="mb-1">${event.title}</h6>
                                <small class="text-muted">${formatDate(event.date)} - ${event.startTime}</small>
                            </div>
                            <span class="badge" style="background-color: ${categoryConfig[event.category].color};">${categoryConfig[event.category].label}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// Settings
function renderSettings() {
    document.getElementById('storage-events-count').textContent = events.length;
    const size = (JSON.stringify(events).length / 1024).toFixed(2);
    document.getElementById('storage-size').textContent = `${size} KB`;

    // Add event listener for import button
    document.getElementById('import-file-input')?.addEventListener('change', importDataFromFile);
}

function exportData() {
    const dataStr = JSON.stringify(events, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `events-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);

    showAppToast('Xuất dữ liệu thành công!', 'success');
}

function importDataFromFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
        try {
            const importedEvents = JSON.parse(e.target.result);
            if (Array.isArray(importedEvents) && importedEvents.every(e => e.id && e.title && e.date)) {
                // Merge or overwrite data (overwrite here)
                events = importedEvents.map(e => ({
                    ...e,
                    date: new Date(e.date) // Convert date string back to Date object
                }));
                saveEventsToStorage();
                showAppToast('Nhập dữ liệu thành công!', 'success');
                // Refresh current view
                const activeSection = document.querySelector('.nav-link.active').dataset.section;
                showSection(activeSection);
            } else {
                showAppToast('Tệp JSON không hợp lệ. Vui lòng kiểm tra định dạng.', 'error');
            }
        } catch (error) {
            console.error('Lỗi khi phân tích cú pháp JSON:', error);
            showAppToast('Lỗi khi đọc tệp JSON. Vui lòng kiểm tra định dạng.', 'error');
        }
    };
    reader.readAsText(file);
}

function clearAllData() {
    // Sử dụng window.confirm để xác nhận
    if (confirm('CẢNH BÁO: Bạn có chắc chắn muốn xóa TẤT CẢ sự kiện? Hành động này không thể hoàn tác.')) {
        events = [];
        saveEventsToStorage();
        showAppToast('Đã xóa tất cả dữ liệu sự kiện.', 'success');
        showSection('dashboard');
        renderCalendar();
    }
}


// Event Form (Modal)
function initEventForm() {
    const form = document.getElementById('eventForm');
    form?.addEventListener('submit', function (e) {
        e.preventDefault();
        // saveEvent is called from the modal footer button
    });
}

function openAddEventModal() {
    editingEventId = null;
    document.getElementById('eventModalLabel').textContent = 'Thêm sự kiện mới';
    document.getElementById('eventForm').reset();

    // Set default date to selected date
    const dateInput = document.getElementById('event-date');
    if (dateInput) {
        // Format the selectedDate to YYYY-MM-DD string
        const year = selectedDate.getFullYear();
        const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
        const day = String(selectedDate.getDate()).padStart(2, '0');
        dateInput.value = `${year}-${month}-${day}`;
    }

    new bootstrap.Modal(document.getElementById('eventModal')).show();
}

function editEvent(id) {
    const event = events.find(e => e.id === id);
    if (!event) return;

    editingEventId = id;
    document.getElementById('eventModalLabel').textContent = 'Chỉnh sửa sự kiện';

    document.getElementById('event-title').value = event.title;
    document.getElementById('event-description').value = event.description || '';
    // Format Date object to YYYY-MM-DD string
    document.getElementById('event-date').value = event.date.toISOString().split('T')[0];
    document.getElementById('event-location').value = event.location || '';
    document.getElementById('event-start-time').value = event.startTime;
    document.getElementById('event-end-time').value = event.endTime;
    document.getElementById('event-category').value = event.category;

    new bootstrap.Modal(document.getElementById('eventModal')).show();
}

// HÀM ĐÃ SỬA LỖI MÚI GIỜ (QUAN TRỌNG CHO BIỂU ĐỒ)
function saveEvent() {
    const title = document.getElementById('event-title').value.trim();
    const description = document.getElementById('event-description').value.trim();
    const dateStr = document.getElementById('event-date').value;

    // FIX CHART ISSUE: Tạo Date object từ yyyy-mm-dd đảm bảo là 00:00:00 giờ local, tránh lỗi lệch múi giờ.
    const parts = dateStr.split('-');
    // Month is 0-indexed (parts[1] - 1)
    const date = new Date(parts[0], parts[1] - 1, parts[2]);

    const location = document.getElementById('event-location').value.trim();
    const startTime = document.getElementById('event-start-time').value;
    const endTime = document.getElementById('event-end-time').value;
    const category = document.getElementById('event-category').value;

    if (!title || !dateStr || !startTime || !endTime || !category) {
        showAppToast('Vui lòng điền đầy đủ thông tin bắt buộc.', 'warning');
        return;
    }

    // Basic time validation
    if (startTime && endTime && startTime >= endTime) {
        showAppToast('Thời gian kết thúc phải sau thời gian bắt đầu.', 'warning');
        return;
    }

    const eventData = {
        id: editingEventId || Date.now().toString(),
        title,
        description,
        date,
        location,
        startTime,
        endTime,
        category,
        color: categoryConfig[category].color
    };

    if (editingEventId) {
        const index = events.findIndex(e => e.id === editingEventId);
        if (index !== -1) {
            events[index] = eventData;
        }
    } else {
        events.push(eventData);
    }

    saveEventsToStorage();

    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('eventModal'));
    modal.hide();

    // Refresh current view
    const activeSection = document.querySelector('.nav-link.active').dataset.section;
    showSection(activeSection);

    // Dùng TOAST
    const successMessage = editingEventId ? 'Sự kiện đã được cập nhật thành công!' : 'Sự kiện mới đã được tạo thành công!';
    showAppToast(successMessage, 'success');
}

function deleteEvent(id) {
    // Dùng window.confirm để xác nhận
    if (confirm('Bạn có chắc chắn muốn xóa sự kiện này?')) {
        events = events.filter(e => e.id !== id);
        saveEventsToStorage();

        // Refresh current view
        const activeSection = document.querySelector('.nav-link.active').dataset.section;
        showSection(activeSection);

        // Dùng TOAST
        showAppToast('Sự kiện đã được xóa thành công.', 'success');
    }
}