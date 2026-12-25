/* ===========================
   STUDENT PORTAL WORKSPACE SHELL
   Unified sidebar workspace for admitted SVU students:
   #portal · #academics · #finance · #bookings · #clubs · #events · #profile
   Savannah Valley University — Powered by EduSphere
   =========================== */

import authService from '../services/auth-service.js';
import { escapeHtml, showToast, themeManager } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';

const PORTAL_META = {
    portal: { kicker: 'Student Portal · Overview', title: 'Student Dashboard' },
    academics: { kicker: 'Student Portal · Academics', title: 'Academics & Courses' },
    finance: { kicker: 'Student Portal · KES', title: 'Student Finance' },
    profile: { kicker: 'Student Portal · Identity', title: 'Digital Student ID' },
    bookings: { kicker: 'Student Portal · Campus Life', title: 'Room & Lab Bookings' },
    clubs: { kicker: 'Student Portal · Campus Life', title: 'Clubs & Societies' },
    events: { kicker: 'Student Portal · Campus Life', title: 'Campus Events' },
    helpdesk: { kicker: 'Student Portal · Support', title: 'Helpdesk & FAQ' },
    marketplace: { kicker: 'Student Portal · Services', title: 'Campus Marketplace' },
    community: { kicker: 'Student Portal · Services', title: 'Notices & Polls' }
};

function getInitials(name) {
    return String(name || 'ST')
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

export function renderStudentPortalShell(activeRoute, innerHtml) {
    const user = authService.getCurrentUser();
    const name = user?.displayName || user?.email?.split('@')[0] || 'Student';
    const email = user?.email || '';
    const theme = themeManager.getTheme();
    const meta = PORTAL_META[activeRoute] || PORTAL_META.portal;

    const isTranscriptRoute = activeRoute === 'academics' && (window.location.hash || '').includes('tab=transcript');
    const navLink = (route, iconName, label) => `
        <a href="#${route}" class="ws-nav-item ${activeRoute === route && !isTranscriptRoute ? 'active' : ''}" data-portal-nav="${route}">
            ${icon(iconName, 18)} <span>${label}</span>
        </a>
    `;

    return `
        <div class="ws-shell ws-shell-student" id="studentPortalShell">
            <div class="ws-backdrop" id="studentPortalBackdrop"></div>

            <aside class="ws-sidebar" aria-label="Student Portal navigation">
                <div class="ws-sidebar-brand">
                    <img src="assets/images/svu-seal.svg" alt="Savannah Valley University Seal" class="ws-sidebar-seal">
                    <div class="ws-brand-text">
                        <div class="ws-brand-name">Savannah Valley University</div>
                        <div class="ws-brand-sub">Student Portal</div>
                    </div>
                </div>

                <div class="ws-role-chip">
                    <span class="ws-role-dot" aria-hidden="true"></span>
                    Admitted Student
                </div>

                <nav class="ws-nav" aria-label="Student Portal sections">
                    <span class="ws-nav-section-label">Portal</span>
                    ${navLink('portal', 'layoutDashboard', 'Dashboard')}
                    ${navLink('profile', 'idCard', 'Digital Student ID')}

                    <span class="ws-nav-section-label">Academics &amp; Finance</span>
                    ${navLink('academics', 'graduationCap', 'Academics &amp; Courses')}
                    <a href="#academics?tab=transcript" class="ws-nav-item ${isTranscriptRoute ? 'active' : ''}">${icon('award', 18)} <span>Transcripts (4.0 GPA)</span></a>
                    ${navLink('finance', 'wallet', 'Student Finance (KES)')}
                    <a href="#programs" class="ws-nav-item">${icon('layers', 18)} <span>Programs &amp; Fees</span></a>
                    <a href="#courses" class="ws-nav-item">${icon('fileText', 18)} <span>All Courses Sheet</span></a>

                    <span class="ws-nav-section-label">Campus Life</span>
                    ${navLink('bookings', 'building', 'Room Bookings')}
                    ${navLink('clubs', 'users', 'Clubs &amp; Societies')}
                    ${navLink('events', 'calendar', 'Campus Events')}
                    ${navLink('helpdesk', 'messageCircle', 'Helpdesk &amp; FAQ')}
                </nav>

                <div class="ws-sidebar-footer">
                    <div class="ws-user-card">
                        <div class="ws-user-avatar">${escapeHtml(getInitials(name))}</div>
                        <div class="ws-user-meta">
                            <div class="ws-user-name">${escapeHtml(name)}</div>
                            <div class="ws-user-email">${escapeHtml(email)}</div>
                        </div>
                    </div>

                    <div class="ws-footer-actions">
                        <a href="#home" class="ws-footer-btn" title="Visit SVU public website">
                            ${icon('globe', 15)} <span>SVU Site</span>
                        </a>
                        <button type="button" class="ws-footer-btn" id="studentThemeBtn" title="Switch theme">
                            ${theme === 'dark' ? icon('sun', 15) : icon('moon', 15)} <span>${theme === 'dark' ? 'Light' : 'Dark'}</span>
                        </button>
                    </div>
                    <button type="button" class="ws-footer-btn ws-footer-btn-logout" id="studentLogoutBtn" style="width:100%;margin-top:0.45rem;">
                        ${icon('logOut', 15)} <span>Sign Out</span>
                    </button>

                    <div class="ws-sidebar-credit">Powered by <strong>EduSphere</strong></div>
                </div>
            </aside>

            <div class="ws-main">
                <header class="ws-topbar">
                    <div class="ws-topbar-left">
                        <button type="button" class="ws-mobile-toggle" id="studentMenuBtn" aria-label="Toggle menu">
                            ${icon('menu', 20)}
                        </button>
                        <div>
                            <span class="ws-topbar-kicker">${escapeHtml(meta.kicker)}</span>
                            <h1 class="ws-topbar-title">${escapeHtml(meta.title)}</h1>
                        </div>
                    </div>
                    <div class="ws-topbar-right">
                        <a href="#home" class="btn btn-secondary btn-sm">${icon('globe', 15)} Public Website</a>
                        <a href="#academics" class="btn btn-primary btn-sm">${icon('bookOpen', 15)} Register Courses</a>
                    </div>
                </header>

                <main class="ws-content ws-content-portal">
                    ${innerHtml}
                </main>
            </div>
        </div>
    `;
}

export function initStudentPortalShell() {
    const shell = document.getElementById('studentPortalShell');
    document.getElementById('studentMenuBtn')?.addEventListener('click', () => {
        shell?.classList.toggle('is-sidebar-open');
    });
    document.getElementById('studentPortalBackdrop')?.addEventListener('click', () => {
        shell?.classList.remove('is-sidebar-open');
    });
    document.querySelectorAll('#studentPortalShell .ws-nav-item').forEach((link) => {
        link.addEventListener('click', () => shell?.classList.remove('is-sidebar-open'));
    });
    document.getElementById('studentThemeBtn')?.addEventListener('click', () => {
        const next = themeManager.toggle();
        const btn = document.getElementById('studentThemeBtn');
        if (btn) {
            btn.innerHTML = `${next === 'dark' ? icon('sun', 15) : icon('moon', 15)} <span>${next === 'dark' ? 'Light' : 'Dark'}</span>`;
        }
    });
    document.getElementById('studentLogoutBtn')?.addEventListener('click', async () => {
        if (confirm('Sign out of the SVU Student Portal?')) {
            await authService.logout();
            window.location.hash = '#portal';
            showToast('Signed out of Student Portal', 'info');
        }
    });
}
