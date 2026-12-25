/* ===========================
   SHARED UI UTILITIES
   EduSphere - Smart Campus Platform
   =========================== */

const THEME_STORAGE_KEY = 'edusphere_theme';

/**
 * Safely escape HTML special characters to prevent XSS.
 */
export function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Validate standard email address format.
 */
export function validateEmail(email) {
    if (typeof email !== 'string') return false;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
}

/**
 * Show a non-blocking toast notification.
 */
export function showToast(message, type = 'info', duration = 3200) {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        container.setAttribute('aria-live', 'polite');
        container.setAttribute('aria-atomic', 'false');
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'status');
    toast.textContent = message;

    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            toast.remove();
            if (container && container.childElementCount === 0) {
                container.remove();
            }
        }, 300);
    }, duration);
}

/**
 * Format a 24-hour time string ("14:30") into 12-hour format ("2:30 PM").
 */
export function formatTime12h(timeStr) {
    if (!timeStr || !timeStr.includes(':')) return timeStr || '';
    const [hours, minutes] = timeStr.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`;
}

/**
 * Format a YYYY-MM-DD date string into a readable label.
 */
export function formatReadableDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

/**
 * Theme Manager - Light / Dark mode persisted in localStorage.
 */
export const themeManager = {
    init() {
        const stored = localStorage.getItem(THEME_STORAGE_KEY);
        if (stored === 'dark' || stored === 'light') {
            this.setTheme(stored);
            return stored;
        }
        const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const initial = prefersDark ? 'dark' : 'light';
        this.setTheme(initial);
        return initial;
    },

    getTheme() {
        return document.documentElement.dataset.theme || 'light';
    },

    setTheme(theme) {
        const normalized = theme === 'dark' ? 'dark' : 'light';
        document.documentElement.dataset.theme = normalized;
        localStorage.setItem(THEME_STORAGE_KEY, normalized);
        return normalized;
    },

    toggle() {
        const next = this.getTheme() === 'dark' ? 'light' : 'dark';
        return this.setTheme(next);
    }
};

export function getTimeOfDayGreeting(date = new Date()) {
    const hour = date.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
}
