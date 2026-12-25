/* ===========================
   ROLES & STAFF EMAIL POLICY
   Students register with any real email.
   Faculty, staff and administrators use school accounts issued by an admin.
   =========================== */

const crypto = require('crypto');

const STAFF_EMAIL_DOMAIN = String(process.env.STAFF_EMAIL_DOMAIN || 'svu.ac.ke').trim().toLowerCase();
const ROLES = ['student', 'faculty', 'staff', 'registrar', 'finance', 'ict', 'admin'];
const STAFF_ROLES = ['faculty', 'staff', 'registrar', 'finance', 'ict', 'admin'];

function isStaffEmail(email) {
    return String(email || '').trim().toLowerCase().endsWith(`@${STAFF_EMAIL_DOMAIN}`);
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

/** Readable random password (no look-alike characters). */
function generatePassword(length = 12) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const bytes = crypto.randomBytes(length);
    let out = '';
    for (let i = 0; i < length; i += 1) {
        out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
}

/**
 * Official default SVU password format: <IDNumber>.Sv
 * - Students: 2026100001 -> "2026100001.Sv"
 * - Faculty:  2026200021 -> "2026200021.Sv"
 * - Adjunct:  2026300016 -> "2026300016.Sv"
 */
function buildDefaultSchoolPassword(idNumber = '') {
    const clean = String(idNumber || '').trim();
    if (!clean) return generatePassword(10);
    return `${clean}.Sv`;
}

function buildDefaultStudentPassword(studentId = '') {
    return buildDefaultSchoolPassword(studentId);
}

const HONORIFIC_PREFIXES = new Set([
    'dr', 'prof', 'professor', 'eng', 'amb', 'rn', 'mr', 'mrs', 'ms', 'miss',
    'rev', 'sir', 'hon', 'assoc', 'asst', 'cpa', 'cfa', 'arch', 'fr', 'sr', 'pst'
]);

function buildSchoolEmailParts(fullName) {
    const tokens = String(fullName || '')
        .trim()
        .split(/\s+/)
        .map((part) => part.replace(/[^a-zA-Z0-9]/g, '').toLowerCase())
        .filter(Boolean);

    // Strip leading academic / professional honorifics (e.g. "Dr. Jane Wanjiru Njeri" -> ["jane", "wanjiru", "njeri"])
    let i = 0;
    while (i < tokens.length - 1 && HONORIFIC_PREFIXES.has(tokens[i])) {
        i += 1;
    }
    const nameTokens = tokens.slice(i);

    if (nameTokens.length < 2) {
        return { firstInitial: nameTokens[0]?.[0] || '', surname: '', base: '' };
    }

    const firstInitial = nameTokens[0][0];
    const surname = nameTokens[nameTokens.length - 1];
    return { firstInitial, surname, base: `${firstInitial}${surname}` };
}

/**
 * Generates issued school email from full name:
 * First letter of first name + surname (e.g. "Jackson Langi Owiti" -> "jowiti@svu.ac.ke").
 */
function buildSchoolEmail(fullName, suffix = '') {
    const { base } = buildSchoolEmailParts(fullName);
    if (!base) return '';
    return `${base}${suffix}@${STAFF_EMAIL_DOMAIN}`;
}

module.exports = {
    STAFF_EMAIL_DOMAIN,
    ROLES,
    STAFF_ROLES,
    isStaffEmail,
    isValidEmail,
    generatePassword,
    buildDefaultSchoolPassword,
    buildDefaultStudentPassword,
    buildSchoolEmailParts,
    buildSchoolEmail
};
