/* ===========================
   USER & ACCESS MANAGEMENT (Administrators only)
   Create staff/faculty/admin accounts, change roles, issue passwords,
   generate reset links, disable and delete accounts.
   =========================== */

const express = require('express');
const { admin, db } = require('../config/firebase-admin');
const { requireRole } = require('../middleware/auth');
const {
    STAFF_EMAIL_DOMAIN,
    ROLES,
    STAFF_ROLES,
    isStaffEmail,
    isValidEmail,
    generatePassword
} = require('../config/roles');
const { resolvePersonalEmailForUser, updateRegistration } = require('../services/data-store');
const { sendPasswordResetCredentialsEmail } = require('../services/mailer');

const router = express.Router();
const adminOrIct = requireRole('admin', 'ict');

function summarize(u) {
    const claimRole = u.customClaims?.role;
    return {
        uid: u.uid,
        email: u.email || '',
        displayName: u.displayName || '',
        role: ROLES.includes(claimRole) ? claimRole : 'student',
        disabled: Boolean(u.disabled),
        emailVerified: Boolean(u.emailVerified),
        createdAt: u.metadata?.creationTime || '',
        lastSignIn: u.metadata?.lastSignInTime || ''
    };
}

function staffDomainError() {
    return `Faculty, staff and administrator accounts must use a school email ending in @${STAFF_EMAIL_DOMAIN}.`;
}

async function saveProfileDoc(uid, data) {
    if (!db) return;
    await db.collection('users').doc(uid).set(data, { merge: true });
}

