/* ===========================
   FACULTY-TO-STUDENT CLASS MESSAGING API
   - General Class Broadcast (all students enrolled in a course)
   - Personalized Direct Message (single student in a class)
   - Optional SMTP email delivery + Student Portal live inbox
   =========================== */

const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const {
    CURRENT_SEMESTER,
    getCourses,
    listLecturers,
    listAllStudents,
    ensureStudentInitialized,
    createClassMessage,
    listClassMessages,
    markClassMessageRead
} = require('../services/data-store');
const { sendClassMessageEmail } = require('../services/mailer');

const router = express.Router();

/* ---- FACULTY: Sent messages log ---- */
router.get('/faculty', ...requireRole('faculty', 'admin', 'registrar'), async (req, res) => {
    try {
        const isOverseer = req.user.role === 'admin' || req.user.role === 'registrar';
        const messages = await listClassMessages(
            isOverseer ? {} : { senderUid: req.user.uid, senderEmail: req.user.email }
        );
        res.json({ success: true, messages });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- FACULTY: Send class broadcast OR personalized direct message ---- */
router.post('/faculty', ...requireRole('faculty', 'admin', 'registrar'), async (req, res) => {
    try {
        const courseId = String(req.body?.courseId || '').trim();
        const targetType = req.body?.targetType === 'direct' ? 'direct' : 'class';
        const recipientUid = String(req.body?.recipientUid || '').trim();
        const subject = String(req.body?.subject || '').trim();
        const body = String(req.body?.body || '').trim();
        const sendEmail = req.body?.sendEmail !== false;

        if (!courseId || !subject || !body) {
            return res.status(400).json({ success: false, error: 'Course, subject, and message body are required.' });
        }

        const [courses, students, lecturers] = await Promise.all([
            getCourses(),
            listAllStudents(),
            listLecturers()
        ]);

        const course = courses.find((c) => c.id === courseId);
        if (!course) {
            return res.status(404).json({ success: false, error: 'Selected course not found.' });
        }

        const myEmail = String(req.user.email || '').trim().toLowerCase();
        const lecturerProfile = lecturers.find((l) =>
            (l.uid && l.uid === req.user.uid) ||
            (myEmail && String(l.email || '').toLowerCase() === myEmail)
        ) || null;

        const senderName = lecturerProfile?.name || req.user.name || myEmail || 'Faculty Member';
        const senderStaffNumber = lecturerProfile?.staffNumber || '';

        let recipients = [];
        if (targetType === 'direct') {
            if (!recipientUid) {
                return res.status(400).json({ success: false, error: 'Please select a student for a personalized message.' });
            }
            const target = students.find((s) => s.uid === recipientUid || s.profile?.studentId === recipientUid);
            if (!target) {
                return res.status(404).json({ success: false, error: 'Selected student not found.' });
            }
            recipients = [target];
        } else {
            recipients = students.filter((s) => (s.registeredCourseIds || []).includes(course.id));
            if (recipients.length === 0) {
                return res.status(400).json({
                    success: false,
                    error: `No students are currently registered for ${course.code}. Once students register for this class, you can send announcements to the whole class.`
                });
            }
        }

        let emailedCount = 0;
        if (sendEmail) {
            for (const s of recipients) {
                const emailTo = s.profile?.personalEmail || s.profile?.email || '';
                if (!emailTo) continue;
                // eslint-disable-next-line no-await-in-loop
                const er = await sendClassMessageEmail({
                    to: emailTo,
                    studentName: s.profile?.name || 'Student',
                    lecturerName: senderName,
                    lecturerStaffNumber: senderStaffNumber,
                    courseCode: course.code,
                    courseTitle: course.title,
                    targetType,
                    subject,
                    body
                });
                if (er.sent) emailedCount += 1;
            }
        }

        const saved = await createClassMessage({
            courseId: course.id,
            courseCode: course.code,
            courseTitle: course.title,
            semester: course.semester || CURRENT_SEMESTER,
            targetType,
            senderUid: req.user.uid,
            senderName,
            senderEmail: myEmail,
            senderStaffNumber,
            recipientUids: recipients.map((s) => s.uid || s.profile?.uid).filter(Boolean),
            recipientNames: recipients.map((s) => s.profile?.name || 'Student'),
            recipientCount: recipients.length,
            subject,
            body,
            emailedCount
        });

        res.status(201).json({
            success: true,
            message: targetType === 'direct'
                ? `Personal message sent to ${recipients[0].profile?.name || 'student'}${emailedCount ? ' (email delivered)' : ''}.`
                : `Announcement sent to ${recipients.length} student${recipients.length === 1 ? '' : 's'} enrolled in ${course.code}${emailedCount ? ` (${emailedCount} emailed)` : ''}.`,
            data: saved,
            recipientCount: recipients.length,
            emailedCount
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- STUDENT: Inbox messages for enrolled classes + direct personal messages ---- */
router.get('/student', requireAuth, async (req, res) => {
    try {
        const record = await ensureStudentInitialized(req.user);
        const uid = req.user.uid;
        const enrolledSet = new Set(record.registeredCourseIds || []);
        const all = await listClassMessages();

        const mine = all
            .filter((m) => (m.recipientUids || []).includes(uid) || (m.targetType === 'class' && enrolledSet.has(m.courseId)))
            .map((m) => ({
                ...m,
                isRead: Array.isArray(m.readBy) && m.readBy.includes(uid)
            }));

        const unreadCount = mine.filter((m) => !m.isRead).length;
        res.json({ success: true, messages: mine, unreadCount });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- STUDENT: Mark message as read ---- */
router.post('/:id/read', requireAuth, async (req, res) => {
    try {
        const updated = await markClassMessageRead(req.params.id, req.user.uid);
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Message not found.' });
        }
        res.json({ success: true, message: 'Marked as read.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
