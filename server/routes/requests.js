/* ===========================
   CROSS-DEPARTMENT EMAIL & DOCUMENT REQUESTS API
   - Finance:   Fee Balance Breakdown PDF emailed to student's registration email
   - Registrar: Official Stamped Transcript PDF emailed to student's registration email
   - ICT:       Forgot Password / Account Reset credentials emailed to registration email
   Savannah Valley University — Powered by EduSphere
   =========================== */

const express = require('express');
const crypto = require('crypto');
const { admin, isAdminConfigured } = require('../config/firebase-admin');
const { requireAuth, requireRole } = require('../middleware/auth');
const { generatePassword, buildDefaultStudentPassword } = require('../config/roles');
const {
    FINANCE_CONTACT_INFO,
    getCourses,
    getMandatoryFees,
    listSchools,
    listMajors,
    listFeeStructures,
    listAllStudents,
    getStudentRecord,
    ensureStudentInitialized,
    resolveStudentSchool,
    resolvePersonalEmailForUser,
    findRegistrationByIdentifier,
    updateRegistration,
    createServiceRequest,
    listServiceRequests,
    getServiceRequestById,
    updateServiceRequest
} = require('../services/data-store');
const {
    isMailerConfigured,
    sendFeeBalanceEmail,
    sendOfficialTranscriptEmail,
    sendPasswordResetCredentialsEmail
} = require('../services/mailer');
const { buildFeeBreakdown, evaluateFinancialClearance } = require('./academics');
const { calculateTermGPA, enrichCourseWithPoints, getAcademicStanding } = require('../utils/gpa');
const { generateFeeBalancePdf, generateOfficialTranscriptPdf } = require('../utils/pdf-generator');

const router = express.Router();

