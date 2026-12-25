/* ===========================
   ONE-SHOT SEED SCRIPT: SVU CAMPUS LIFE (Cloud Firestore)
   Writes 10 Bookable Rooms & Personal Study Pods, 8 Clubs, and 8 Spring 2027 Events
   directly to Firestore project edusphere-93086 (or local JSON fallback).
   Run: node server/scripts/seed-campus-life.js
   =========================== */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { db, isAdminConfigured, projectId } = require('../config/firebase-admin');
const { SEED_BOOKABLE_ROOMS, SEED_CLUBS, SEED_EVENTS } = require('../data/seed-campus-life');

async function seedFirestore() {
    const now = new Date().toISOString();
    const collections = [
        ['rooms', SEED_BOOKABLE_ROOMS],
        ['clubs', SEED_CLUBS],
        ['events', SEED_EVENTS]
    ];

    for (const [col, items] of collections) {
        const batch = db.batch();
        for (const item of items) {
            batch.set(db.collection(col).doc(item.id), { ...item, createdAt: now }, { merge: true });
        }
        // eslint-disable-next-line no-await-in-loop
        await batch.commit();
        console.log(`Seeded Firestore "${col}": ${items.length} documents`);
    }
}

function seedLocal() {
    const file = path.join(__dirname, '..', 'data', 'campus-life-local.json');
    let existing = {};
    if (fs.existsSync(file)) {
        try { existing = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { existing = {}; }
    }
    const next = {
        rooms: SEED_BOOKABLE_ROOMS,
        bookings: Array.isArray(existing.bookings) ? existing.bookings : [],
        clubs: SEED_CLUBS,
        clubJoinRequests: Array.isArray(existing.clubJoinRequests) ? existing.clubJoinRequests : [],
        events: SEED_EVENTS
    };
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(next, null, 2), 'utf8');
    console.log(`Seeded local file: rooms=${next.rooms.length}, clubs=${next.clubs.length}, events=${next.events.length}`);
}

(async () => {
    if (isAdminConfigured && db) {
        console.log(`Connecting to Cloud Firestore (${projectId || 'configured'})...`);
        await seedFirestore();
    } else {
        console.log('Firebase Admin SDK not configured — seeding local JSON fallback.');
        seedLocal();
    }
    process.exit(0);
})().catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
});
