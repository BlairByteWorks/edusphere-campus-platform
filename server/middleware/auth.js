/* ===========================
   AUTHENTICATION & ROLE MIDDLEWARE
   Verifies Firebase ID tokens. Roles come ONLY from server-set custom claims.
   =========================== */

const { admin, isAdminConfigured } = require('../config/firebase-admin');
const { ROLES } = require('../config/roles');

function decodeJwtPayloadUnsafe(token) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const json = Buffer.from(base64, 'base64').toString('utf8');
        return JSON.parse(json);
    } catch {
        return null;
    }
}

async function requireAuth(req, res, next) {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);

    if (!match) {
        return res.status(401).json({
            success: false,
            error: 'Authentication required. Please sign in to access this resource.'
        });
    }

    const token = match[1].trim();

    // Production path: cryptographic verification via Firebase Admin SDK
    if (isAdminConfigured && admin) {
        try {
            const decoded = await admin.auth().verifyIdToken(token, true);
            req.user = {
                uid: decoded.uid,
                email: decoded.email || '',
                name: decoded.name || decoded.email?.split('@')[0] || 'Student',
                role: ROLES.includes(decoded.role) ? decoded.role : 'student'
            };
            return next();
        } catch (error) {
            return res.status(401).json({
                success: false,
                error: 'Invalid or expired session token. Please sign in again.'
            });
        }
    }

    // Local fallback (no service account key): tokens are NOT verified, so the
    // caller is always treated as a plain student. Elevated roles are never trusted here.
    const payload = decodeJwtPayloadUnsafe(token);
    if (!payload || !(payload.user_id || payload.sub)) {
        return res.status(401).json({
            success: false,
            error: 'Invalid session token.'
        });
    }

    req.user = {
        uid: payload.user_id || payload.sub,
        email: payload.email || '',
        name: payload.name || payload.email?.split('@')[0] || 'Student',
        role: 'student'
    };
    return next();
}

/**
 * Usage: router.get('/x', ...requireRole('admin', 'staff'), handler)
 * Elevated roles need verified tokens, so they require the Admin SDK key.
 */
function requireRole(...allowedRoles) {
    return [
        requireAuth,
        (req, res, next) => {
            if (!isAdminConfigured) {
                return res.status(503).json({
                    success: false,
                    error: 'Staff and administrator features need server/serviceAccountKey.json. Add the Firebase key and restart the server.'
                });
            }
            if (!allowedRoles.includes(req.user.role)) {
                return res.status(403).json({
                    success: false,
                    error: 'You do not have permission to perform this action.'
                });
            }
            return next();
        }
    ];
}

module.exports = { requireAuth, requireRole };
