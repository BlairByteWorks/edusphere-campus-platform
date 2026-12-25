/* ===========================
   AUTHENTICATION SERVICE
   EduSphere - Smart Campus Platform
   =========================== */

import firebaseConfig, { isFirebaseConfigured, loadFirebaseConfig } from '../config/firebase-config.js';
import demoStore from './demo-store.js';
import { ROLES, STAFF_EMAIL_DOMAIN, isStaffEmail } from '../config/roles.js';

const USER_STORAGE_KEY = 'edusphere_user';
const DEMO_SESSION_KEY = 'edusphere_demo_session';

/**
 * Authentication service supporting both Firebase Auth + Firestore
 * and automatic local Demo Mode when Firebase is not configured.
 */

class AuthService {
    constructor() {
        this.auth = null;
        this.db = null;
        this.currentUser = null;
        this.userProfile = null;
        this.authStateListeners = [];
        this.authReady = false;
        this.demoMode = !isFirebaseConfigured();
    }

    /**
     * Initialize authentication (Firebase or Demo Mode)
     */
    async init() {
        await loadFirebaseConfig();
        this.demoMode = !isFirebaseConfigured();

        if (this.demoMode) {
            console.log('%c EduSphere Demo Mode ', 'background: #0d9488; color: white; padding: 4px 10px; border-radius: 4px; font-weight: bold;');
            console.log('Firebase credentials are placeholders. Running locally with DemoStore.');

            try {
                const savedSession = localStorage.getItem(DEMO_SESSION_KEY);
                if (savedSession) {
                    const parsed = JSON.parse(savedSession);
                    const users = demoStore.getCollection('users');
                    const matched = users.find((u) => u.uid === parsed.uid);
                    if (matched) {
                        this.applyDemoUser(matched);
                    } else {
                        localStorage.removeItem(DEMO_SESSION_KEY);
                    }
                }
            } catch (error) {
                console.warn('Could not restore demo session:', error);
            }

            this.authReady = true;
            this.notifyAuthStateChange(this.currentUser);
            return;
        }

        try {
            if (!firebase.apps.length) {
                firebase.initializeApp(firebaseConfig);
            }

            this.auth = firebase.auth();
            this.db = firebase.firestore();

            await this.auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);

            return new Promise((resolve) => {
                this.auth.onAuthStateChanged(async (user) => {
                    this.currentUser = user;

                    if (user) {
                        console.log('User authenticated:', user.email);
                        await this.hydrateUserProfile(user);
                    } else {
                        console.log('User signed out');
                        this.userProfile = null;
                        this.clearUserFromLocalStorage();
                    }

                    this.notifyAuthStateChange(user);

                    if (!this.authReady) {
                        this.authReady = true;
                        console.log('Firebase Auth initialized and ready');
                        resolve();
                    }
                });
            });
        } catch (error) {
            console.error('Firebase initialization error:', error);
            throw error;
        }
    }

    /**
     * Build a normalized auth user object in Demo Mode.
     */
    applyDemoUser(profile) {
        this.userProfile = { ...profile };
        this.currentUser = {
            uid: profile.uid,
            email: profile.email,
            displayName: profile.displayName,
            role: profile.role || 'student',
            isDemo: true
        };
        this.saveUserToLocalStorage(this.currentUser, this.userProfile);
        localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ uid: profile.uid }));
    }

    /**
     * Register new user with email, password, display name, and optional profile metadata.
     */
    async register(email, password, displayName, profileExtra = {}) {
        const cleanEmail = email.trim().toLowerCase();
        const role = 'student'; // Self-registration is always a student account.

        if (isStaffEmail(cleanEmail)) {
            return {
                success: false,
                error: `@${STAFF_EMAIL_DOMAIN} accounts are issued by the administrator. Sign in with the details you were given, or register with your personal email.`
            };
        }

        const profileData = {
            email: cleanEmail,
            displayName: displayName.trim(),
            role,
            studentId: profileExtra.studentId || '',
            department: profileExtra.department || '',
            yearOfStudy: profileExtra.yearOfStudy || '',
            createdAt: new Date().toISOString()
        };

        if (this.demoMode) {
            const users = demoStore.getCollection('users');
            if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
                return {
                    success: false,
                    error: 'This email is already registered. Please login instead.'
                };
            }

            const newUser = {
                uid: demoStore.generateId('user'),
                ...profileData,
                demoPassword: password
            };
            users.push(newUser);
            demoStore.saveCollection('users', users);

            this.applyDemoUser(newUser);
            this.notifyAuthStateChange(this.currentUser);
            return { success: true, user: this.currentUser };
        }

        try {
            const userCredential = await this.auth.createUserWithEmailAndPassword(cleanEmail, password);
            const user = userCredential.user;

            await user.updateProfile({ displayName: profileData.displayName });
            try {
                await user.sendEmailVerification();
            } catch (verifyError) {
                console.warn('Could not send verification email:', verifyError);
            }
            await this.createUserProfile(user.uid, profileData);

            this.userProfile = { uid: user.uid, ...profileData };
            this.saveUserToLocalStorage(user, this.userProfile);

            return { success: true, user };
        } catch (error) {
            return {
                success: false,
                error: this.handleAuthError(error)
            };
        }
    }

    /**
     * Load user profile and server-issued custom-claim role in parallel with a fast timeout
     */
    async hydrateUserProfile(user) {
        this.currentUser = user;

        let cachedProfile = null;
        try {
            const raw = localStorage.getItem(USER_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.uid === user.uid) cachedProfile = parsed;
            }
        } catch {}

        const fallbackProfile = {
            uid: user.uid,
            email: user.email || '',
            displayName: cachedProfile?.displayName || user.displayName || user.email?.split('@')[0] || 'User',
            role: ROLES.includes(cachedProfile?.role) ? cachedProfile.role : 'student',
            studentId: cachedProfile?.studentId || '',
            department: cachedProfile?.department || '',
            yearOfStudy: cachedProfile?.yearOfStudy || ''
        };

        const withTimeout = (promise, ms, fallbackValue) => Promise.race([
            promise,
            new Promise((resolve) => setTimeout(() => resolve({ __timedOut: true, value: fallbackValue }), ms))
        ]);

        const [profileRes, tokenRes] = await Promise.all([
            withTimeout(this.fetchUserProfile(user.uid, user), 2000, fallbackProfile),
            user.getIdTokenResult().catch(() => null)
        ]);

        const profile = profileRes?.__timedOut ? { ...fallbackProfile } : (profileRes || { ...fallbackProfile });
        if (tokenRes?.claims) {
            // Role is always read from server-issued claims, never from editable profile data
            const claimRole = tokenRes.claims.role;
            profile.role = ROLES.includes(claimRole) ? claimRole : 'student';
        }

        this.userProfile = profile;
        this.saveUserToLocalStorage(user, this.userProfile);

        // If Firestore profile read timed out, silently sync it in the background
        if (profileRes?.__timedOut) {
            this.fetchUserProfile(user.uid, user)
                .then((fresh) => {
                    if (fresh && this.currentUser?.uid === user.uid) {
                        this.userProfile = { ...fresh, role: this.userProfile.role };
                        this.saveUserToLocalStorage(user, this.userProfile);
                    }
                })
                .catch(() => {});
        }

        return this.userProfile;
    }

    /**
     * Sign in existing user
     */
    async login(email, password, rememberMe = false) {
        const cleanEmail = email.trim().toLowerCase();

        if (this.demoMode) {
            const users = demoStore.getCollection('users');
            const matched = users.find((u) => u.email.toLowerCase() === cleanEmail);

            if (!matched) {
                return {
                    success: false,
                    error: 'No account found with this email. Try a Demo Persona button below or register.'
                };
            }

            if (matched.demoPassword && matched.demoPassword !== password) {
                return {
                    success: false,
                    error: 'Incorrect password. Please try again.'
                };
            }

            this.applyDemoUser(matched);
            this.notifyAuthStateChange(this.currentUser);
            return { success: true, user: this.currentUser };
        }

        try {
            const persistenceType = rememberMe
                ? firebase.auth.Auth.Persistence.LOCAL
                : firebase.auth.Auth.Persistence.SESSION;

            await this.auth.setPersistence(persistenceType);

            const userCredential = await this.auth.signInWithEmailAndPassword(cleanEmail, password);
            await this.hydrateUserProfile(userCredential.user);
            return { success: true, user: userCredential.user };
        } catch (error) {
            return {
                success: false,
                error: this.handleAuthError(error)
            };
        }
    }

    /**
     * One-click Demo Persona sign-in (only active in Demo Mode)
     */
    async loginAsDemoRole(role = 'student') {
        if (!this.demoMode) {
            return { success: false, error: 'Demo sign-in is disabled when connected to Firebase.' };
        }

        const users = demoStore.getCollection('users');
        const matched = users.find((u) => u.role === role) || users[0];

        if (!matched) {
            return { success: false, error: 'Demo account not found.' };
        }

        this.applyDemoUser(matched);
        this.notifyAuthStateChange(this.currentUser);
        return { success: true, user: this.currentUser };
    }

    /**
     * Sign out current user
     */
    async logout() {
        if (this.demoMode) {
            this.currentUser = null;
            this.userProfile = null;
            localStorage.removeItem(DEMO_SESSION_KEY);
            this.clearUserFromLocalStorage();
            this.notifyAuthStateChange(null);
            return { success: true };
        }

        try {
            await this.auth.signOut();
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    /**
     * Send password reset email
     */
    async sendPasswordResetEmail(email) {
        if (this.demoMode) {
            return {
                success: true,
                message: `Demo Mode: A password reset link would be sent to ${email.trim()}.`
            };
        }

        try {
            await this.auth.sendPasswordResetEmail(email.trim());
            return {
                success: true,
                message: 'Password reset email sent. Please check your inbox.'
            };
        } catch (error) {
            return {
                success: false,
                error: this.handleAuthError(error)
            };
        }
    }

    /**
     * Create user profile document in Firestore
     */
    async createUserProfile(uid, userData) {
        try {
            const db = this.db || firebase.firestore();
            await db.collection('users').doc(uid).set(userData);
        } catch (error) {
            console.error('Error creating user profile:', error);
        }
    }

    /**
     * Fetch user profile document from Firestore
     */
    async fetchUserProfile(uid, fallbackUser = null) {
        try {
            const db = this.db || firebase.firestore();
            const doc = await db.collection('users').doc(uid).get();
            if (doc.exists) {
                return { uid, ...doc.data() };
            }
        } catch (error) {
            console.warn('Could not load user profile from Firestore:', error);
        }

        return {
            uid,
            email: fallbackUser?.email || '',
            displayName: fallbackUser?.displayName || fallbackUser?.email?.split('@')[0] || 'User',
            role: 'student',
            studentId: '',
            department: '',
            yearOfStudy: ''
        };
    }

    /**
     * Update current user's profile fields
     */
    async updateUserProfile(updates = {}) {
        if (!this.currentUser) {
            return { success: false, error: 'Not authenticated' };
        }

        const safeUpdates = {
            displayName: updates.displayName ?? this.userProfile?.displayName ?? this.currentUser.displayName,
            studentId: updates.studentId ?? this.userProfile?.studentId ?? '',
            department: updates.department ?? this.userProfile?.department ?? '',
            yearOfStudy: updates.yearOfStudy ?? this.userProfile?.yearOfStudy ?? '',
            updatedAt: new Date().toISOString()
        };

        if (this.demoMode) {
            const users = demoStore.getCollection('users');
            const idx = users.findIndex((u) => u.uid === this.currentUser.uid);
            if (idx !== -1) {
                users[idx] = { ...users[idx], ...safeUpdates };
                demoStore.saveCollection('users', users);
                this.applyDemoUser(users[idx]);
                this.notifyAuthStateChange(this.currentUser);
            }
            return { success: true, profile: this.userProfile };
        }

        try {
            const db = this.db || firebase.firestore();
            await db.collection('users').doc(this.currentUser.uid).set(safeUpdates, { merge: true });
            if (safeUpdates.displayName && this.currentUser.updateProfile) {
                await this.currentUser.updateProfile({ displayName: safeUpdates.displayName });
            }
            this.userProfile = { ...(this.userProfile || {}), ...safeUpdates };
            this.saveUserToLocalStorage(this.currentUser, this.userProfile);
            this.notifyAuthStateChange(this.currentUser);
            return { success: true, profile: this.userProfile };
        } catch (error) {
            console.error('Error updating user profile:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get current authenticated user
     */
    getCurrentUser() {
        return this.currentUser;
    }

    /**
     * Get extended profile for current user
     */
    getUserProfile() {
        return this.userProfile;
    }

    /**
     * Get active role string
     */
    getRole() {
        return this.userProfile?.role || this.currentUser?.role || 'guest';
    }

    /**
     * Check if current user matches any of the allowed roles
     */
    hasRole(...roles) {
        if (!this.isAuthenticated()) return false;
        const currentRole = this.getRole();
        return roles.includes(currentRole);
    }

    /**
     * Returns true when running in local Demo Mode without Firebase credentials
     */
    isDemoMode() {
        return this.demoMode;
    }

    /**
     * Check if user is authenticated
     */
    isAuthenticated() {
        return this.currentUser !== null;
    }

    /**
     * Add auth state change listener
     */
    onAuthStateChange(callback) {
        this.authStateListeners.push(callback);
    }

    /**
     * Notify all listeners of auth state change
     */
    notifyAuthStateChange(user) {
        this.authStateListeners.forEach((callback) => callback(user));
    }

    /**
     * Save user summary to localStorage
     */
    saveUserToLocalStorage(user, profile = null) {
        const userData = {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            role: profile?.role || user.role || 'student',
            lastLogin: new Date().toISOString()
        };
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(userData));
    }

    /**
     * Clear user data from localStorage
     */
    clearUserFromLocalStorage() {
        localStorage.removeItem(USER_STORAGE_KEY);
    }

    /**
     * Handle Firebase auth errors with user-friendly messages
     */
    handleAuthError(error) {
        const errorMessages = {
            'auth/email-already-in-use': 'This email is already registered. Please login instead.',
            'auth/invalid-email': 'Please enter a valid email address.',
            'auth/operation-not-allowed': 'Email/password accounts are not enabled. Please contact support.',
            'auth/weak-password': 'Password should be at least 6 characters long.',
            'auth/user-disabled': 'This account has been disabled. Please contact support.',
            'auth/user-not-found': 'No account found with this email. Please register first.',
            'auth/wrong-password': 'Incorrect password. Please try again.',
            'auth/invalid-credential': 'Invalid email or password. Please try again.',
            'auth/invalid-login-credentials': 'Invalid email or password. Please try again.',
            'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
            'auth/network-request-failed': 'Network error. Please check your connection.'
        };

        return errorMessages[error.code] || `Authentication error: ${error.message}`;
    }
}

const authService = new AuthService();
export default authService;
