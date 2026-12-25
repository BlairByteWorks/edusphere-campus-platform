/* ===========================
   PUBLIC UNIVERSITY NAVIGATION COMPONENT
   Savannah Valley University — Public Website Header
   Shows ONLY public navigation links + Apply Now & Student Portal buttons.
   (Internal student services live inside the dedicated #portal workspace.)
   =========================== */

import authService from '../services/auth-service.js';
import campusConfigService from '../config/campus-config.js';
import { getDefaultRouteForRole } from '../config/roles.js';
import { escapeHtml, showToast, themeManager } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';

const DEMO_BANNER_DISMISSED_KEY = 'edusphere_demo_banner_dismissed';

export function renderBrandMark(variant = 'badge') {
    if (variant === 'seal' || variant === 'footer' || variant === 'auth') {
        return `<img src="assets/images/svu-seal.svg" alt="" class="logo-icon-svg logo-seal-svg" aria-hidden="true">`;
    }
    return `<img src="assets/images/svu-badge.svg" alt="" class="logo-icon-svg" aria-hidden="true">`;
}

export function renderNavigation() {
    const user = authService.getCurrentUser();
    const role = authService.getRole();
    const campus = campusConfigService.get();
    const currentHash = (window.location.hash.slice(1) || 'home').split('?')[0];
    const isHome = currentHash === 'home' || currentHash === '';
    const theme = themeManager.getTheme();
    const showDemoBanner = authService.isDemoMode() && sessionStorage.getItem(DEMO_BANNER_DISMISSED_KEY) !== '1';
    const portalRoute = user ? getDefaultRouteForRole(role) : 'portal';
    const portalLabel = role === 'admin' || ['registrar', 'finance', 'ict', 'staff'].includes(role)
        ? 'Office Console'
        : (role === 'faculty' ? 'Faculty Portal' : 'My Portal');
    const themeIcon = theme === 'dark' ? icon('sun', 19) : icon('moon', 19);

    const authActionsDesktop = user
        ? `
            <a href="#${portalRoute}" class="nav-login" title="Open your dedicated portal workspace">
                ${icon('layoutDashboard', 16)} <span>${escapeHtml(portalLabel)}</span>
            </a>
            <button class="nav-logout" id="navLogout" type="button" title="Sign Out">
                ${icon('logOut', 16)} <span>Logout</span>
            </button>
        `
        : `
            <a href="#apply" class="nav-link ${currentHash === 'apply' ? 'active' : ''}" style="font-weight:700;padding:0.48rem 0.9rem;">
                Apply Now
            </a>
            <a href="#portal" class="nav-login">
                ${icon('graduationCap', 16)} <span>Student Portal</span>
            </a>
        `;

    return `
        <div class="edusphere-header-wrapper">
            ${showDemoBanner ? `
                <div class="demo-banner" role="note" aria-label="Demo mode notice">
                    <span>
                        <strong>Demo Mode:</strong> Running with local sample data. Add your Firebase config in
                        <code>js/config/firebase-config.js</code> to connect your own live database.
                    </span>
                    <button type="button" class="demo-banner-close" id="dismissDemoBanner" aria-label="Dismiss demo banner">${icon('x', 15)}</button>
                </div>
            ` : ''}

            <header class="header ${isHome ? 'header-over-hero' : ''}" role="banner">
                <div class="header-container">
                    <!-- Zone 1: Brand Crest & University Name -->
                    <a href="#home" class="logo" aria-label="${escapeHtml(campus.campusName || 'Savannah Valley University')} — Home">
                        ${renderBrandMark('badge')}
                        <span class="logo-wordmark">
                            <span class="logo-text">${escapeHtml(campus.campusName || 'Savannah Valley University')}</span>
                            <span class="logo-university">Nairobi, Kenya</span>
                        </span>
                    </a>

                    <!-- Mobile Controls -->
                    <div class="header-mobile-actions">
                        <button class="theme-toggle-btn" type="button" data-theme-toggle aria-label="Toggle dark mode" title="Switch theme">
                            ${themeIcon}
                        </button>
                        <button class="menu-toggle" aria-label="Toggle navigation menu" aria-expanded="false" aria-controls="main-nav" id="menuToggle" type="button">
                            ${icon('menu', 20)}
                        </button>
                    </div>

                    <!-- Zone 2: Clean Public Navigation Pill (Strictly Public — Zero Sign-In-Only Links) -->
                    <nav class="nav" id="main-nav" aria-label="Main navigation">
                        <ul class="nav-list" role="list">
                            <li>
                                <a href="#home" class="nav-link ${isHome ? 'active' : ''}">Home</a>
                            </li>
                            <li>
                                <a href="#programs" class="nav-link ${currentHash === 'programs' ? 'active' : ''}">Schools &amp; Majors</a>
                            </li>
                            <li>
                                <a href="#courses" class="nav-link ${currentHash === 'courses' ? 'active' : ''}">All Courses</a>
                            </li>
                            <li>
                                <a href="#home" class="nav-link" data-scroll-section="campus-life">Campus Life</a>
                            </li>
                            <li>
                                <a href="#home" class="nav-link" data-scroll-section="athletics">Athletics</a>
                            </li>
                            <li>
                                <a href="#apply" class="nav-link ${currentHash === 'apply' ? 'active' : ''}">Admissions</a>
                            </li>
                        </ul>

                        <!-- Mobile Actions -->
                        <div class="nav-mobile-auth">
                            ${user
                                ? `
                                    <a href="#${portalRoute}" class="nav-login">
                                        ${icon('layoutDashboard', 16)} <span>${escapeHtml(portalLabel)}</span>
                                    </a>
                                    <button class="nav-logout" id="navLogoutMobile" type="button">
                                        ${icon('logOut', 16)} <span>Logout</span>
                                    </button>
                                `
                                : `
                                    <a href="#apply" class="nav-login" style="background:rgba(255,255,255,0.14);color:inherit;">
                                        <span>Apply for Admission</span>
                                    </a>
                                    <a href="#portal" class="nav-login">
                                        ${icon('graduationCap', 16)} <span>Student Portal</span>
                                    </a>
                                `}
                        </div>
                    </nav>

                    <!-- Zone 3: Desktop Right Actions -->
                    <div class="header-desktop-actions">
                        <button class="theme-toggle-btn" type="button" data-theme-toggle aria-label="Toggle dark mode" title="Switch light/dark theme">
                            ${themeIcon}
                        </button>
                        ${authActionsDesktop}
                    </div>
                </div>
            </header>
        </div>
    `;
}

