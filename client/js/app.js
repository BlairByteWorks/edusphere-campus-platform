/* ===========================
   APPLICATION ENTRY POINT
   EduSphere - Smart Campus Platform
   =========================== */

import campusConfigService from './config/campus-config.js';
import authService from './services/auth-service.js';
import eventsService from './services/events-service.js';
import clubsService from './services/clubs-service.js';
import bookingsService from './services/bookings-service.js';
import router from './router.js';
import { themeManager } from './utils/ui-utils.js';

/**
 * Main application initialization
 */

class App {
    constructor() {
        this.initialized = false;
    }

    /**
     * Update splash loading bar (capped below 75% so it is never stuck full before open)
     */
    setSplashProgress(fraction) {
        const clamped = Math.max(0.15, Math.min(0.72, Number(fraction) || 0.25));
        const fill = document.querySelector('.svu-splash-progress-fill');
        const bar = document.querySelector('.svu-splash-progress');
        if (fill) {
            fill.style.transform = `scaleX(${clamped.toFixed(2)})`;
        }
        if (bar) {
            bar.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
        }
    }

    /**
     * Initialize application quickly with real progress (bar opens at ~68-72%)
     */
    async init() {
        try {
            // Apply saved light/dark theme immediately
            themeManager.init();
            this.setSplashProgress(0.25);

            console.log(
                '%c Savannah Valley University %c Powered by EduSphere ',
                'background: #0F1B3D; color: #FDE68A; padding: 6px 12px; border-radius: 4px 0 0 4px; font-weight: bold;',
                'background: #1E3A8A; color: #FFFFFF; padding: 6px 12px; border-radius: 0 4px 4px 0; font-weight: bold;'
            );

            // Initialize auth FIRST so Firebase app is created before domain services use Firestore
            this.setSplashProgress(0.45);
            await authService.init();

            // Load university-agnostic campus settings immediately from cache (Firestore refreshes in background)
            campusConfigService.load();
            const splashTitle = document.getElementById('splashCampusName');
            const campus = campusConfigService.get();
            if (splashTitle && campus?.campusName) {
                splashTitle.textContent = campus.campusName;
            }

            // Initialize domain services now that Firebase is ready
            eventsService.init();
            clubsService.init();
            bookingsService.init();
            this.setSplashProgress(0.72);

            // Brief crisp exit fade while progress bar is at ~3/4 way
            const splash = document.getElementById('svuSplash');
            if (splash) {
                splash.classList.add('is-exiting');
                await new Promise((resolve) => setTimeout(resolve, 180));
            }

            // Initialize router immediately
            router.init();

            authService.onAuthStateChange((user) => {
                this.handleAuthStateChange(user);
            });

            this.initialized = true;
            console.log('✓ EduSphere initialized successfully');
        } catch (error) {
            console.error('Failed to initialize EduSphere:', error);
            this.showInitError();
        }
    }

    /**
     * Handle authentication state changes
     */
    handleAuthStateChange(user) {
        if (user) {
            console.log('Active user:', user.email, `(${authService.getRole()})`);
        } else {
            console.log('No active user session');
        }
    }

    /**
     * Show initialization error
     */
    showInitError() {
        const app = document.getElementById('app');
        if (app) {
            app.innerHTML = `
                <div class="error-container">
                    <div class="error-icon">⚠️</div>
                    <h1>Initialization Error</h1>
                    <p>Failed to initialize EduSphere. Please check your configuration and try again.</p>
                    <button class="btn btn-primary" onclick="location.reload()">
                        Retry
                    </button>
                </div>
            `;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
});

export default App;
