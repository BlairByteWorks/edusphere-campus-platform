/* ===========================
   ROUTER
   Savannah Valley University — Powered by EduSphere
   Clean separation between:
   - Public University Website (#home, #programs, #courses, #apply, #helpdesk)
   - Dedicated Student Portal (#portal + #academics, #finance, #bookings, #clubs, #events, #profile)
   - Staff/Faculty Workspaces (#admin, #faculty)
   =========================== */

import HomeView from './views/home-view.js';
import LoginView, { ApplyView } from './views/login-view.js';
import PortalView from './views/portal-view.js';
import EventsView from './views/events-view.js';
import ClubsView from './views/clubs-view.js';
import BookingsView from './views/bookings.js';
import HelpView from './views/help-view.js';
import AcademicsView from './views/academics-view.js';
import FinanceView from './views/finance-view.js';
import ProfileView from './views/profile-view.js';
import AdminView from './views/admin-view.js';
import FacultyView from './views/faculty-view.js';
import ProgramsView from './views/programs-view.js';
import CoursesView from './views/courses-view.js';
import createComingSoonView from './views/coming-soon-view.js';
import authService from './services/auth-service.js';
import { getDefaultRouteForRole } from './config/roles.js';
import { renderNavigation, initNavigation } from './components/navigation.js';
import { renderStudentPortalShell, initStudentPortalShell } from './components/student-portal-shell.js';
import { showToast } from './utils/ui-utils.js';

class Router {
    constructor() {
        this.routes = {};
        this.currentView = null;
        this.mainContent = null;
    }

    init() {
        this.mainContent = document.getElementById('app');
        if (!this.mainContent) {
            console.error('Main content element (#app) not found');
            return;
        }

        this.registerRoutes();
        window.addEventListener('hashchange', () => this.handleRoute());

        authService.onAuthStateChange(() => {
            if (authService.isAuthenticated()) {
                const defaultRoute = getDefaultRouteForRole(authService.getRole());
                const hash = (window.location.hash.slice(1) || 'home').split('?')[0];
                if (hash === 'login' || (hash === 'portal' && defaultRoute !== 'portal')) {
                    window.location.hash = `#${defaultRoute}`;
                    return;
                }
            }
            this.refreshNavigation();
        });

        this.handleRoute();
    }

    registerRoutes() {
        this.routes = {
            /* ---- PUBLIC UNIVERSITY WEBSITE ---- */
            '': { view: HomeView, requiresAuth: false, layout: 'public' },
            'home': { view: HomeView, requiresAuth: false, layout: 'public' },
            'programs': { view: ProgramsView, requiresAuth: false, layout: 'public' },
            'courses': { view: CoursesView, requiresAuth: false, layout: 'public' },
            'apply': { view: ApplyView, requiresAuth: false, layout: 'public' },
            'services': { view: createComingSoonView('services'), requiresAuth: false, layout: 'public' },
            'helpdesk': { view: HelpView, requiresAuth: false, layout: 'auto' },

            /* ---- DEDICATED PORTAL GATEWAY & STUDENT DASHBOARD ---- */
            'portal': { view: PortalView, guestView: LoginView, requiresAuth: false, layout: 'portal_entry' },
            'login': { view: LoginView, requiresAuth: false, layout: 'workspace' },

            /* ---- STUDENT PORTAL SERVICES (sidebar shell) ---- */
            'academics': { view: AcademicsView, requiresAuth: true, layout: 'student_portal' },
            'finance': { view: FinanceView, requiresAuth: true, layout: 'student_portal' },
            'profile': { view: ProfileView, requiresAuth: true, layout: 'student_portal' },
            'bookings': { view: BookingsView, requiresAuth: true, layout: 'student_portal' },
            'clubs': { view: ClubsView, requiresAuth: true, layout: 'student_portal' },
            'events': { view: EventsView, requiresAuth: true, layout: 'student_portal' },
            'marketplace': { view: createComingSoonView('marketplace'), requiresAuth: true, layout: 'student_portal' },
            'community': { view: createComingSoonView('community'), requiresAuth: true, layout: 'student_portal' },

            /* ---- SEPARATE STAFF / ADMIN & FACULTY WORKSPACES ---- */
            'admin': {
                view: AdminView,
                requiresAuth: true,
                allowedRoles: ['admin', 'registrar', 'finance', 'ict', 'staff'],
                layout: 'workspace'
            },
            'faculty': {
                view: FacultyView,
                requiresAuth: true,
                allowedRoles: ['faculty'],
                layout: 'workspace'
            }
        };
    }

