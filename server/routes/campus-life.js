/* ===========================
   CAMPUS LIFE API ROUTES (Rooms & Study Pods, Bookings, Clubs, Events)
   Backed by Firebase Admin SDK (or local JSON fallback) so every student
   gets live, seeded campus facilities with capacities, timings & zero
   client-side Firestore PERMISSION_DENIED errors.
   =========================== */

const fs = require('fs');
const path = require('path');
const express = require('express');
const { admin, db, isAdminConfigured } = require('../config/firebase-admin');
const { requireAuth } = require('../middleware/auth');
const { SEED_BOOKABLE_ROOMS, SEED_CLUBS, SEED_EVENTS } = require('../data/seed-campus-life');

const router = express.Router();
const LOCAL_FILE = path.join(__dirname, '..', 'data', 'campus-life-local.json');

/* ---- Storage abstraction (Cloud Firestore Admin SDK OR local JSON fallback) ---- */

function readLocal() {
    try {
        if (!fs.existsSync(LOCAL_FILE)) {
            const initial = {
                rooms: [...SEED_BOOKABLE_ROOMS],
                bookings: [],
                clubs: [...SEED_CLUBS],
                clubJoinRequests: [],
                events: [...SEED_EVENTS]
            };
            fs.mkdirSync(path.dirname(LOCAL_FILE), { recursive: true });
            fs.writeFileSync(LOCAL_FILE, JSON.stringify(initial, null, 2), 'utf8');
            return initial;
        }
        return JSON.parse(fs.readFileSync(LOCAL_FILE, 'utf8'));
    } catch {
        return {
            rooms: [...SEED_BOOKABLE_ROOMS],
            bookings: [],
            clubs: [...SEED_CLUBS],
            clubJoinRequests: [],
            events: [...SEED_EVENTS]
        };
    }
}

function writeLocal(data) {
    fs.mkdirSync(path.dirname(LOCAL_FILE), { recursive: true });
    fs.writeFileSync(LOCAL_FILE, JSON.stringify(data, null, 2), 'utf8');
}

async function ensureSeededCollection(colName, seeds) {
    if (isAdminConfigured && db) {
        const snap = await db.collection(colName).get();
        if (snap.empty) {
            const batch = db.batch();
            seeds.forEach((item) => batch.set(db.collection(colName).doc(item.id), {
                ...item,
                createdAt: new Date().toISOString()
            }));
            await batch.commit();
            return seeds.map((s) => ({ ...s }));
        }
        return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    }
    const local = readLocal();
    if (!Array.isArray(local[colName]) || local[colName].length === 0) {
        local[colName] = seeds.map((s) => ({ ...s, createdAt: new Date().toISOString() }));
        writeLocal(local);
    }
    return [...local[colName]];
}

async function getAllBookings() {
    if (isAdminConfigured && db) {
        const snap = await db.collection('bookings').get();
        return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    }
    const local = readLocal();
    return Array.isArray(local.bookings) ? [...local.bookings] : [];
}

function toMinutes(timeStr) {
    const [h, m] = String(timeStr || '08:00').split(':').map(Number);
    return (Number.isFinite(h) ? h : 8) * 60 + (Number.isFinite(m) ? m : 0);
}

