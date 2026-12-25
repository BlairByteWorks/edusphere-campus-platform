/* ===========================
   CREATE / PROMOTE THE FIRST ADMINISTRATOR
   Usage:
     npm run create-admin -- admin@svu.ac.ke "StrongPassword123" "Full Name"
   Password and name are optional (a password is generated if omitted).
   =========================== */

require('dotenv').config();
const { admin, db, isAdminConfigured } = require('../config/firebase-admin');
const {
    STAFF_EMAIL_DOMAIN,
    isStaffEmail,
    isValidEmail,
    generatePassword
} = require('../config/roles');

async function main() {
    const [emailArg, passwordArg, nameArg] = process.argv.slice(2);

    if (!emailArg) {
        console.log('\nUsage: npm run create-admin -- <email> [password] [full name]');
        console.log(`Example: npm run create-admin -- registrar@${STAFF_EMAIL_DOMAIN} "Str0ng!Pass" "Registrar Office"\n`);
        process.exit(1);
    }

    if (!isAdminConfigured) {
        console.error('\n✗ server/serviceAccountKey.json was not found.');
        console.error('  Firebase Console → Project Settings → Service accounts → Generate new private key,');
        console.error('  save it as server/serviceAccountKey.json, then run this command again.\n');
        process.exit(1);
    }

    const email = emailArg.trim().toLowerCase();
    if (!isValidEmail(email) || !isStaffEmail(email)) {
        console.error(`\n✗ Administrator accounts must use a school email ending in @${STAFF_EMAIL_DOMAIN}.\n`);
        process.exit(1);
    }

    const displayName = (nameArg || 'System Administrator').trim();
    const password = passwordArg || generatePassword();
    if (password.length < 8) {
        console.error('\n✗ Password must be at least 8 characters.\n');
        process.exit(1);
    }

    let user;
    let created = false;
    try {
        user = await admin.auth().getUserByEmail(email);
        const update = { displayName, emailVerified: true, disabled: false };
        if (passwordArg) update.password = password;
        user = await admin.auth().updateUser(user.uid, update);
    } catch (error) {
        if (error.code !== 'auth/user-not-found') throw error;
        user = await admin.auth().createUser({ email, password, displayName, emailVerified: true });
        created = true;
    }

    await admin.auth().setCustomUserClaims(user.uid, { role: 'admin' });
    await admin.auth().revokeRefreshTokens(user.uid);

    if (db) {
        await db.collection('users').doc(user.uid).set({
            email,
            displayName,
            role: 'admin',
            department: 'Administration',
            studentId: '',
            yearOfStudy: '',
            createdAt: new Date().toISOString()
        }, { merge: true });
    }

    console.log('\n✓ Administrator ready');
    console.log(`  Email:    ${email}`);
    if (created || passwordArg) {
        console.log(`  Password: ${password}`);
    } else {
        console.log('  Password: (unchanged — existing account was promoted to admin)');
    }
    console.log('  Sign in at http://localhost:8000/#login\n');
    process.exit(0);
}

main().catch((error) => {
    console.error('\n✗ Could not create administrator:', error.message, '\n');
    process.exit(1);
});