export function initNavigation() {
    const headerEl = document.querySelector('.header');
    const menuToggle = document.getElementById('menuToggle');
    const nav = document.getElementById('main-nav');

    const updateScrollState = () => {
        if (!headerEl) return;
        headerEl.classList.toggle('is-scrolled', window.scrollY > 40);
    };
    if (window.__esHeaderScroll) {
        window.removeEventListener('scroll', window.__esHeaderScroll);
    }
    window.__esHeaderScroll = updateScrollState;
    window.addEventListener('scroll', updateScrollState, { passive: true });
    updateScrollState();

    const dismissBtn = document.getElementById('dismissDemoBanner');
    if (dismissBtn) {
        dismissBtn.addEventListener('click', () => {
            sessionStorage.setItem(DEMO_BANNER_DISMISSED_KEY, '1');
            dismissBtn.closest('.demo-banner')?.remove();
        });
    }

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const nextTheme = themeManager.toggle();
            const nextSvg = nextTheme === 'dark' ? icon('sun', 19) : icon('moon', 19);
            document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
                b.innerHTML = nextSvg;
            });
            showToast(`Switched to ${nextTheme} mode`, 'info', 1800);
        });
    });

    if (menuToggle && nav) {
        menuToggle.addEventListener('click', () => {
            const isOpen = nav.classList.contains('is-open');
            nav.classList.toggle('is-open');
            menuToggle.setAttribute('aria-expanded', String(!isOpen));
            menuToggle.innerHTML = isOpen ? icon('menu', 20) : icon('x', 20);
        });
    }

    const handleLogout = async () => {
        if (confirm('Are you sure you want to log out?')) {
            await authService.logout();
            window.location.hash = '#home';
            showToast('Logged out successfully', 'info');
        }
    };

    document.getElementById('navLogout')?.addEventListener('click', handleLogout);
    document.getElementById('navLogoutMobile')?.addEventListener('click', handleLogout);

    document.querySelectorAll('[data-scroll-section]').forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.dataset.scrollSection;
            if (!targetId) return;
            const currentHash = (window.location.hash.slice(1) || 'home').split('?')[0];
            const doScroll = () => {
                const el = document.getElementById(targetId);
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            };
            if (currentHash === 'home' || currentHash === '') {
                doScroll();
            } else {
                window.location.hash = '#home';
                setTimeout(doScroll, 220);
            }
            if (window.innerWidth < 1024 && nav) {
                nav.classList.remove('is-open');
                if (menuToggle) {
                    menuToggle.setAttribute('aria-expanded', 'false');
                    menuToggle.innerHTML = icon('menu', 20);
                }
            }
        });
    });

    document.querySelectorAll('.nav-link, .nav-login').forEach((link) => {
        link.addEventListener('click', () => {
            if (window.innerWidth < 1024 && nav) {
                nav.classList.remove('is-open');
                if (menuToggle) {
                    menuToggle.setAttribute('aria-expanded', 'false');
                    menuToggle.innerHTML = icon('menu', 20);
                }
            }
        });
    });
}
