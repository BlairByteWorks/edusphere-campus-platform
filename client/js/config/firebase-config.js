/* ===========================
   FIREBASE CONFIGURATION
   EduSphere - Smart Campus Platform
   =========================== */

/**
 * Firebase Web Client configuration object for EduSphere.
 * Loaded at runtime from Express (/api/config/firebase) backed by local .env
 * so no API keys are committed to source control.
 * Falls back cleanly to Demo Mode when unconfigured or offline.
 */

const firebaseConfig = {
    apiKey: 'YOUR_FIREBASE_API_KEY',
    authDomain: 'YOUR_PROJECT.firebaseapp.com',
    projectId: 'YOUR_PROJECT_ID',
    storageBucket: 'YOUR_PROJECT.firebasestorage.app',
    messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
    appId: 'YOUR_FIREBASE_APP_ID'
};

let loadPromise = null;

/**
 * Fetches Firebase Web Client config from the Express backend once.
 */
export async function loadFirebaseConfig() {
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
        try {
            const res = await fetch('/api/config/firebase', { cache: 'no-store' });
            if (!res.ok) return firebaseConfig;
            const data = await res.json();
            if (data?.configured && data.config && typeof data.config === 'object') {
                Object.assign(firebaseConfig, data.config);
            }
        } catch {
            // Leave placeholder values so Demo Mode stays active when offline
        }
        return firebaseConfig;
    })();

    return loadPromise;
}

/**
 * Returns true only when real Firebase credentials have been loaded.
 */
export function isFirebaseConfigured() {
    const required = ['apiKey', 'authDomain', 'projectId'];
    return required.every((key) => {
        const value = firebaseConfig[key];
        return (
            typeof value === 'string' &&
            value.trim().length > 0 &&
            !/^(YOUR_|your-)/i.test(value.trim())
        );
    });
}

export default firebaseConfig;