router.get('/', ...adminOrIct, async (req, res) => {
    try {
        const users = [];
        let pageToken;
        do {
            // eslint-disable-next-line no-await-in-loop
            const page = await admin.auth().listUsers(1000, pageToken);
            page.users.forEach((u) => users.push(summarize(u)));
            pageToken = page.pageToken;
        } while (pageToken);

        users.sort((a, b) => a.email.localeCompare(b.email));
        res.json({ success: true, staffEmailDomain: STAFF_EMAIL_DOMAIN, users });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/', ...adminOrIct, async (req, res) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        const displayName = String(req.body?.displayName || '').trim();
        const role = String(req.body?.role || 'student').trim();
        const department = String(req.body?.department || '').trim();
        const password = req.body?.password ? String(req.body.password) : generatePassword();

        if (!isValidEmail(email)) {
            return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
        }
        if (displayName.length < 2) {
            return res.status(400).json({ success: false, error: 'Please enter the account holder\'s full name.' });
        }
        if (!ROLES.includes(role)) {
            return res.status(400).json({ success: false, error: 'Invalid role.' });
        }
        if (role === 'admin' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, error: 'Only a Super Admin can create another Super Admin account.' });
        }
        if (STAFF_ROLES.includes(role) && !isStaffEmail(email)) {
            return res.status(400).json({ success: false, error: staffDomainError() });
        }
        if (password.length < 8) {
            return res.status(400).json({ success: false, error: 'Passwords must be at least 8 characters.' });
        }

        let record;
        try {
            record = await admin.auth().createUser({
                email,
                password,
                displayName,
                emailVerified: STAFF_ROLES.includes(role)
            });
        } catch (error) {
            if (error.code === 'auth/email-already-exists') {
                return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
            }
            throw error;
        }

        await admin.auth().setCustomUserClaims(record.uid, { role });
        await saveProfileDoc(record.uid, {
            email,
            displayName,
            role,
            department,
            studentId: '',
            yearOfStudy: '',
            createdAt: new Date().toISOString(),
            createdBy: req.user.email || req.user.uid
        });

        const fresh = await admin.auth().getUser(record.uid);
        res.status(201).json({
            success: true,
            message: `${displayName} was added as ${role}.`,
            user: summarize(fresh),
            temporaryPassword: password
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.patch('/:uid', ...adminOrIct, async (req, res) => {
    try {
        const { uid } = req.params;
        const isSelf = uid === req.user.uid;
        const existing = await admin.auth().getUser(uid);
        if (existing.customClaims?.role === 'admin' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, error: 'Only a Super Admin can modify a Super Admin account.' });
        }
        const updates = {};

        if (req.body?.displayName !== undefined) {
            const name = String(req.body.displayName).trim();
            if (name.length < 2) {
                return res.status(400).json({ success: false, error: 'Name must be at least 2 characters.' });
            }
            updates.displayName = name;
        }

        if (req.body?.disabled !== undefined) {
            if (isSelf && req.body.disabled) {
                return res.status(400).json({ success: false, error: 'You cannot disable your own account.' });
            }
            updates.disabled = Boolean(req.body.disabled);
        }

        let newRole = null;
        if (req.body?.role !== undefined) {
            newRole = String(req.body.role);
            if (!ROLES.includes(newRole)) {
                return res.status(400).json({ success: false, error: 'Invalid role.' });
            }
            if (newRole === 'admin' && req.user.role !== 'admin') {
                return res.status(403).json({ success: false, error: 'Only a Super Admin can grant the Super Admin role.' });
            }
            if (isSelf && newRole !== 'admin') {
                return res.status(400).json({ success: false, error: 'You cannot remove your own administrator role.' });
            }
            if (STAFF_ROLES.includes(newRole) && !isStaffEmail(existing.email)) {
                return res.status(400).json({ success: false, error: staffDomainError() });
            }
        }

        if (Object.keys(updates).length) {
            await admin.auth().updateUser(uid, updates);
        }
        if (newRole) {
            await admin.auth().setCustomUserClaims(uid, { role: newRole });
        }
        if (newRole || updates.disabled) {
            await admin.auth().revokeRefreshTokens(uid);
        }

        const profilePatch = {};
        if (updates.displayName) profilePatch.displayName = updates.displayName;
        if (newRole) profilePatch.role = newRole;
        if (Object.keys(profilePatch).length) await saveProfileDoc(uid, profilePatch);

        const fresh = await admin.auth().getUser(uid);
        res.json({ success: true, message: 'Account updated.', user: summarize(fresh) });
    } catch (error) {
        const code = error.code === 'auth/user-not-found' ? 404 : 500;
        res.status(code).json({ success: false, error: error.message });
    }
});

// Issue a new password (admin-chosen or auto-generated). Signs the user out everywhere.
router.post('/:uid/password', ...adminOrIct, async (req, res) => {
    try {
        const { uid } = req.params;
        const target = await admin.auth().getUser(uid);
        if (target.customClaims?.role === 'admin' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, error: 'Only a Super Admin can reset a Super Admin password.' });
        }
        const password = req.body?.password ? String(req.body.password) : generatePassword();
        if (password.length < 8) {
            return res.status(400).json({ success: false, error: 'Passwords must be at least 8 characters.' });
        }

        await admin.auth().updateUser(uid, { password });
        await admin.auth().revokeRefreshTokens(uid);
        const fresh = await admin.auth().getUser(uid);

        const resolved = await resolvePersonalEmailForUser({
            uid,
            schoolEmail: fresh.email || '',
            fallbackEmail: ''
        });
        if (resolved.registration?.id) {
            await updateRegistration(resolved.registration.id, { issuedPassword: password });
        }

        let emailResult = null;
        if (req.body?.sendEmail !== false && resolved.recipientEmail) {
            emailResult = await sendPasswordResetCredentialsEmail({
                recipientEmail: resolved.recipientEmail,
                fullName: fresh.displayName || 'Portal User',
                role: fresh.customClaims?.role || 'student',
                schoolEmail: fresh.email || '',
                newPassword: password,
                studentId: resolved.registration?.studentId || '',
                resetBy: req.user.email || req.user.name || 'ICT & Digital Services',
                note: String(req.body?.note || '').trim()
            });
        }

        res.json({
            success: true,
            message: emailResult?.sent
                ? `New password issued for ${fresh.email} and emailed to ${resolved.recipientEmail}.`
                : `New password issued for ${fresh.email}.${resolved.recipientEmail && emailResult && !emailResult.sent ? ` (Email not sent: ${emailResult.reason})` : ''}`,
            user: summarize(fresh),
            temporaryPassword: password,
            emailSentTo: resolved.recipientEmail || '',
            emailResult
        });
    } catch (error) {
        const code = error.code === 'auth/user-not-found' ? 404 : 500;
        res.status(code).json({ success: false, error: error.message });
    }
});

// One-time password reset link the admin can share with the account holder.
router.post('/:uid/reset-link', ...adminOrIct, async (req, res) => {
    try {
        const user = await admin.auth().getUser(req.params.uid);
        if (!user.email) {
            return res.status(400).json({ success: false, error: 'This account has no email address.' });
        }
        const link = await admin.auth().generatePasswordResetLink(user.email);
        res.json({ success: true, email: user.email, link });
    } catch (error) {
        const code = error.code === 'auth/user-not-found' ? 404 : 500;
        res.status(code).json({ success: false, error: error.message });
    }
});

router.delete('/:uid', ...adminOrIct, async (req, res) => {
    try {
        const { uid } = req.params;
        if (uid === req.user.uid) {
            return res.status(400).json({ success: false, error: 'You cannot delete your own account.' });
        }
        const target = await admin.auth().getUser(uid);
        if (target.customClaims?.role === 'admin' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, error: 'Only a Super Admin can delete a Super Admin account.' });
        }
        await admin.auth().deleteUser(uid);
        if (db) {
            await db.collection('users').doc(uid).delete().catch(() => {});
        }
        res.json({ success: true, message: 'Account deleted.' });
    } catch (error) {
        const code = error.code === 'auth/user-not-found' ? 404 : 500;
        res.status(code).json({ success: false, error: error.message });
    }
});

module.exports = router;
