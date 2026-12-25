/* ===========================
   CAMPUS CONFIGURATION
   EduSphere - Smart Campus Platform
   =========================== */

import { isFirebaseConfigured } from './firebase-config.js';

const STORAGE_KEY = 'edusphere_campus_config';

/**
 * Default campus configuration for Savannah Valley University (SVU).
 * Fully configurable for any university via localStorage or Firestore (settings/campus).
 */
export const DEFAULT_CAMPUS_CONFIG = {
    appName: 'EduSphere',
    campusName: 'Savannah Valley University',
    shortName: 'SVU',
    tagline: 'All-in-One Smart Campus Platform',
    portalName: 'SVU Student Portal',
    portalUrl: 'https://portal.svu.ac',
    wifiSsid: 'SVU-Campus-WiFi',
    libraryHours: 'Monday – Sunday, 8:00 AM – 10:00 PM',
    contacts: {
        itSupport: {
            title: 'IT Support',
            desc: 'Wi-Fi, Email & SVU Portal',
            phone: '+254 700 100 200',
            email: 'itsupport@svu.ac.ke'
        },
        registrar: {
            title: 'Registrar',
            desc: 'Enrollment, Transcripts & Records',
            phone: '+254 700 100 300',
            email: 'registrar@svu.ac.ke'
        },
        safety: {
            title: 'Campus Safety',
            desc: '24/7 Security & Emergency Desk',
            phone: '+254 700 911 000',
            email: 'safety@svu.ac.ke',
            emergencyNote: 'Call your local emergency number for urgent incidents.'
        }
    }
};

function mergeConfig(base, override) {
    if (!override || typeof override !== 'object') {
        return structuredClone(base);
    }
    return {
        ...base,
        ...override,
        contacts: {
            itSupport: { ...base.contacts.itSupport, ...(override.contacts?.itSupport || {}) },
            registrar: { ...base.contacts.registrar, ...(override.contacts?.registrar || {}) },
            safety: { ...base.contacts.safety, ...(override.contacts?.safety || {}) }
        }
    };
}

class CampusConfigService {
    constructor() {
        this.config = structuredClone(DEFAULT_CAMPUS_CONFIG);
        this.loaded = false;
    }

    /**
     * Load campus configuration from localStorage, upgrading legacy generic placeholder automatically.
     */
    async load() {
        try {
            const cached = localStorage.getItem(STORAGE_KEY);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed.campusName === 'Your University') {
                    this.config = structuredClone(DEFAULT_CAMPUS_CONFIG);
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
                } else {
                    this.config = mergeConfig(DEFAULT_CAMPUS_CONFIG, parsed);
                }
            }
        } catch (error) {
            console.warn('Could not read cached campus config:', error);
        }

        if (isFirebaseConfigured() && typeof firebase !== 'undefined' && firebase.apps.length) {
            // Refresh campus config from Firestore asynchronously without blocking app startup
            Promise.resolve().then(async () => {
                try {
                    const db = firebase.firestore();
                    const doc = await db.collection('settings').doc('campus').get();
                    if (doc.exists) {
                        const data = doc.data();
                        if (data.campusName !== 'Your University') {
                            this.config = mergeConfig(this.config, data);
                            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
                        }
                    }
                } catch (error) {
                    console.warn('Could not load campus config from Firestore:', error);
                }
            });
        }

        this.loaded = true;
        return this.config;
    }

    get() {
        return this.config;
    }

    async save(partial) {
        this.config = mergeConfig(this.config, partial);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));

        if (isFirebaseConfigured() && typeof firebase !== 'undefined' && firebase.apps.length) {
            try {
                const db = firebase.firestore();
                await db.collection('settings').doc('campus').set(this.config, { merge: true });
            } catch (error) {
                console.error('Error saving campus config to Firestore:', error);
                return { success: false, error: error.message };
            }
        }

        return { success: true, config: this.config };
    }

    async reset() {
        this.config = structuredClone(DEFAULT_CAMPUS_CONFIG);
        localStorage.removeItem(STORAGE_KEY);
        return { success: true, config: this.config };
    }
}

const campusConfigService = new CampusConfigService();
export default campusConfigService;