async function buildStudentFeePayload(uid) {
    const [allCourses, mandatoryFees, feeStructures, schools, majors, record] = await Promise.all([
        getCourses(),
        getMandatoryFees(),
        listFeeStructures(),
        listSchools(),
        listMajors(),
        getStudentRecord(uid)
    ]);

    if (!record) {
        return null;
    }

    const registeredIds = new Set(record.registeredCourseIds || []);
    const registeredCourses = allCourses.filter((c) => registeredIds.has(c.id));
    const studentSchool = resolveStudentSchool(record.profile || {}, schools, majors);
    const studentSchoolId = studentSchool?.id || '';
    const schoolFeeStructure = feeStructures.find(
        (f) => f.scope === 'school' && String(f.schoolId || '').toLowerCase() === studentSchoolId
    ) || null;
    const summary = buildFeeBreakdown(registeredCourses, mandatoryFees, record.payments, {
        feeStructures,
        studentSchoolId
    });
    const clearance = evaluateFinancialClearance(record, summary, schoolFeeStructure);
    const payments = (record.payments || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    return {
        record,
        student: record.profile || {},
        studentSchool,
        clearance,
        financeContacts: FINANCE_CONTACT_INFO,
        ...summary,
        payments,
        generatedAt: new Date().toISOString()
    };
}

async function buildStudentTranscriptPayload(uid) {
    const record = await getStudentRecord(uid);
    if (!record) return null;

    const rawTerms = Array.isArray(record.transcriptTerms) ? record.transcriptTerms : [];
    const terms = rawTerms.map((term) => {
        const courses = (term.courses || []).map((c) => enrichCourseWithPoints(c));
        const calc = calculateTermGPA(courses);
        return {
            semester: term.semester,
            courses,
            termGPA: calc.gpa,
            termCredits: calc.credits,
            qualityPoints: calc.qualityPoints
        };
    });

    const allCourses = terms.flatMap((t) => t.courses || []);
    const cumulative = calculateTermGPA(allCourses);
    const standing = getAcademicStanding(cumulative.gpa, cumulative.credits);
    const verificationCode = `SVU-TR-${crypto.createHash('sha1').update(`${uid}-${record.profile?.studentId || ''}`).digest('hex').slice(0, 8).toUpperCase()}`;

    return {
        record,
        student: record.profile || {},
        terms,
        cgpa: cumulative.gpa,
        totalCredits: cumulative.credits,
        qualityPoints: cumulative.qualityPoints,
        totalQualityPoints: cumulative.qualityPoints,
        standing,
        verificationCode,
        generatedAt: new Date().toISOString()
    };
}

/* ---- STUDENT / AUTHENTICATED: View my own requests & resolved personal email ---- */
router.get('/mine', requireAuth, async (req, res) => {
    try {
        const [requests, resolved] = await Promise.all([
            listServiceRequests({ uid: req.user.uid }),
            resolvePersonalEmailForUser({
                uid: req.user.uid,
                schoolEmail: req.user.email || '',
                fallbackEmail: ''
            })
        ]);
        res.json({
            success: true,
            personalEmail: resolved.recipientEmail || '',
            requests
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- STUDENT: Request Fee Balance Breakdown PDF (emailed by Finance) ---- */
router.post('/fee-statement', requireAuth, async (req, res) => {
    try {
        const note = String(req.body?.note || '').trim();
        const record = await ensureStudentInitialized(req.user);
        const resolved = await resolvePersonalEmailForUser({
            uid: req.user.uid,
            schoolEmail: req.user.email || '',
            studentId: record?.profile?.studentId || '',
            fallbackEmail: req.user.email || ''
        });

        const existingPending = (await listServiceRequests({
            uid: req.user.uid,
            type: 'fee_statement',
            status: 'pending'
        }))[0];

        if (existingPending) {
            return res.json({
                success: true,
                alreadyPending: true,
                message: `Your Fee Balance PDF request (${existingPending.referenceNo}) is already with Student Finance.`,
                request: existingPending
            });
        }

        const request = await createServiceRequest({
            type: 'fee_statement',
            uid: req.user.uid,
            studentId: record?.profile?.studentId || '',
            fullName: record?.profile?.name || req.user.name || 'Student',
            role: req.user.role || 'student',
            program: record?.profile?.program || '',
            schoolEmail: req.user.email || '',
            personalEmail: resolved.recipientEmail || req.user.email || '',
            note: note || 'Requested official Fee Balance Breakdown PDF via Student Portal.'
        });

        res.status(201).json({
            success: true,
            message: `Fee Balance PDF request (${request.referenceNo}) sent to Student Finance. Once approved, the PDF will be emailed to ${request.personalEmail}.`,
            request
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- STUDENT: Request Official Transcript PDF (emailed by Registrar) ---- */
router.post('/official-transcript', requireAuth, async (req, res) => {
    try {
        const note = String(req.body?.note || '').trim();
        const record = await ensureStudentInitialized(req.user);
        const resolved = await resolvePersonalEmailForUser({
            uid: req.user.uid,
            schoolEmail: req.user.email || '',
            studentId: record?.profile?.studentId || '',
            fallbackEmail: req.user.email || ''
        });

        const existingPending = (await listServiceRequests({
            uid: req.user.uid,
            type: 'official_transcript',
            status: 'pending'
        }))[0];

        if (existingPending) {
            return res.json({
                success: true,
                alreadyPending: true,
                message: `Your Official Transcript request (${existingPending.referenceNo}) is already pending with the Office of the Registrar.`,
                request: existingPending
            });
        }

        const request = await createServiceRequest({
            type: 'official_transcript',
            uid: req.user.uid,
            studentId: record?.profile?.studentId || '',
            fullName: record?.profile?.name || req.user.name || 'Student',
            role: req.user.role || 'student',
            program: record?.profile?.program || '',
            schoolEmail: req.user.email || '',
            personalEmail: resolved.recipientEmail || req.user.email || '',
            note: note || 'Requested Official Signed & Sealed Academic Transcript PDF.'
        });

        res.status(201).json({
            success: true,
            message: `Official Transcript request (${request.referenceNo}) sent to the Office of the Registrar. Once issued, the signed PDF will be emailed to ${request.personalEmail}.`,
            request
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- PUBLIC: Forgot Password / Account Reset Request → routed to ICT ---- */
router.post('/password-reset', async (req, res) => {
    try {
        const identifier = String(req.body?.identifier || req.body?.email || '').trim();
        const suppliedPersonal = String(req.body?.personalEmail || '').trim().toLowerCase();
        const note = String(req.body?.note || '').trim();

        if (!identifier) {
            return res.status(400).json({
                success: false,
                error: 'Please enter your @svu.ac.ke university email or Student Registration Number.'
            });
        }

        let matchedUid = '';
        let matchedSchoolEmail = '';
        let matchedStudentId = '';
        let matchedName = '';
        let matchedRole = 'student';
        let matchedProgram = '';
        let matchedPersonal = suppliedPersonal;

        // 1. Check registrations
        const reg = await findRegistrationByIdentifier(identifier);
        if (reg) {
            matchedUid = reg.issuedUid || '';
            matchedSchoolEmail = reg.schoolEmail || '';
            matchedStudentId = reg.studentId || '';
            matchedName = reg.fullName || '';
            matchedRole = reg.role || 'student';
            matchedProgram = reg.program || reg.department || '';
            if (!matchedPersonal && reg.personalEmail) matchedPersonal = reg.personalEmail;
        }

        // 2. Check student records if still missing
        if (!matchedUid || !matchedSchoolEmail) {
            const students = await listAllStudents();
            const lower = identifier.toLowerCase();
            const stu = students.find((s) =>
                String(s.profile?.email || '').toLowerCase() === lower ||
                String(s.profile?.studentId || '').toLowerCase() === lower ||
                String(s.profile?.personalEmail || '').toLowerCase() === lower
            );
            if (stu) {
                matchedUid = matchedUid || stu.uid || '';
                matchedSchoolEmail = matchedSchoolEmail || stu.profile?.email || '';
                matchedStudentId = matchedStudentId || stu.profile?.studentId || '';
                matchedName = matchedName || stu.profile?.name || '';
                matchedProgram = matchedProgram || stu.profile?.program || '';
                if (!matchedPersonal && stu.profile?.personalEmail) matchedPersonal = stu.profile.personalEmail;
            }
        }

        // 3. Check Firebase Auth by email if available
        if (isAdminConfigured && (!matchedUid || !matchedSchoolEmail) && identifier.includes('@')) {
            try {
                const userRec = await admin.auth().getUserByEmail(identifier.toLowerCase());
                matchedUid = matchedUid || userRec.uid;
                matchedSchoolEmail = matchedSchoolEmail || userRec.email || '';
                matchedName = matchedName || userRec.displayName || '';
                matchedRole = userRec.customClaims?.role || matchedRole;
            } catch {
                // Keep quiet so account existence isn't leaked
            }
        }

        const request = await createServiceRequest({
            type: 'password_reset',
            uid: matchedUid,
            studentId: matchedStudentId || (/^\d{8,}$/.test(identifier) ? identifier : ''),
            fullName: matchedName || identifier,
            role: matchedRole,
            program: matchedProgram,
            schoolEmail: matchedSchoolEmail || (identifier.includes('@svu.ac.ke') ? identifier.toLowerCase() : ''),
            personalEmail: matchedPersonal || '',
            note: note || `Password reset requested via Portal Login for "${identifier}".`
        });

        res.status(201).json({
            success: true,
            message: `Password reset request (${request.referenceNo}) submitted to ICT & Digital Services. Once verified, your updated login credentials will be sent to your registered personal email address.`,
            referenceNo: request.referenceNo
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- STAFF: List incoming departmental requests ---- */
router.get('/', ...requireRole('admin', 'finance', 'registrar', 'ict'), async (req, res) => {
    try {
        const callerRole = req.user.role;
        const requestedDept = req.query.department ? String(req.query.department).toLowerCase() : 'all';
        const status = req.query.status ? String(req.query.status).toLowerCase() : 'all';

        const department = callerRole === 'admin' ? requestedDept : callerRole;
        const requests = await listServiceRequests({ department, status });

        res.json({
            success: true,
            smtpConfigured: isMailerConfigured(),
            department,
            requests
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- FINANCE: Fulfill Fee Balance Request & email PDF ---- */
router.post('/:id/send-fee-statement', ...requireRole('admin', 'finance'), async (req, res) => {
    try {
        const srq = await getServiceRequestById(req.params.id);
        if (!srq || srq.type !== 'fee_statement') {
            return res.status(404).json({ success: false, error: 'Fee statement request not found.' });
        }

        const feePayload = await buildStudentFeePayload(srq.uid);
        if (!feePayload) {
            return res.status(404).json({ success: false, error: 'Student financial record not found.' });
        }

        const resolved = await resolvePersonalEmailForUser({
            uid: srq.uid,
            schoolEmail: srq.schoolEmail,
            studentId: srq.studentId,
            fallbackEmail: srq.personalEmail || srq.schoolEmail
        });
        const recipientEmail = String(req.body?.overrideEmail || resolved.recipientEmail || srq.personalEmail || '').trim().toLowerCase();
        const financeNote = String(req.body?.note || '').trim();

        const pdfBuffer = generateFeeBalancePdf(feePayload);
        const emailResult = await sendFeeBalanceEmail({
            recipientEmail,
            student: feePayload.student,
            feeSummary: feePayload,
            pdfBuffer,
            financeNote
        });

        const actor = req.user.email || req.user.name || 'finance';
        const now = new Date().toISOString();
        const updated = await updateServiceRequest(srq.id, {
            status: emailResult.sent ? 'fulfilled' : 'pending',
            emailSentTo: recipientEmail,
            emailStatus: emailResult.sent ? 'sent' : (emailResult.mode === 'failed' ? 'failed' : 'not_configured'),
            emailError: emailResult.sent ? '' : (emailResult.reason || ''),
            fulfilledBy: emailResult.sent ? actor : '',
            fulfilledAt: emailResult.sent ? now : ''
        });

        res.json({
            success: true,
            message: emailResult.sent
                ? `Official Fee Balance PDF emailed to ${recipientEmail}.`
                : `PDF generated, but email was not sent: ${emailResult.reason}`,
            emailResult,
            request: updated
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- FINANCE: Proactively email Fee Balance PDF to any student ---- */
router.post('/direct/fee-statement/:uid', ...requireRole('admin', 'finance'), async (req, res) => {
    try {
        const uid = String(req.params.uid || '').trim();
        const feePayload = await buildStudentFeePayload(uid);
        if (!feePayload) {
            return res.status(404).json({ success: false, error: 'Student record not found.' });
        }

        const resolved = await resolvePersonalEmailForUser({
            uid,
            schoolEmail: feePayload.student.email || '',
            studentId: feePayload.student.studentId || '',
            fallbackEmail: feePayload.student.email || ''
        });
        const recipientEmail = String(req.body?.overrideEmail || resolved.recipientEmail || '').trim().toLowerCase();
        const financeNote = String(req.body?.note || '').trim();

        const pdfBuffer = generateFeeBalancePdf(feePayload);
        const emailResult = await sendFeeBalanceEmail({
            recipientEmail,
            student: feePayload.student,
            feeSummary: feePayload,
            pdfBuffer,
            financeNote
        });

        const actor = req.user.email || req.user.name || 'finance';
        const now = new Date().toISOString();
        const logged = await createServiceRequest({
            type: 'fee_statement',
            uid,
            studentId: feePayload.student.studentId || '',
            fullName: feePayload.student.name || 'Student',
            role: 'student',
            program: feePayload.student.program || '',
            schoolEmail: feePayload.student.email || '',
            personalEmail: recipientEmail,
            note: financeNote || 'Sent directly by the Office of the Finance Director.'
        });
        const updated = await updateServiceRequest(logged.id, {
            status: emailResult.sent ? 'fulfilled' : 'pending',
            emailSentTo: recipientEmail,
            emailStatus: emailResult.sent ? 'sent' : (emailResult.mode === 'failed' ? 'failed' : 'not_configured'),
            emailError: emailResult.sent ? '' : (emailResult.reason || ''),
            fulfilledBy: emailResult.sent ? actor : '',
            fulfilledAt: emailResult.sent ? now : ''
        });

        res.json({
            success: true,
            message: emailResult.sent
                ? `Official Fee Balance PDF emailed directly to ${recipientEmail}.`
                : `Could not send email: ${emailResult.reason}`,
            emailResult,
            request: updated
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- REGISTRAR: Fulfill Official Transcript Request & email stamped PDF ---- */
router.post('/:id/send-official-transcript', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const srq = await getServiceRequestById(req.params.id);
        if (!srq || srq.type !== 'official_transcript') {
            return res.status(404).json({ success: false, error: 'Official transcript request not found.' });
        }

        const transcriptPayload = await buildStudentTranscriptPayload(srq.uid);
        if (!transcriptPayload) {
            return res.status(404).json({ success: false, error: 'Student academic record not found.' });
        }

        const resolved = await resolvePersonalEmailForUser({
            uid: srq.uid,
            schoolEmail: srq.schoolEmail,
            studentId: srq.studentId,
            fallbackEmail: srq.personalEmail || srq.schoolEmail
        });
        const recipientEmail = String(req.body?.overrideEmail || resolved.recipientEmail || srq.personalEmail || '').trim().toLowerCase();
        const registrarNote = String(req.body?.note || '').trim();

        const pdfBuffer = generateOfficialTranscriptPdf(transcriptPayload);
        const emailResult = await sendOfficialTranscriptEmail({
            recipientEmail,
            student: transcriptPayload.student,
            transcriptData: transcriptPayload,
            pdfBuffer,
            registrarNote
        });

        const actor = req.user.email || req.user.name || 'registrar';
        const now = new Date().toISOString();
        const updated = await updateServiceRequest(srq.id, {
            status: emailResult.sent ? 'fulfilled' : 'pending',
            emailSentTo: recipientEmail,
            emailStatus: emailResult.sent ? 'sent' : (emailResult.mode === 'failed' ? 'failed' : 'not_configured'),
            emailError: emailResult.sent ? '' : (emailResult.reason || ''),
            fulfilledBy: emailResult.sent ? actor : '',
            fulfilledAt: emailResult.sent ? now : ''
        });

        res.json({
            success: true,
            message: emailResult.sent
                ? `Official Signed Transcript PDF emailed to ${recipientEmail}.`
                : `PDF generated, but email was not sent: ${emailResult.reason}`,
            emailResult,
            request: updated
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- REGISTRAR: Proactively email Official Transcript PDF to any student ---- */
router.post('/direct/official-transcript/:uid', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const uid = String(req.params.uid || '').trim();
        const transcriptPayload = await buildStudentTranscriptPayload(uid);
        if (!transcriptPayload) {
            return res.status(404).json({ success: false, error: 'Student academic record not found.' });
        }

        const resolved = await resolvePersonalEmailForUser({
            uid,
            schoolEmail: transcriptPayload.student.email || '',
            studentId: transcriptPayload.student.studentId || '',
            fallbackEmail: transcriptPayload.student.email || ''
        });
        const recipientEmail = String(req.body?.overrideEmail || resolved.recipientEmail || '').trim().toLowerCase();
        const registrarNote = String(req.body?.note || '').trim();

        const pdfBuffer = generateOfficialTranscriptPdf(transcriptPayload);
        const emailResult = await sendOfficialTranscriptEmail({
            recipientEmail,
            student: transcriptPayload.student,
            transcriptData: transcriptPayload,
            pdfBuffer,
            registrarNote
        });

        const actor = req.user.email || req.user.name || 'registrar';
        const now = new Date().toISOString();
        const logged = await createServiceRequest({
            type: 'official_transcript',
            uid,
            studentId: transcriptPayload.student.studentId || '',
            fullName: transcriptPayload.student.name || 'Student',
            role: 'student',
            program: transcriptPayload.student.program || '',
            schoolEmail: transcriptPayload.student.email || '',
            personalEmail: recipientEmail,
            note: registrarNote || 'Official Transcript issued directly by Office of the Registrar.'
        });
        const updated = await updateServiceRequest(logged.id, {
            status: emailResult.sent ? 'fulfilled' : 'pending',
            emailSentTo: recipientEmail,
            emailStatus: emailResult.sent ? 'sent' : (emailResult.mode === 'failed' ? 'failed' : 'not_configured'),
            emailError: emailResult.sent ? '' : (emailResult.reason || ''),
            fulfilledBy: emailResult.sent ? actor : '',
            fulfilledAt: emailResult.sent ? now : ''
        });

        res.json({
            success: true,
            message: emailResult.sent
                ? `Official Signed Transcript PDF emailed directly to ${recipientEmail}.`
                : `Could not send email: ${emailResult.reason}`,
            emailResult,
            request: updated
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- ICT: Fulfill Password Reset Request & email new credentials ---- */
router.post('/:id/fulfill-password-reset', ...requireRole('admin', 'ict'), async (req, res) => {
    try {
        const srq = await getServiceRequestById(req.params.id);
        if (!srq || srq.type !== 'password_reset') {
            return res.status(404).json({ success: false, error: 'Password reset request not found.' });
        }

        if (!isAdminConfigured) {
            return res.status(503).json({ success: false, error: 'Firebase Admin SDK is not connected.' });
        }

        let targetUser = null;
        if (srq.uid) {
            targetUser = await admin.auth().getUser(srq.uid).catch(() => null);
        }
        if (!targetUser && srq.schoolEmail) {
            targetUser = await admin.auth().getUserByEmail(srq.schoolEmail).catch(() => null);
        }
        if (!targetUser) {
            return res.status(404).json({
                success: false,
                error: 'Could not locate an active university login account for this request.'
            });
        }
        if (targetUser.customClaims?.role === 'admin' && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, error: 'Only a Super Admin can reset a Super Admin password.' });
        }

        const customPassword = req.body?.password ? String(req.body.password).trim() : '';
        if (customPassword && customPassword.length < 8) {
            return res.status(400).json({ success: false, error: 'New password must be at least 8 characters.' });
        }
        const resolved = await resolvePersonalEmailForUser({
            uid: targetUser.uid,
            schoolEmail: targetUser.email || '',
            studentId: srq.studentId || '',
            fallbackEmail: srq.personalEmail || ''
        });
        const targetRole = targetUser.customClaims?.role || srq.role || 'student';
        const targetStudentId = resolved.registration?.studentId || srq.studentId || '';
        const newPassword = customPassword || (targetRole === 'student' && targetStudentId ? buildDefaultStudentPassword(targetStudentId) : generatePassword(10));

        await admin.auth().updateUser(targetUser.uid, { password: newPassword });
        await admin.auth().revokeRefreshTokens(targetUser.uid);

        if (resolved.registration?.id) {
            await updateRegistration(resolved.registration.id, { issuedPassword: newPassword });
        }

        const recipientEmail = String(req.body?.overrideEmail || resolved.recipientEmail || srq.personalEmail || '').trim().toLowerCase();
        const ictNote = String(req.body?.note || '').trim();
        const actor = req.user.email || req.user.name || 'ICT Officer';
        const emailResult = await sendPasswordResetCredentialsEmail({
            recipientEmail,
            fullName: targetUser.displayName || srq.fullName || 'Portal User',
            role: targetUser.customClaims?.role || srq.role || 'student',
            schoolEmail: targetUser.email || srq.schoolEmail,
            newPassword,
            studentId: resolved.registration?.studentId || srq.studentId || '',
            resetBy: actor,
            note: ictNote
        });

        const now = new Date().toISOString();
        const updated = await updateServiceRequest(srq.id, {
            status: 'fulfilled',
            uid: targetUser.uid,
            schoolEmail: targetUser.email || srq.schoolEmail,
            emailSentTo: recipientEmail,
            emailStatus: emailResult.sent ? 'sent' : (emailResult.mode === 'failed' ? 'failed' : 'not_configured'),
            emailError: emailResult.sent ? '' : (emailResult.reason || ''),
            fulfilledBy: actor,
            fulfilledAt: now
        });

        res.json({
            success: true,
            message: emailResult.sent
                ? `Password reset for ${targetUser.email} and emailed to ${recipientEmail}.`
                : `Password reset for ${targetUser.email}. (Email not sent: ${emailResult.reason})`,
            temporaryPassword: newPassword,
            emailSentTo: recipientEmail,
            emailResult,
            request: updated
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- STAFF: Reject a request ---- */
router.post('/:id/reject', ...requireRole('admin', 'finance', 'registrar', 'ict'), async (req, res) => {
    try {
        const srq = await getServiceRequestById(req.params.id);
        if (!srq) {
            return res.status(404).json({ success: false, error: 'Request not found.' });
        }
        if (req.user.role !== 'admin' && req.user.role !== srq.department) {
            return res.status(403).json({ success: false, error: 'You cannot manage requests for another department.' });
        }
        const reason = String(req.body?.reason || '').trim();
        const updated = await updateServiceRequest(srq.id, {
            status: 'rejected',
            rejectReason: reason,
            fulfilledBy: req.user.email || req.user.name || req.user.role,
            fulfilledAt: new Date().toISOString()
        });
        res.json({ success: true, message: 'Request rejected.', request: updated });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