function fromMinutes(total) {
    const h = Math.floor(total / 60);
    const m = total % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function computeRoomSlots(room, confirmedBookings = []) {
    const startMin = toMinutes(room.openTime || '08:00');
    const endMin = toMinutes(room.closeTime || '20:00');
    const bookedRanges = confirmedBookings.map((b) => ({
        start: toMinutes(b.startTime),
        end: toMinutes(b.endTime),
        userName: b.userName || 'Reserved'
    }));

    const slots = [];
    for (let t = startMin; t < endMin; t += 60) {
        const sEnd = Math.min(t + 60, endMin);
        const match = bookedRanges.find((bk) =>
            (t >= bk.start && t < bk.end) ||
            (sEnd > bk.start && sEnd <= bk.end) ||
            (t <= bk.start && sEnd >= bk.end)
        );
        slots.push({
            start: fromMinutes(t),
            end: fromMinutes(sEnd),
            available: !match
        });
    }

    const availableSlots = slots.filter((s) => s.available).length;
    const totalSlots = slots.length;
    const nextSlot = slots.find((s) => s.available) || null;
    const status = availableSlots === 0 ? 'Full' : (availableSlots <= 3 ? 'Limited' : 'Available');

    return {
        slots,
        availableSlots,
        totalSlots,
        bookedSlotsCount: totalSlots - availableSlots,
        nextAvailableSlot: nextSlot,
        status
    };
}

function enrichClub(club) {
    const cap = Math.max(1, Number(club.capacity) || 30);
    const memberCount = Array.isArray(club.members) ? club.members.length : (Number(club.memberCount) || 0);
    const spotsLeft = Math.max(0, cap - memberCount);
    const isFull = memberCount >= cap;
    return {
        ...club,
        capacity: cap,
        memberCount,
        spotsLeft,
        isFull,
        status: isFull ? 'full' : 'active'
    };
}

function enrichEvent(evt) {
    const cap = Math.max(1, Number(evt.capacity) || 100);
    const regUsers = Array.isArray(evt.registeredUsers) ? evt.registeredUsers : [];
    const registeredCount = regUsers.length;
    const spotsLeft = Math.max(0, cap - registeredCount);
    const isFull = registeredCount >= cap;
    return {
        ...evt,
        capacity: cap,
        registeredUsers: regUsers,
        registeredCount,
        spotsLeft,
        isFull
    };
}

/* ===========================
   ROOMS, PERSONAL STUDY PODS & BOOKINGS
   =========================== */

router.get('/rooms', async (req, res) => {
    try {
        const date = String(req.query.date || new Date().toISOString().split('T')[0]).trim();
        const [rooms, allBookings] = await Promise.all([
            ensureSeededCollection('rooms', SEED_BOOKABLE_ROOMS),
            getAllBookings()
        ]);

        const enriched = rooms
            .map((room) => {
                const roomBookings = allBookings.filter((b) =>
                    b.roomId === room.id && b.date === date && b.status === 'confirmed'
                );
                const info = computeRoomSlots(room, roomBookings);
                return {
                    ...room,
                    openTime: room.openTime || '08:00',
                    closeTime: room.closeTime || '20:00',
                    ...info
                };
            })
            .sort((a, b) => {
                const order = { 'Study Pod': 0, Study: 1, Lab: 2, Event: 3 };
                return (order[a.type] ?? 9) - (order[b.type] ?? 9) || String(a.name).localeCompare(String(b.name));
            });

        res.json({ success: true, date, rooms: enriched });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message, rooms: [] });
    }
});

router.get('/rooms/:id/slots', async (req, res) => {
    try {
        const date = String(req.query.date || new Date().toISOString().split('T')[0]).trim();
        const [rooms, allBookings] = await Promise.all([
            ensureSeededCollection('rooms', SEED_BOOKABLE_ROOMS),
            getAllBookings()
        ]);
        const room = rooms.find((r) => r.id === req.params.id);
        if (!room) return res.status(404).json({ success: false, error: 'Room not found.' });
        const roomBookings = allBookings.filter((b) => b.roomId === room.id && b.date === date && b.status === 'confirmed');
        const info = computeRoomSlots(room, roomBookings);
        res.json({ success: true, room, date, ...info });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message, slots: [] });
    }
});

router.get('/bookings/mine', requireAuth, async (req, res) => {
    try {
        const all = await getAllBookings();
        const mine = all
            .filter((b) => b.userId === req.user.uid && b.status === 'confirmed')
            .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.startTime || '').localeCompare(String(b.startTime || '')));
        res.json({ success: true, bookings: mine });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message, bookings: [] });
    }
});

