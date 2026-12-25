/* ===========================
   ROLES & STAFF EMAIL POLICY (client)
   Must match server/config/roles.js
   =========================== */

export const STAFF_EMAIL_DOMAIN = 'svu.ac.ke';
export const ROLES = ['student', 'faculty', 'staff', 'registrar', 'finance', 'ict', 'admin'];
export const STAFF_ROLES = ['faculty', 'staff', 'registrar', 'finance', 'ict', 'admin'];

export const ROLE_NAMES = {
    student: 'Student',
    faculty: 'Faculty',
    staff: 'Staff',
    registrar: 'University Registrar',
    finance: 'Finance Director',
    ict: 'ICT Officer',
    admin: 'Super Admin'
};

export function isStaffEmail(email) {
    return String(email || '').trim().toLowerCase().endsWith(`@${STAFF_EMAIL_DOMAIN}`);
}

export function isSchoolEmail(email) {
    return isStaffEmail(email);
}

/**
 * Preview issued school email from full name:
 * First letter of first name + surname (e.g. "Jackson Langi Owiti" -> "jowiti@svu.ac.ke").
 */
export function previewSchoolEmail(fullName) {
    const tokens = String(fullName || '')
        .trim()
        .split(/\s+/)
        .map((part) => part.replace(/[^a-zA-Z0-9]/g, '').toLowerCase())
        .filter(Boolean);
    if (tokens.length < 2) return '';
    return `${tokens[0][0]}${tokens[tokens.length - 1]}@${STAFF_EMAIL_DOMAIN}`;
}

export function getDefaultRouteForRole(role) {
    if (['admin', 'registrar', 'finance', 'ict', 'staff'].includes(role)) return 'admin';
    if (role === 'faculty') return 'faculty';
    return 'portal';
}
