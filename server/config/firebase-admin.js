/* ===========================
   FIREBASE ADMIN SDK CONFIG
   Savannah Valley University — EduSphere Backend
   =========================== */

const fs = require('fs');
const path = require('path');

let admin = null;
let db = null;
let isAdminConfigured = false;
let projectId = null;

const keyPath = path.join(__dirname, '..', 'serviceAccountKey.json');

try {
    let serviceAccount = null;

    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    } else if (fs.existsSync(keyPath)) {
        serviceAccount = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
    }

    if (serviceAccount) {
        admin = require('firebase-admin');
        if (!admin.apps.length) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount)
            });
        }
        db = admin.firestore();
        isAdminConfigured = true;
        projectId = serviceAccount.project_id || null;
        console.log('✓ Firebase Admin SDK connected to Firestore:', projectId);
    } else {
        console.log('ℹ Firebase Admin key (server/serviceAccountKey.json) not found — using local JSON store (server/data/db.json).');
    }
} catch (error) {
    console.warn('⚠ Firebase Admin initialization skipped:', error.message);
    admin = null;
    db = null;
    isAdminConfigured = false;
    projectId = null;
}

module.exports = {
    admin,
    db,
    isAdminConfigured,
    projectId
};
