/* ===========================
   EDUSPHERE EXPRESS BACKEND SERVER
   Savannah Valley University — Full-Stack Platform
   =========================== */

require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

const { isAdminConfigured } = require('./config/firebase-admin');
const academicsRoutes = require('./routes/academics');
const financeRoutes = require('./routes/finance');
const profileRoutes = require('./routes/profile');
const helpdeskRoutes = require('./routes/helpdesk');
const adminRoutes = require('./routes/admin');
const usersRoutes = require('./routes/users');
const registrationsRoutes = require('./routes/registrations');
const catalogRoutes = require('./routes/catalog');
const requestsRoutes = require('./routes/requests');
const messagesRoutes = require('./routes/messages');
const campusLifeRoutes = require('./routes/campus-life');

const app = express();
const PORT = process.env.PORT || 8000;
const CLIENT_DIR = path.join(__dirname, '..', 'client');

// Middleware
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Security: block direct browser access to server internals & secrets
app.use(['/server', '/.env', '/.git', '/node_modules'], (req, res) => {
    res.status(403).json({ error: 'Forbidden' });
});

// API Routes
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        service: 'EduSphere Backend API',
        university: 'Savannah Valley University',
        storage: isAdminConfigured ? 'firestore' : 'local-json',
        currency: 'KES',
        gpaScale: '4.0',
        timestamp: new Date().toISOString()
    });
});

// Public Firebase Web Client config served from local .env (no hardcoded keys in tracked source)
app.get('/api/config/firebase', (_req, res) => {
    const config = {
        apiKey: process.env.FIREBASE_WEB_API_KEY || '',
        authDomain: process.env.FIREBASE_WEB_AUTH_DOMAIN || '',
        projectId: process.env.FIREBASE_WEB_PROJECT_ID || '',
        storageBucket: process.env.FIREBASE_WEB_STORAGE_BUCKET || '',
        messagingSenderId: process.env.FIREBASE_WEB_MESSAGING_SENDER_ID || '',
        appId: process.env.FIREBASE_WEB_APP_ID || ''
    };
    const configured = Boolean(
        config.apiKey &&
        config.authDomain &&
        config.projectId &&
        !/^(YOUR_|your-)/i.test(config.apiKey)
    );
    res.json({
        success: true,
        configured,
        config: configured ? config : null
    });
});

app.use('/api/academics', academicsRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/helpdesk', helpdeskRoutes);
app.use('/api/registrations', registrationsRoutes);
app.use('/api/catalog', catalogRoutes);
app.use('/api/requests', requestsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/campus-life', campusLifeRoutes);
app.use('/api/admin/users', usersRoutes);
app.use('/api/admin', adminRoutes);

// Serve static frontend assets (no stale browser cache for HTML/JS/CSS)
app.use(express.static(CLIENT_DIR, {
    extensions: ['html'],
    setHeaders: (res, filePath) => {
        if (/\.(html|js|css)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'no-store');
        }
    }
}));

// SPA fallback (non-API routes serve index.html)
app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
        return res.status(404).json({ success: false, error: 'API endpoint not found' });
    }
    res.sendFile(path.join(CLIENT_DIR, 'index.html'));
});

app.listen(PORT, () => {
    console.log('');
    console.log('====================================================');
    console.log('  Savannah Valley University — Powered by EduSphere');
    console.log(`  Server running at: http://localhost:${PORT}`);
    console.log(`  Data store: ${isAdminConfigured ? 'Firebase Firestore (Admin SDK)' : 'Local JSON Store (server/data/db.json)'}`);
    console.log('  Currency: KES | Grading: Standard 4.0 GPA');
    console.log('====================================================');
    console.log('');
});
