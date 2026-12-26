/* ===========================
   AUTHENTICATED API CLIENT
   Connects EduSphere Frontend → Express Backend
   =========================== */

import authService from './auth-service.js';

const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const isSeparateLocalFrontend = isLocalHost && window.location.port && !['8000', '3000'].includes(window.location.port);
const API_BASE = isSeparateLocalFrontend ? 'http://localhost:8000' : '';

async function getAuthHeaders(extra = {}) {
    const headers = { ...extra };
    const user = authService.getCurrentUser();

    if (user && typeof user.getIdToken === 'function') {
        try {
            const token = await user.getIdToken();
            headers.Authorization = `Bearer ${token}`;
        } catch (error) {
            console.warn('Could not obtain Firebase ID token:', error);
        }
    } else if (user && user.isDemo) {
        // Unsigned demo JWT payload only for local Demo Mode testing
        const encode = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
        const fakeJwt = `${encode({ alg: 'none', typ: 'JWT' })}.${encode({
            sub: user.uid,
            email: user.email,
            name: user.displayName,
            role: user.role || 'student'
        })}.demo`;
        headers.Authorization = `Bearer ${fakeJwt}`;
    }

    return headers;
}

export async function apiRequest(endpoint, options = {}) {
    const headers = await getAuthHeaders({
        'Content-Type': 'application/json',
        ...(options.headers || {})
    });

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json().catch(() => ({
        success: false,
        error: `Request failed with status ${response.status}`
    }));

    if (!response.ok) {
        return {
            success: false,
            status: response.status,
            error: data.error || `Request failed (${response.status})`
        };
    }

    return data;
}

export async function apiRequestStrict(endpoint, options = {}) {
    const res = await apiRequest(endpoint, options);
    if (res && res.success === false) {
        const err = new Error(res.error || 'Request failed');
        err.status = res.status;
        throw err;
    }
    return res;
}

export async function apiDownload(endpoint, filename) {
    const headers = await getAuthHeaders();
    const response = await fetch(`${API_BASE}${endpoint}`, { headers });

    if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw new Error(text || `Download failed (${response.status})`);
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}
