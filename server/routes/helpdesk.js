/* ===========================
   HELPDESK TICKETING API ROUTES
   Express + Firestore / Local JSON Store
   =========================== */

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { STAFF_ROLES } = require('../config/roles');
const {
    listTickets,
    createTicket,
    addTicketReply,
    updateTicket
} = require('../services/data-store');

const router = express.Router();

router.get('/tickets', requireAuth, async (req, res) => {
    try {
        const includeAll = req.query.scope === 'all' && STAFF_ROLES.includes(req.user.role);
        const tickets = await listTickets({ uid: req.user.uid, includeAll });
        res.json({ success: true, tickets });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/tickets', requireAuth, async (req, res) => {
    try {
        const subject = String(req.body?.subject || '').trim();
        const description = String(req.body?.description || '').trim();
        const category = String(req.body?.category || 'IT Support').trim();
        const priority = String(req.body?.priority || 'normal').trim();

        if (subject.length < 3) {
            return res.status(400).json({ success: false, error: 'Please provide a ticket subject (at least 3 characters).' });
        }
        if (description.length < 5) {
            return res.status(400).json({ success: false, error: 'Please describe your issue (at least 5 characters).' });
        }

        const ticket = await createTicket(req.user, { category, priority, subject, description });
        res.status(201).json({
            success: true,
            message: `Support ticket ${ticket.ticketNo} submitted.`,
            ticket
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/tickets/:id/reply', requireAuth, async (req, res) => {
    try {
        const message = String(req.body?.message || '').trim();
        if (!message) {
            return res.status(400).json({ success: false, error: 'Reply message cannot be empty.' });
        }

        const authorRole = req.user.role || 'student';
        if (!STAFF_ROLES.includes(authorRole)) {
            const mine = await listTickets({ uid: req.user.uid });
            if (!mine.some((t) => t.id === req.params.id)) {
                return res.status(403).json({ success: false, error: 'You can only reply to your own tickets.' });
            }
        }
        const updated = await addTicketReply(req.params.id, {
            authorName: req.user.name || req.user.email?.split('@')[0] || 'User',
            authorEmail: req.user.email || '',
            authorRole,
            message
        });

        if (!updated) {
            return res.status(404).json({ success: false, error: 'Ticket not found.' });
        }

        res.json({ success: true, message: 'Reply posted.', ticket: updated });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.patch('/tickets/:id', requireAuth, async (req, res) => {
    try {
        if (!STAFF_ROLES.includes(req.user.role)) {
            return res.status(403).json({ success: false, error: 'Only staff can update ticket status.' });
        }
        const { status, resolutionNote } = req.body || {};
        const updated = await updateTicket(
            req.params.id,
            { status, resolutionNote },
            req.user.email || req.user.name || 'staff'
        );

        if (!updated) {
            return res.status(404).json({ success: false, error: 'Ticket not found.' });
        }

        res.json({ success: true, message: 'Ticket updated.', ticket: updated });
    } catch (error) {
        const code = error.message === 'Invalid ticket status.' ? 400 : 500;
        res.status(code).json({ success: false, error: error.message });
    }
});

module.exports = router;