    async handleRoute() {
        const rawHash = window.location.hash.slice(1) || 'home';
        const hash = rawHash.split('?')[0];
        const route = this.routes[hash];

        if (!route) {
            console.warn(`Route not found: ${hash}`);
            window.location.hash = '#home';
            return;
        }

        if (!authService.authReady) {
            await new Promise((resolve) => {
                const checkAuth = setInterval(() => {
                    if (authService.authReady) {
                        clearInterval(checkAuth);
                        resolve();
                    }
                }, 40);
            });
        }

        const isAuthenticated = authService.isAuthenticated();
        const role = authService.getRole();
        const defaultRoute = isAuthenticated ? getDefaultRouteForRole(role) : 'portal';

        // Unauthenticated visitors accessing protected portal services go to #portal
        if (route.requiresAuth && !isAuthenticated) {
            window.location.hash = '#portal';
            return;
        }

        // Handle #login redirect when already signed in
        if (hash === 'login' && isAuthenticated) {
            window.location.hash = `#${defaultRoute}`;
            return;
        }

        // Handle #portal entry: signed out -> sign-in card; non-student -> their workspace; student -> Student Portal Dashboard
        if (hash === 'portal') {
            if (!isAuthenticated) {
                await this.loadView(LoginView, 'workspace', 'portal');
                return;
            }
            if (defaultRoute !== 'portal') {
                window.location.hash = `#${defaultRoute}`;
                return;
            }
            await this.loadView(PortalView, 'student_portal', 'portal');
            return;
        }

        if (route.allowedRoles && Array.isArray(route.allowedRoles)) {
            if (!authService.hasRole(...route.allowedRoles)) {
                showToast('You do not have permission to access that section.', 'error');
                window.location.hash = `#${defaultRoute}`;
                return;
            }
        }

        let effectiveLayout = route.layout || 'public';
        if (effectiveLayout === 'auto') {
            effectiveLayout = isAuthenticated && role === 'student' ? 'student_portal' : 'public';
        }

        await this.loadView(route.view, effectiveLayout, hash || 'home');
    }

    async loadView(ViewClass, layout = 'public', activeRoute = 'home') {
        try {
            if (this.currentView && typeof this.currentView.destroy === 'function') {
                this.currentView.destroy();
            }

            const view = new ViewClass();

            if (this.mainContent) {
                if (layout === 'student_portal') {
                    this.mainContent.innerHTML = renderStudentPortalShell(activeRoute, view.render());
                    initStudentPortalShell();
                } else if (layout === 'workspace') {
                    this.mainContent.innerHTML = `
                        <div class="view-content view-content-workspace">
                            ${view.render()}
                        </div>
                    `;
                } else {
                    this.mainContent.innerHTML = `
                        ${renderNavigation()}
                        <div class="view-content">
                            ${view.render()}
                        </div>
                    `;
                    initNavigation();
                }
            }

            if (typeof view.init === 'function') {
                await view.init();
            }

            if (typeof view.attachEventListeners === 'function') {
                view.attachEventListeners();
            }

            this.currentView = view;
            window.scrollTo(0, 0);
        } catch (error) {
            console.error('Error loading view:', error);
            this.showError();
        }
    }

    refreshNavigation() {
        const navWrapper = document.querySelector('.edusphere-header-wrapper');
        if (navWrapper) {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = renderNavigation();
            if (tempDiv.firstElementChild) {
                navWrapper.replaceWith(tempDiv.firstElementChild);
                initNavigation();
            }
        }
    }

    showError() {
        if (this.mainContent) {
            this.mainContent.innerHTML = `
                <div class="error-container">
                    <h1>Something went wrong</h1>
                    <p>We're sorry, but something unexpected happened.</p>
                    <button class="btn btn-primary" onclick="location.reload()">
                        Reload Page
                    </button>
                </div>
            `;
        }
    }
}

const router = new Router();
export default router;