router.post('/bookings', requireAuth, async (req, res) => {
    try {
        const roomId = String(req.body?.roomId || '').trim();
        const date = String(req.body?.date || '').trim();
        const startTime = String(req.body?.startTime || '').trim();
        const endTime = String(req.body?.endTime || '').trim();
        const purpose = String(req.body?.purpose || '').trim();

        if (!roomId || !date || !startTime || !endTime || !purpose) {
            return res.status(400).json({ success: false, error: 'Please complete all booking fields.' });
        }
        const reqStart = toMinutes(startTime);
        const reqEnd = toMinutes(endTime);
        if (reqStart >= reqEnd) {
            return res.status(400).json({ success: false, error: 'End time must be after start time.' });
        }

        const [rooms, allBookings] = await Promise.all([
            ensureSeededCollection('rooms', SEED_BOOKABLE_ROOMS),
            getAllBookings()
        ]);
        const room = rooms.find((r) => r.id === roomId);
        if (!room) return res.status(404).json({ success: false, error: 'Selected room or study pod not found.' });

        const openMin = toMinutes(room.openTime || '08:00');
        const closeMin = toMinutes(room.closeTime || '20:00');
        if (reqStart < openMin || reqEnd > closeMin) {
            return res.status(400).json({
                success: false,
                error: `${room.name} is accessible between ${room.openTime || '08:00'} and ${room.closeTime || '20:00'}.`
            });
        }

        const conflict = allBookings.find((b) => {
            if (b.roomId !== roomId || b.date !== date || b.status !== 'confirmed') return false;
            const bs = toMinutes(b.startTime);
            const be = toMinutes(b.endTime);
            return (reqStart >= bs && reqStart < be) || (reqEnd > bs && reqEnd <= be) || (reqStart <= bs && reqEnd >= be);
        });
        if (conflict) {
            return res.status(409).json({
                success: false,
                error: `This time slot is already booked (${conflict.startTime} – ${conflict.endTime}). Please pick another slot or date.`
            });
        }

        const id = `bkg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const record = {
            id,
            roomId: room.id,
            roomName: room.name,
            roomType: room.type,
            date,
            startTime,
            endTime,
            purpose,
            userId: req.user.uid,
            userName: req.user.name || req.user.email || 'Student',
            userEmail: req.user.email || '',
            status: 'confirmed',
            createdAt: new Date().toISOString()
        };

        if (isAdminConfigured && db) {
            await db.collection('bookings').doc(id).set(record);
        } else {
            const local = readLocal();
            local.bookings = [...(local.bookings || []), record];
            writeLocal(local);
        }

        res.status(201).json({ success: true, bookingId: id, booking: record });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.delete('/bookings/:id', requireAuth, async (req, res) => {
    try {
        const id = req.params.id;
        if (isAdminConfigured && db) {
            const ref = db.collection('bookings').doc(id);
            const snap = await ref.get();
            if (!snap.exists) return res.status(404).json({ success: false, error: 'Booking not found.' });
            const data = snap.data();
            if (data.userId !== req.user.uid && !['admin', 'registrar'].includes(req.user.role)) {
                return res.status(403).json({ success: false, error: 'You can only cancel your own bookings.' });
            }
            await ref.set({ status: 'cancelled', updatedAt: new Date().toISOString() }, { merge: true });
            return res.json({ success: true });
        }

        const local = readLocal();
        const item = (local.bookings || []).find((b) => b.id === id);
        if (!item) return res.status(404).json({ success: false, error: 'Booking not found.' });
        if (item.userId !== req.user.uid && !['admin', 'registrar'].includes(req.user.role)) {
            return res.status(403).json({ success: false, error: 'You can only cancel your own bookings.' });
        }
        item.status = 'cancelled';
        item.updatedAt = new Date().toISOString();
        writeLocal(local);
        return res.json({ success: true });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

/* ===========================
   CLUBS & SOCIETIES
   =========================== */

router.get('/clubs', async (req, res) => {
    try {
        const raw = await ensureSeededCollection('clubs', SEED_CLUBS);
        const clubs = raw.map(enrichClub).sort((a, b) => String(a.name).localeCompare(String(b.name)));
        res.json({ success: true, clubs });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message, clubs: [] });
    }
});

router.post('/clubs', requireAuth, async (req, res) => {
    try {
        const data = req.body || {};
        if (!data.name || !data.description) {
            return res.status(400).json({ success: false, error: 'Club name and description are required.' });
        }
        const id = `club-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const capacity = Math.max(5, parseInt(data.capacity, 10) || 30);
        const record = {
            id,
            name: String(data.name).trim(),
            description: String(data.description).trim(),
            category: String(data.category || 'social').trim(),
            meetingDay: String(data.meetingDay || 'Wednesday').trim(),
            meetingTime: String(data.meetingTime || '4:00 PM – 5:30 PM').trim(),
            meetingLocation: String(data.meetingLocation || 'Student Center').trim(),
            capacity,
            contactEmail: String(data.contactEmail || req.user.email || '').trim(),
            contactPhone: String(data.contactPhone || '').trim(),
            requirements: String(data.requirements || '').trim(),
            imageUrl: String(data.imageUrl || 'assets/images/feature-community.jpg').trim(),
            openEnrollment: data.openEnrollment !== false,
            createdBy: req.user.uid,
            createdByName: req.user.name || req.user.email || 'Student',
            members: [{
                userId: req.user.uid,
                userName: req.user.name || req.user.email || 'Student',
                role: 'President',
                joinedAt: new Date().toISOString()
            }],
            memberCount: 1,
            status: 'active',
            createdAt: new Date().toISOString()
        };

        if (isAdminConfigured && db) {
            await db.collection('clubs').doc(id).set(record);
        } else {
            const local = readLocal();
            local.clubs = [record, ...(local.clubs || [])];
            writeLocal(local);
        }
        res.status(201).json({ success: true, clubId: id, club: enrichClub(record) });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/clubs/:id/join', requireAuth, async (req, res) => {
    try {
        const clubId = req.params.id;
        const clubs = await ensureSeededCollection('clubs', SEED_CLUBS);
        const club = clubs.find((c) => c.id === clubId);
        if (!club) return res.status(404).json({ success: false, error: 'Club not found.' });

        const members = Array.isArray(club.members) ? [...club.members] : [];
        if (members.some((m) => m.userId === req.user.uid)) {
            return res.status(409).json({ success: false, error: 'You are already a member of this club.' });
        }
        const cap = Math.max(1, Number(club.capacity) || 30);
        if (members.length >= cap) {
            return res.status(409).json({ success: false, error: 'This club is currently full. Please check back later or explore another society.' });
        }

        // Open SVU clubs enroll immediately; private student clubs use approval requests
        if (club.openEnrollment === false) {
            const reqId = `creq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            const jReq = {
                id: reqId,
                clubId,
                clubName: club.name,
                userId: req.user.uid,
                userName: req.user.name || req.user.email || 'Student',
                message: String(req.body?.message || '').trim(),
                status: 'pending',
                createdAt: new Date().toISOString()
            };
            if (isAdminConfigured && db) {
                await db.collection('club_join_requests').doc(reqId).set(jReq);
            } else {
                const local = readLocal();
                local.clubJoinRequests = [...(local.clubJoinRequests || []), jReq];
                writeLocal(local);
            }
            return res.json({ success: true, mode: 'request', message: `Join request sent to ${club.name}.` });
        }

        members.push({
            userId: req.user.uid,
            userName: req.user.name || req.user.email || 'Student',
            role: 'Member',
            joinedAt: new Date().toISOString()
        });
        const newStatus = members.length >= cap ? 'full' : 'active';

        if (isAdminConfigured && db) {
            await db.collection('clubs').doc(clubId).set({
                members,
                memberCount: members.length,
                status: newStatus,
                updatedAt: new Date().toISOString()
            }, { merge: true });
        } else {
            const local = readLocal();
            const target = (local.clubs || []).find((c) => c.id === clubId);
            if (target) {
                target.members = members;
                target.memberCount = members.length;
                target.status = newStatus;
                writeLocal(local);
            }
        }
        res.json({ success: true, mode: 'joined', message: `Welcome to ${club.name}!` });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/clubs/:id/leave', requireAuth, async (req, res) => {
    try {
        const clubId = req.params.id;
        const clubs = await ensureSeededCollection('clubs', SEED_CLUBS);
        const club = clubs.find((c) => c.id === clubId);
        if (!club) return res.status(404).json({ success: false, error: 'Club not found.' });

        const members = (Array.isArray(club.members) ? club.members : []).filter((m) => m.userId !== req.user.uid);
        const cap = Math.max(1, Number(club.capacity) || 30);
        const newStatus = members.length >= cap ? 'full' : 'active';

        if (isAdminConfigured && db) {
            await db.collection('clubs').doc(clubId).set({
                members,
                memberCount: members.length,
                status: newStatus,
                updatedAt: new Date().toISOString()
            }, { merge: true });
        } else {
            const local = readLocal();
            const target = (local.clubs || []).find((c) => c.id === clubId);
            if (target) {
                target.members = members;
                target.memberCount = members.length;
                target.status = newStatus;
                writeLocal(local);
            }
        }
        res.json({ success: true, message: `You have left ${club.name}.` });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/clubs/requests/mine', requireAuth, async (req, res) => {
    try {
        let requests = [];
        if (isAdminConfigured && db) {
            const snap = await db.collection('club_join_requests').where('userId', '==', req.user.uid).get();
            requests = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        } else {
            const local = readLocal();
            requests = (local.clubJoinRequests || []).filter((r) => r.userId === req.user.uid);
        }
        res.json({ success: true, requests: requests.filter((r) => r.status === 'pending') });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message, requests: [] });
    }
});

router.get('/clubs/:id/requests', requireAuth, async (req, res) => {
    try {
        let requests = [];
        if (isAdminConfigured && db) {
            const snap = await db.collection('club_join_requests').where('clubId', '==', req.params.id).get();
            requests = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        } else {
            const local = readLocal();
            requests = (local.clubJoinRequests || []).filter((r) => r.clubId === req.params.id);
        }
        res.json({ success: true, requests: requests.filter((r) => r.status === 'pending') });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message, requests: [] });
    }
});

router.delete('/clubs/:id', requireAuth, async (req, res) => {
    try {
        const clubId = req.params.id;
        const clubs = await ensureSeededCollection('clubs', SEED_CLUBS);
        const club = clubs.find((c) => c.id === clubId);
        if (!club) return res.status(404).json({ success: false, error: 'Club not found.' });
        if (club.createdBy !== req.user.uid && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, error: 'You do not have permission to delete this club.' });
        }
        if (isAdminConfigured && db) {
            await db.collection('clubs').doc(clubId).delete();
        } else {
            const local = readLocal();
            local.clubs = (local.clubs || []).filter((c) => c.id !== clubId);
            writeLocal(local);
        }
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ===========================
   CAMPUS EVENTS
   =========================== */

router.get('/events', async (req, res) => {
    try {
        const raw = await ensureSeededCollection('events', SEED_EVENTS);
        const events = raw.map(enrichEvent).sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
        res.json({ success: true, events });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message, events: [] });
    }
});

router.post('/events/:id/register', requireAuth, async (req, res) => {
    try {
        const eventId = req.params.id;
        const events = await ensureSeededCollection('events', SEED_EVENTS);
        const evt = events.find((e) => e.id === eventId);
        if (!evt) return res.status(404).json({ success: false, error: 'Event not found.' });

        const regUsers = Array.isArray(evt.registeredUsers) ? [...evt.registeredUsers] : [];
        if (regUsers.includes(req.user.uid)) {
            return res.json({ success: true, alreadyRegistered: true, message: 'You are already registered for this event.' });
        }
        const cap = Math.max(1, Number(evt.capacity) || 100);
        if (regUsers.length >= cap) {
            return res.status(409).json({ success: false, error: 'This event is fully booked. No seats remain.' });
        }

        regUsers.push(req.user.uid);
        if (isAdminConfigured && db) {
            await db.collection('events').doc(eventId).set({
                registeredUsers: regUsers,
                updatedAt: new Date().toISOString()
            }, { merge: true });
        } else {
            const local = readLocal();
            const target = (local.events || []).find((e) => e.id === eventId);
            if (target) {
                target.registeredUsers = regUsers;
                writeLocal(local);
            }
        }
        res.json({ success: true, message: `You are registered for ${evt.title}!` });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/events/:id/unregister', requireAuth, async (req, res) => {
    try {
        const eventId = req.params.id;
        const events = await ensureSeededCollection('events', SEED_EVENTS);
        const evt = events.find((e) => e.id === eventId);
        if (!evt) return res.status(404).json({ success: false, error: 'Event not found.' });

        const regUsers = (Array.isArray(evt.registeredUsers) ? evt.registeredUsers : []).filter((u) => u !== req.user.uid);
        if (isAdminConfigured && db) {
            await db.collection('events').doc(eventId).set({
                registeredUsers: regUsers,
                updatedAt: new Date().toISOString()
            }, { merge: true });
        } else {
            const local = readLocal();
            const target = (local.events || []).find((e) => e.id === eventId);
            if (target) {
                target.registeredUsers = regUsers;
                writeLocal(local);
            }
        }
        res.json({ success: true, message: 'Registration cancelled.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
