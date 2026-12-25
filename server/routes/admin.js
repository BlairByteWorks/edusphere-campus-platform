/* ===========================
   ADMIN & REGISTRAR CONSOLE API ROUTES
   Courses CRUD, Student Grades (4.0 GPA), KES Payment Verification & Status
   =========================== */

const express = require('express');
const { admin, db } = require('../config/firebase-admin');
const { requireRole } = require('../middleware/auth');
const {
    STAFF_EMAIL_DOMAIN,
    isStaffEmail,
    buildDefaultSchoolPassword,
    buildSchoolEmail
} = require('../config/roles');
const {
    CURRENT_SEMESTER,
    getCourses,
    addCourse,
    updateCourse,
    deleteCourse,
    validateCourseSchedule,
    listLectureRooms,
    saveLectureRoom,
    deleteLectureRoom,
    listLecturers,
    saveLecturer,
    assignCoursesToLecturer,
    deleteLecturer,
    nextRegistrationNumber,
    ensureStudentInitialized,
    listAllStudents,
    recordStudentGrade,
    submitGradeToRegistrar,
    listGradeSubmissions,
    compileStudentGradesToTranscript,
    returnGradeSubmission,
    updateStudentClearance,
    updatePaymentStatus,
    resolveStudentSchool,
    listTickets,
    getMandatoryFees,
    listSchools,
    saveSchool,
    deleteSchool,
    listMajors,
    saveMajor,
    deleteMajor,
    listFeeStructures,
    getFeeStructureForProgram,
    saveFeeStructure,
    deleteFeeStructure,
    listRegistrations,
    CALENDAR_CATEGORIES,
    getAcademicCalendar,
    saveAcademicCalendarEvent,
    deleteAcademicCalendarEvent,
    getOrientationProgram,
    saveOrientationProgram,
    isAdminConfigured,
    projectId
} = require('../services/data-store');
const {
    isMailerConfigured,
    getMailerConfigSummary,
    saveMailerConfig,
    verifyMailerConnection,
    sendCredentialEmail
} = require('../services/mailer');
const { buildFacultyDirectoryXlsx, buildClassRosterXlsx } = require('../utils/xlsx-generator');
const { calculateTermGPA, enrichCourseWithPoints, getAcademicStanding } = require('../utils/gpa');
const { buildFeeBreakdown, evaluateFinancialClearance } = require('./academics');

const router = express.Router();

function summarizeTranscript(terms = []) {
    let totalQualityPoints = 0;
    let totalCredits = 0;
    const enrichedTerms = (terms || []).map((t) => {
        const courses = (t.courses || []).map((c) => enrichCourseWithPoints(c));
        const stats = calculateTermGPA(courses);
        totalQualityPoints += stats.qualityPoints;
        totalCredits += stats.credits;
        return {
            semester: t.semester,
            courses,
            termGPA: stats.gpa,
            termCredits: stats.credits,
            qualityPoints: stats.qualityPoints
        };
    });

    const cgpa = totalCredits > 0 ? Number((totalQualityPoints / totalCredits).toFixed(2)) : 0.0;
    const standing = getAcademicStanding(cgpa, totalCredits);
    return {
        cgpa,
        totalCredits,
        totalQualityPoints: Number(totalQualityPoints.toFixed(2)),
        standing,
        terms: enrichedTerms
    };
}

router.get('/status', ...requireRole('admin', 'registrar', 'finance', 'ict', 'faculty', 'staff'), async (req, res) => {
    try {
        const [courses, students, tickets, registrations, pendingGrades] = await Promise.all([
            getCourses(),
            listAllStudents(),
            listTickets({ includeAll: true }),
            listRegistrations({ status: 'all' }),
            listGradeSubmissions({ status: 'submitted' })
        ]);

        let pendingPaymentCount = 0;
        let totalCollectedKES = 0;
        for (const s of students) {
            for (const p of (s.payments || [])) {
                if (p.status === 'pending') pendingPaymentCount += 1;
                if (p.status === 'verified') totalCollectedKES += Number(p.amount) || 0;
            }
        }

        const openTicketCount = tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length;
        const pendingRegistrationCount = registrations.filter((r) => r.status === 'pending').length;
        const admittedAwaitingIctCount = registrations.filter((r) => r.status === 'admitted').length;

        res.json({
            success: true,
            university: 'Savannah Valley University',
            semester: CURRENT_SEMESTER,
            storage: isAdminConfigured ? 'firebase-firestore' : 'local-json-store',
            projectId: projectId || null,
            smtpConfigured: isMailerConfigured(),
            currency: 'KES',
            gpaScale: '4.0',
            courseCount: courses.length,
            studentCount: students.length,
            pendingPaymentCount,
            openTicketCount,
            pendingRegistrationCount,
            admittedAwaitingIctCount,
            pendingGradeSubmissionsCount: pendingGrades.length,
            totalCollectedKES
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- System Email (SMTP) Settings ---- */

router.get('/email-settings', ...requireRole('admin', 'ict'), (req, res) => {
    res.json({ success: true, settings: getMailerConfigSummary() });
});

router.post('/email-settings', ...requireRole('admin', 'ict'), async (req, res) => {
    try {
        const host = String(req.body?.host || 'smtp.gmail.com').trim();
        const port = Number(req.body?.port) || 587;
        const user = String(req.body?.user || '').trim();
        const rawPass = req.body?.pass !== undefined ? String(req.body.pass).replace(/\s+/g, '') : '';
        const from = String(req.body?.from || `Savannah Valley University <${user}>`).trim();

        if (!host || !user) {
            return res.status(400).json({ success: false, error: 'SMTP host and sender email are required.' });
        }

        const effectivePass = rawPass || process.env.SMTP_PASS || '';
        if (!effectivePass) {
            return res.status(400).json({ success: false, error: 'Please enter the SMTP / App Password.' });
        }

        // Verify live with the mail server before saving to .env
        try {
            await verifyMailerConnection({ host, port, user, pass: effectivePass });
        } catch (verifyError) {
            return res.status(400).json({
                success: false,
                error: `Could not connect to mail server: ${verifyError.message}. For Gmail, use a 16-character App Password (not your normal Gmail password).`
            });
        }

        const settings = saveMailerConfig({ host, port, user, pass: effectivePass, from });
        res.json({
            success: true,
            verified: true,
            settings,
            message: 'System email connected! Issued credentials will now be sent directly from the system.'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- Courses CRUD ---- */

router.get('/courses', async (req, res) => {
    try {
        const courses = await getCourses();
        res.json({ success: true, semester: CURRENT_SEMESTER, courses });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/courses', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const { code, title } = req.body || {};
        if (!code || !title) {
            return res.status(400).json({ success: false, error: 'Course code and title are required.' });
        }
        const check = await validateCourseSchedule({
            ...req.body,
            semester: req.body?.semester || CURRENT_SEMESTER
        });
        if (!check.ok) {
            return res.status(409).json({ success: false, conflictType: check.type, error: check.error });
        }
        const coursePayload = { ...(req.body || {}) };
        if (coursePayload.tuitionFee === undefined || coursePayload.tuitionFee === null || coursePayload.tuitionFee === '') {
            const feeStructures = await listFeeStructures();
            const schoolFee = feeStructures.find((fs) =>
                fs.scope === 'school' &&
                String(fs.schoolId || '').toLowerCase() === String(coursePayload.schoolId || '').toLowerCase()
            );
            coursePayload.tuitionFee = Number(schoolFee?.costPerCourse) || 18000;
        }
        const course = await addCourse(coursePayload);
        res.status(201).json({ success: true, message: `Course ${course.code} added.`, course });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.put('/courses/:id', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const allCourses = await getCourses();
        const existing = allCourses.find((c) => c.id === req.params.id);
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Course not found.' });
        }
        const candidate = { ...existing, ...(req.body || {}) };
        const check = await validateCourseSchedule(candidate, req.params.id);
        if (!check.ok) {
            return res.status(409).json({ success: false, conflictType: check.type, error: check.error });
        }
        const updated = await updateCourse(req.params.id, req.body || {});
        res.json({ success: true, message: `Course ${updated.code} updated.`, course: updated });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- Registrar: School Classrooms & Lecture Rooms ---- */

router.get('/rooms', ...requireRole('admin', 'registrar', 'faculty', 'staff'), async (req, res) => {
    try {
        const schoolId = req.query.schoolId ? String(req.query.schoolId) : '';
        const rooms = await listLectureRooms({ schoolId });
        res.json({ success: true, rooms });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/rooms', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const room = await saveLectureRoom(req.body || {}, req.user.email || req.user.name || 'registrar');
        res.status(201).json({ success: true, message: `Classroom "${room.name}" saved.`, room });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

router.delete('/rooms/:id', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const courses = await getCourses();
        const inUse = courses.find((c) => String(c.roomId || '').toLowerCase() === String(req.params.id).toLowerCase());
        if (inUse) {
            return res.status(409).json({
                success: false,
                error: `Cannot delete room while scheduled for ${inUse.code} (${inUse.title}). Reassign the class first.`
            });
        }
        const deleted = await deleteLectureRoom(req.params.id);
        if (!deleted) return res.status(404).json({ success: false, error: 'Room not found.' });
        res.json({ success: true, message: 'Classroom removed.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- Registrar: Faculty & Adjunct Lecturers Roster, Provisioning & Excel Exports ---- */

async function resolveUniqueLecturerEmail(fullName, existingLecturers = [], ignoreLecturerId = '') {
    const taken = new Set(
        existingLecturers
            .filter((l) => l.id !== ignoreLecturerId && l.email)
            .map((l) => String(l.email).toLowerCase())
    );
    const checkTaken = async (candidate) => {
        const clean = candidate.toLowerCase();
        if (taken.has(clean)) return true;
        if (isAdminConfigured && admin) {
            try {
                await admin.auth().getUserByEmail(clean);
                return true;
            } catch (err) {
                if (err.code === 'auth/user-not-found') return false;
                return false;
            }
        }
        return false;
    };

    const first = buildSchoolEmail(fullName);
    if (!first) return '';
    if (!(await checkTaken(first))) return first;
    for (let i = 2; i < 100; i += 1) {
        const cand = buildSchoolEmail(fullName, i);
        // eslint-disable-next-line no-await-in-loop
        if (!(await checkTaken(cand))) return cand;
    }
    return buildSchoolEmail(fullName, Date.now().toString().slice(-4));
}

async function provisionFacultyAuthAccount(lecturer, password) {
    if (!isAdminConfigured || !admin) {
        return { uid: lecturer.uid || '', alreadyExisted: false, provisioned: false, reason: 'Firebase Admin SDK not configured.' };
    }
    let userRecord = null;
    let alreadyExisted = false;
    try {
        userRecord = await admin.auth().getUserByEmail(lecturer.email);
        alreadyExisted = true;
        await admin.auth().updateUser(userRecord.uid, {
            displayName: lecturer.name,
            password,
            emailVerified: true
        });
    } catch (err) {
        if (err.code === 'auth/user-not-found') {
            userRecord = await admin.auth().createUser({
                email: lecturer.email,
                password,
                displayName: lecturer.name,
                emailVerified: true
            });
        } else {
            throw err;
        }
    }

    await admin.auth().setCustomUserClaims(userRecord.uid, { role: 'faculty' });

    if (db) {
        await db.collection('users').doc(userRecord.uid).set({
            email: lecturer.email,
            personalEmail: lecturer.personalEmail || '',
            displayName: lecturer.name,
            role: 'faculty',
            employmentType: lecturer.employmentType || 'faculty',
            staffNumber: lecturer.staffNumber,
            studentId: lecturer.staffNumber,
            lecturerId: lecturer.id,
            schoolId: lecturer.schoolId,
            title: lecturer.title || '',
            phone: lecturer.phone || '',
            updatedAt: new Date().toISOString()
        }, { merge: true });
    }

    return { uid: userRecord.uid, alreadyExisted, provisioned: true };
}

router.get('/lecturers/export', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const schoolId = req.query.schoolId ? String(req.query.schoolId) : '';
        const employmentType = req.query.employmentType ? String(req.query.employmentType) : '';
        const [lecturers, schools, courses] = await Promise.all([
            listLecturers({ schoolId, employmentType }),
            listSchools(),
            getCourses()
        ]);
        const schoolObj = schoolId && schoolId !== 'all' ? schools.find((s) => s.id === schoolId) : null;
        const filterLabel = [
            schoolObj ? `${schoolObj.name} (${schoolObj.code})` : `All ${schools.length} Schools`,
            employmentType === 'adjunct' ? 'Adjunct Lecturers' : (employmentType === 'faculty' ? 'Full-Time Faculty' : 'Faculty & Adjunct')
        ].join(' · ');

        const buf = buildFacultyDirectoryXlsx({ lecturers, schools, courses, filterLabel });
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="SVU-Faculty-Directory.xlsx"');
        res.send(buf);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/courses/:id/roster/export', ...requireRole('admin', 'registrar', 'faculty'), async (req, res) => {
    try {
        const courseId = String(req.params.id || '').trim();
        const [courses, students] = await Promise.all([getCourses(), listAllStudents()]);
        const course = courses.find((c) => c.id === courseId);
        if (!course) {
            return res.status(404).json({ success: false, error: 'Course not found.' });
        }
        const hideGrades = req.user.role === 'faculty';
        const enrolled = students
            .filter((s) => (s.registeredCourseIds || []).includes(course.id))
            .map((s) => {
                if (hideGrades) {
                    return { ...s, cgpa: null, standing: 'Enrolled' };
                }
                const tr = summarizeTranscript(s.transcriptTerms || []);
                return { ...s, cgpa: tr.cgpa, standing: tr.standing };
            });

        const buf = buildClassRosterXlsx({
            course,
            students: enrolled,
            semester: course.semester || CURRENT_SEMESTER,
            hideGrades
        });
        const safeCode = String(course.code || course.id).replace(/[^a-zA-Z0-9_-]/g, '-');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="SVU-Roster-${safeCode}.xlsx"`);
        res.send(buf);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/lecturers', ...requireRole('admin', 'registrar', 'faculty', 'staff'), async (req, res) => {
    try {
        const schoolId = req.query.schoolId ? String(req.query.schoolId) : '';
        const employmentType = req.query.employmentType ? String(req.query.employmentType) : '';
        const lecturers = await listLecturers({ schoolId, employmentType });
        res.json({ success: true, lecturers });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/lecturers', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const body = req.body || {};
        const name = String(body.name || '').trim();
        const schoolId = String(body.schoolId || '').trim().toLowerCase();
        if (!name || !schoolId) {
            return res.status(400).json({ success: false, error: 'Lecturer full name and school are required.' });
        }

        const existingLecturers = await listLecturers();
        const existing = body.id ? existingLecturers.find((l) => l.id === String(body.id).trim().toLowerCase()) : null;
        const employmentType = String(body.employmentType || existing?.employmentType || 'faculty').toLowerCase() === 'adjunct' ? 'adjunct' : 'faculty';

        // 1. Unique sequential 10-digit Staff Number (20262xxxxx faculty, 20263xxxxx adjunct)
        const staffNumber = /^\d{10}$/.test(String(body.staffNumber || existing?.staffNumber || '').trim())
            ? String(body.staffNumber || existing?.staffNumber).trim()
            : await nextRegistrationNumber('faculty', employmentType);

        // 2. Official @svu.ac.ke email (strips Dr./Prof./etc. automatically)
        let schoolEmail = String(body.email || existing?.email || '').trim().toLowerCase();
        if (!schoolEmail || !isStaffEmail(schoolEmail)) {
            schoolEmail = await resolveUniqueLecturerEmail(name, existingLecturers, existing?.id || '');
        }
        if (!schoolEmail) {
            return res.status(400).json({ success: false, error: 'Please include first name and surname so an @svu.ac.ke email can be generated.' });
        }

        const defaultPassword = buildDefaultSchoolPassword(staffNumber);
        const shouldProvision = body.provisionAccount !== false;
        const personalEmail = String(body.personalEmail !== undefined ? body.personalEmail : (existing?.personalEmail || '')).trim().toLowerCase();

        // 3. Save lecturer profile first
        let lecturer = await saveLecturer({
            ...body,
            name,
            schoolId,
            employmentType,
            staffNumber,
            email: schoolEmail,
            personalEmail
        }, req.user.email || req.user.name || 'registrar');

        // 4. Validate & assign classes (returns 409 on lecturer time clash)
        let assignedCourses = [];
        if (Array.isArray(body.assignedCourseIds)) {
            try {
                assignedCourses = await assignCoursesToLecturer(lecturer, body.assignedCourseIds, {
                    excludeUnselected: Boolean(existing)
                });
            } catch (clashErr) {
                return res.status(clashErr.status || 409).json({
                    success: false,
                    conflictType: clashErr.conflictType || 'lecturer',
                    error: clashErr.message
                });
            }
        } else {
            const allCourses = await getCourses();
            assignedCourses = allCourses.filter((c) => c.lecturerId === lecturer.id || (c.lecturer && c.lecturer.toLowerCase() === lecturer.name.toLowerCase()));
        }

        // 5. Provision Firebase Auth login (<staffNumber>.Sv) & Firestore users profile
        let authResult = { uid: lecturer.uid || '', alreadyExisted: false, provisioned: false };
        if (shouldProvision && (!existing || !existing.accountProvisioned || body.resetPassword)) {
            authResult = await provisionFacultyAuthAccount(lecturer, defaultPassword);
            if (authResult.provisioned) {
                lecturer = await saveLecturer({
                    ...lecturer,
                    uid: authResult.uid,
                    accountProvisioned: true,
                    issuedPassword: defaultPassword
                }, req.user.email || 'registrar');
            }
        }

        // 6. Email credentials + assigned classes directly if personalEmail & SMTP configured
        let emailResult = { sent: false, mode: 'skipped' };
        if (shouldProvision && personalEmail && authResult.provisioned) {
            emailResult = await sendCredentialEmail({
                fullName: lecturer.name,
                role: 'faculty',
                personalEmail,
                schoolEmail,
                issuedPassword: defaultPassword,
                studentId: staffNumber,
                referenceNo: staffNumber,
                assignedCourses
            });
            lecturer = await saveLecturer({
                ...lecturer,
                emailDeliveryStatus: emailResult.sent ? 'sent' : (emailResult.mode === 'failed' ? 'failed' : 'not_configured')
            }, req.user.email || 'registrar');
        }

        res.status(201).json({
            success: true,
            message: `${employmentType === 'adjunct' ? 'Adjunct lecturer' : 'Faculty member'} "${lecturer.name}" registered (Staff No: ${staffNumber})${assignedCourses.length ? ` with ${assignedCourses.length} class${assignedCourses.length === 1 ? '' : 'es'} assigned` : ''}.`,
            lecturer,
            assignedCourses,
            credentials: {
                staffNumber,
                schoolEmail,
                defaultPassword: authResult.provisioned ? defaultPassword : (lecturer.issuedPassword || defaultPassword),
                provisioned: authResult.provisioned,
                alreadyExisted: authResult.alreadyExisted,
                staffDomain: STAFF_EMAIL_DOMAIN
            },
            emailResult
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

router.post('/lecturers/:id/provision', ...requireRole('admin', 'registrar', 'ict'), async (req, res) => {
    try {
        const lecturers = await listLecturers();
        const existing = lecturers.find((l) => l.id === String(req.params.id || '').trim().toLowerCase());
        if (!existing) {
            return res.status(404).json({ success: false, error: 'Lecturer not found.' });
        }

        const staffNumber = /^\d{10}$/.test(String(existing.staffNumber || '').trim())
            ? String(existing.staffNumber).trim()
            : await nextRegistrationNumber('faculty', existing.employmentType === 'adjunct' ? 'adjunct' : 'faculty');

        let schoolEmail = String(existing.email || '').trim().toLowerCase();
        if (!schoolEmail || !isStaffEmail(schoolEmail)) {
            schoolEmail = await resolveUniqueLecturerEmail(existing.name, lecturers, existing.id);
        }

        const password = buildDefaultSchoolPassword(staffNumber);
        const personalEmail = String(req.body?.personalEmail || existing.personalEmail || '').trim().toLowerCase();

        let lecturer = await saveLecturer({ ...existing, staffNumber, email: schoolEmail, personalEmail }, req.user.email || 'registrar');
        const authResult = await provisionFacultyAuthAccount(lecturer, password);
        if (!authResult.provisioned) {
            return res.status(503).json({ success: false, error: authResult.reason || 'Could not provision portal login.' });
        }

        const allCourses = await getCourses();
        const assignedCourses = allCourses.filter((c) => c.lecturerId === lecturer.id || (c.lecturer && c.lecturer.toLowerCase() === lecturer.name.toLowerCase()));

        let emailResult = { sent: false, mode: 'skipped' };
        if (personalEmail) {
            emailResult = await sendCredentialEmail({
                fullName: lecturer.name,
                role: 'faculty',
                personalEmail,
                schoolEmail,
                issuedPassword: password,
                studentId: staffNumber,
                referenceNo: staffNumber,
                assignedCourses
            });
        }

        lecturer = await saveLecturer({
            ...lecturer,
            uid: authResult.uid,
            accountProvisioned: true,
            issuedPassword: password,
            emailDeliveryStatus: emailResult.sent ? 'sent' : (personalEmail ? (emailResult.mode === 'failed' ? 'failed' : 'not_configured') : lecturer.emailDeliveryStatus || '')
        }, req.user.email || 'registrar');

        res.json({
            success: true,
            message: emailResult.sent
                ? `Portal login activated for ${lecturer.name} (${schoolEmail}) and credentials emailed to ${personalEmail}.`
                : `Portal login activated for ${lecturer.name}. Default password: ${password}.`,
            lecturer,
            assignedCourses,
            credentials: { staffNumber, schoolEmail, defaultPassword: password, alreadyExisted: authResult.alreadyExisted },
            emailResult
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/lecturers/:id/assign-courses', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const lecturers = await listLecturers();
        const lecturer = lecturers.find((l) => l.id === String(req.params.id || '').trim().toLowerCase());
        if (!lecturer) {
            return res.status(404).json({ success: false, error: 'Lecturer not found.' });
        }
        const courseIds = Array.isArray(req.body?.courseIds) ? req.body.courseIds : [];
        const assignedCourses = await assignCoursesToLecturer(lecturer, courseIds, { excludeUnselected: true });
        res.json({
            success: true,
            message: `Assigned ${assignedCourses.length} class${assignedCourses.length === 1 ? '' : 'es'} to ${lecturer.name}.`,
            assignedCourses
        });
    } catch (error) {
        res.status(error.status || 400).json({ success: false, conflictType: error.conflictType || '', error: error.message });
    }
});

router.delete('/lecturers/:id', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const deleted = await deleteLecturer(req.params.id);
        if (!deleted) return res.status(404).json({ success: false, error: 'Lecturer not found.' });
        res.json({ success: true, message: 'Lecturer removed.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.delete('/courses/:id', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        await deleteCourse(req.params.id);
        res.json({ success: true, message: 'Course removed from catalog.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- Students & 4.0 GPA Grade Entry ---- */

router.get('/students', ...requireRole('admin', 'registrar', 'finance', 'faculty', 'staff'), async (req, res) => {
    try {
        const students = await listAllStudents();

        const [allCourses, mandatoryFees, feeStructures, schools, majors] = await Promise.all([
            getCourses(),
            getMandatoryFees(),
            listFeeStructures(),
            listSchools(),
            listMajors()
        ]);

        const isFaculty = req.user.role === 'faculty';
        const enriched = students.map((s) => {
            const regSet = new Set(s.registeredCourseIds || []);
            const registeredCourses = allCourses.filter((c) => regSet.has(c.id));
            const totalCredits = registeredCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
            const studentSchool = resolveStudentSchool(s.profile, schools, majors);

            // Strict lecturer confidentiality: faculty must never see other lecturers' grades, compiled CGPAs, or private fee balances
            if (isFaculty) {
                return {
                    uid: s.uid || s.profile?.uid,
                    profile: s.profile,
                    studentSchool,
                    registeredCourseIds: s.registeredCourseIds || [],
                    registeredCount: registeredCourses.length,
                    totalCredits,
                    cgpa: null,
                    standing: '',
                    earnedCredits: 0,
                    earnedQualityPoints: 0,
                    transcriptTerms: [],
                    fees: null,
                    clearance: null,
                    payments: []
                };
            }

            const transcript = summarizeTranscript(s.transcriptTerms || []);
            const studentSchoolId = studentSchool?.id || '';
            const schoolFeeStructure = feeStructures.find((f) =>
                f.scope === 'school' && String(f.schoolId || '').toLowerCase() === studentSchoolId
            ) || null;
            const fees = buildFeeBreakdown(registeredCourses, mandatoryFees, s.payments || [], {
                feeStructures,
                studentSchoolId
            });
            const clearance = evaluateFinancialClearance(s, fees, schoolFeeStructure);

            return {
                uid: s.uid || s.profile?.uid,
                profile: s.profile,
                studentSchool,
                registeredCourseIds: s.registeredCourseIds || [],
                registeredCount: registeredCourses.length,
                totalCredits,
                cgpa: transcript.cgpa,
                standing: transcript.standing,
                earnedCredits: transcript.totalCredits,
                earnedQualityPoints: transcript.totalQualityPoints,
                transcriptTerms: transcript.terms,
                fees: {
                    totalBilled: fees.totalBilled,
                    totalPaid: fees.totalPaid,
                    pendingTotal: fees.pendingTotal,
                    balance: fees.balance
                },
                clearance,
                payments: s.payments || []
            };
        });

        res.json({ success: true, students: enriched });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Official transcript override is Registrar / Super Admin only (lecturers submit via /grade-submissions)
router.post('/students/:uid/grades', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const uid = req.params.uid;
        const { semester, code, title, credits, lecturer, score } = req.body || {};
        const numericScore = Number(score);

        if (!code || !title) {
            return res.status(400).json({ success: false, error: 'Course code and title are required.' });
        }
        if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
            return res.status(400).json({ success: false, error: 'Score must be a number between 0 and 100.' });
        }

        const updatedTerms = await recordStudentGrade(uid, {
            semester: semester || CURRENT_SEMESTER,
            code,
            title,
            credits: Number(credits) || 3,
            lecturer: lecturer || 'Faculty',
            score: numericScore
        });

        if (!updatedTerms) {
            return res.status(404).json({ success: false, error: 'Student record not found.' });
        }

        const summary = summarizeTranscript(updatedTerms);
        res.json({
            success: true,
            message: `Grade recorded for ${String(code).trim().toUpperCase()}.`,
            cgpa: summary.cgpa,
            standing: summary.standing,
            earnedCredits: summary.totalCredits,
            totalQualityPoints: summary.totalQualityPoints,
            transcriptTerms: summary.terms
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- Lecturer -> Registrar Grade Submissions & Official GPA Compilation ---- */

router.get('/grade-submissions', ...requireRole('admin', 'registrar', 'faculty'), async (req, res) => {
    try {
        const status = req.query.status ? String(req.query.status) : 'all';
        const studentUid = req.query.studentUid ? String(req.query.studentUid) : '';
        const semester = req.query.semester ? String(req.query.semester) : '';
        const courseId = req.query.courseId ? String(req.query.courseId) : '';
        const isFaculty = req.user.role === 'faculty';
        const submissions = await listGradeSubmissions({
            status,
            studentUid,
            semester,
            courseId,
            ...(isFaculty ? {
                lecturerUid: String(req.user.uid || '').trim(),
                lecturerEmail: String(req.user.email || '').trim().toLowerCase()
            } : {})
        });
        res.json({ success: true, submissions });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/grade-submissions', ...requireRole('admin', 'registrar', 'faculty'), async (req, res) => {
    try {
        const { studentUid, semester, courseId, code, title, credits, score, lecturer, remarks } = req.body || {};
        const numericScore = Number(score);

        if (!studentUid || !code || !title) {
            return res.status(400).json({ success: false, error: 'Student, course code, and course title are required.' });
        }
        if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
            return res.status(400).json({ success: false, error: 'Score must be a number between 0 and 100.' });
        }

        const lecturers = await listLecturers();
        const userEmail = String(req.user.email || '').trim().toLowerCase();
        const resolvedName = String(lecturer || req.user.name || req.user.email || 'Faculty').trim();
        const matchLec = lecturers.find((l) =>
            (userEmail && String(l.email || '').trim().toLowerCase() === userEmail) ||
            String(l.name || '').trim().toLowerCase() === resolvedName.toLowerCase()
        );

        const submission = await submitGradeToRegistrar({
            studentUid,
            semester: semester || CURRENT_SEMESTER,
            courseId: courseId || '',
            code,
            title,
            credits: Number(credits) || 3,
            score: numericScore,
            lecturerUid: req.user.uid || '',
            lecturerName: resolvedName,
            lecturerEmail: userEmail,
            lecturerType: matchLec?.employmentType || 'faculty',
            remarks: remarks || ''
        });

        res.status(201).json({
            success: true,
            message: `Grade for ${submission.code} sent to the Office of the Registrar for GPA compilation.`,
            submission
        });
    } catch (error) {
        const statusCode = /not found/i.test(error.message) ? 404 : 400;
        res.status(statusCode).json({ success: false, error: error.message });
    }
});

router.post('/grade-submissions/compile/:uid', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const result = await compileStudentGradesToTranscript(req.params.uid, {
            semester: req.body?.semester ? String(req.body.semester) : '',
            submissionIds: Array.isArray(req.body?.submissionIds) ? req.body.submissionIds : [],
            compiledBy: req.user.email || req.user.name || 'registrar'
        });
        const summary = summarizeTranscript(result.transcriptTerms);
        res.json({
            success: true,
            message: `Combined ${result.compiledCount} course grade(s) into official transcript — New CGPA: ${summary.cgpa.toFixed(2)}`,
            compiledCount: result.compiledCount,
            compiledIds: result.compiledIds,
            cgpa: summary.cgpa,
            standing: summary.standing,
            earnedCredits: summary.totalCredits,
            totalQualityPoints: summary.totalQualityPoints,
            transcriptTerms: summary.terms
        });
    } catch (error) {
        const statusCode = /not found/i.test(error.message) ? 404 : 400;
        res.status(statusCode).json({ success: false, error: error.message });
    }
});

router.post('/grade-submissions/:id/return', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const submission = await returnGradeSubmission(req.params.id, {
            reason: String(req.body?.reason || '').trim(),
            returnedBy: req.user.email || req.user.name || 'registrar'
        });
        if (!submission) {
            return res.status(404).json({ success: false, error: 'Grade submission not found.' });
        }
        res.json({
            success: true,
            message: 'Grade submission returned to lecturer for review.',
            submission
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- Finance Student Financial Clearance ---- */

router.patch('/students/:uid/clearance', ...requireRole('admin', 'finance'), async (req, res) => {
    try {
        const uid = req.params.uid;
        const status = String(req.body?.status || '').toLowerCase();
        const note = String(req.body?.note || '').trim();
        if (!['cleared', 'pending', 'hold'].includes(status)) {
            return res.status(400).json({ success: false, error: 'Status must be cleared, pending, or hold.' });
        }

        const clearance = await updateStudentClearance(uid, {
            status,
            note,
            clearedBy: req.user.email || req.user.name || 'finance'
        });
        if (!clearance) {
            return res.status(404).json({ success: false, error: 'Student record not found.' });
        }

        res.json({
            success: true,
            message: `Student financial clearance set to ${status.toUpperCase()}.`,
            clearance
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- Registrar: Schools & 50-Course Majors ---- */

router.get('/schools', ...requireRole('admin', 'registrar', 'finance', 'faculty', 'staff'), async (req, res) => {
    try {
        const schools = await listSchools();
        res.json({ success: true, schools });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/schools', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const school = await saveSchool(req.body || {}, req.user.email || req.user.name || 'registrar');
        res.status(201).json({ success: true, message: `School "${school.name}" saved.`, school });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

router.delete('/schools/:id', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const deleted = await deleteSchool(req.params.id);
        if (!deleted) return res.status(404).json({ success: false, error: 'School not found.' });
        res.json({ success: true, message: 'School deleted.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/majors', ...requireRole('admin', 'registrar', 'finance', 'faculty', 'staff'), async (req, res) => {
    try {
        const schoolId = req.query.schoolId ? String(req.query.schoolId) : '';
        const [schools, majors] = await Promise.all([listSchools(), listMajors({ schoolId })]);
        const schoolMap = new Map(schools.map((s) => [s.id, s]));
        const enriched = majors.map((m) => ({
            ...m,
            schoolName: schoolMap.get(m.schoolId)?.name || m.schoolId,
            schoolCode: schoolMap.get(m.schoolId)?.code || ''
        }));
        res.json({ success: true, schools, majors: enriched });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/majors', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const saved = await saveMajor(req.body || {}, req.user.email || req.user.name || 'registrar');
        res.status(201).json({
            success: true,
            message: `Major "${saved.name}" saved (${saved.courseCount} courses · ${saved.totalUnits} units).`,
            major: saved
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

router.delete('/majors/:id', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const deleted = await deleteMajor(req.params.id);
        if (!deleted) return res.status(404).json({ success: false, error: 'Major not found.' });
        res.json({ success: true, message: 'Major removed.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- Finance-Managed School & Programme Fee Structures ---- */

router.get('/fee-structures', ...requireRole('admin', 'finance', 'registrar'), async (req, res) => {
    try {
        const feeStructures = await listFeeStructures();
        res.json({ success: true, currency: 'KES', feeStructures });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/fee-structures', ...requireRole('admin', 'finance'), async (req, res) => {
    try {
        const { scope, schoolId, school, program } = req.body || {};
        const isSchoolScope = scope === 'school' || Boolean(schoolId) || (!program && Boolean(school));
        if (isSchoolScope && !String(schoolId || '').trim() && !String(school || '').trim()) {
            return res.status(400).json({ success: false, error: 'Please select a School.' });
        }
        if (!isSchoolScope && !String(program || '').trim()) {
            return res.status(400).json({ success: false, error: 'Programme name or School is required.' });
        }

        const saved = await saveFeeStructure(req.body || {}, req.user.email || req.user.name || 'finance');
        const label = saved.scope === 'school' ? saved.school : saved.program;
        res.status(201).json({
            success: true,
            message: `Fee structure saved for ${label} (KES ${saved.totalPerSemester.toLocaleString('en-KE')} / semester).`,
            feeStructure: saved
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.delete('/fee-structures/:id', ...requireRole('admin', 'finance'), async (req, res) => {
    try {
        const deleted = await deleteFeeStructure(req.params.id);
        if (!deleted) {
            return res.status(404).json({ success: false, error: 'Fee structure not found.' });
        }
        res.json({ success: true, message: 'Fee structure deleted.' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- KES Payment Verification ---- */

router.get('/payments', ...requireRole('admin', 'finance', 'staff'), async (req, res) => {
    try {
        const statusFilter = String(req.query.status || 'all').toLowerCase();
        const [students, allCourses, mandatoryFees, feeStructures, schools, majors] = await Promise.all([
            listAllStudents(),
            getCourses(),
            getMandatoryFees(),
            listFeeStructures(),
            listSchools(),
            listMajors()
        ]);

        let payments = [];
        for (const s of students) {
            const uid = s.uid || s.profile?.uid;
            const regSet = new Set(s.registeredCourseIds || []);
            const regCourses = allCourses.filter((c) => regSet.has(c.id));
            const studentSchool = resolveStudentSchool(s.profile, schools, majors);
            const studentSchoolId = studentSchool?.id || '';
            const schoolFee = feeStructures.find((f) =>
                f.scope === 'school' && String(f.schoolId || '').toLowerCase() === studentSchoolId
            ) || null;
            const fees = buildFeeBreakdown(regCourses, mandatoryFees, s.payments || [], {
                feeStructures,
                studentSchoolId
            });
            const clearance = evaluateFinancialClearance(s, fees, schoolFee);

            for (const p of (s.payments || [])) {
                payments.push({
                    uid,
                    studentName: s.profile?.name || 'Student',
                    studentId: s.profile?.studentId || '',
                    studentBalance: fees.balance,
                    clearanceStatus: clearance.status,
                    verifiedPercent: clearance.verifiedPercent,
                    ...p
                });
            }
        }

        if (statusFilter && statusFilter !== 'all') {
            payments = payments.filter((p) => String(p.status || '').toLowerCase() === statusFilter);
        }

        payments.sort((a, b) => String(b.submittedAt || b.date || '').localeCompare(String(a.submittedAt || a.date || '')));
        res.json({ success: true, currency: 'KES', payments });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.patch('/payments/:uid/:paymentId', ...requireRole('admin', 'finance', 'staff'), async (req, res) => {
    try {
        const { uid, paymentId } = req.params;
        const status = String(req.body?.status || '').toLowerCase();
        const note = String(req.body?.note || '').trim();
        const clearStudent = Boolean(req.body?.clearStudent);
        const actor = req.user.email || req.user.name || 'finance';

        if (!['verified', 'pending', 'rejected'].includes(status)) {
            return res.status(400).json({ success: false, error: 'Status must be verified, pending, or rejected.' });
        }

        const result = await updatePaymentStatus(uid, paymentId, status, actor, note);
        if (!result) {
            return res.status(404).json({ success: false, error: 'Student or payment record not found.' });
        }

        const [allCourses, mandatoryFees, feeStructures, schools, majors, students] = await Promise.all([
            getCourses(),
            getMandatoryFees(),
            listFeeStructures(),
            listSchools(),
            listMajors(),
            listAllStudents()
        ]);
        const targetStudent = students.find((s) => (s.uid || s.profile?.uid) === uid);
        const regSet = new Set(targetStudent?.registeredCourseIds || []);
        const registeredCourses = allCourses.filter((c) => regSet.has(c.id));
        const studentSchool = resolveStudentSchool(targetStudent?.profile || {}, schools, majors);
        const studentSchoolId = studentSchool?.id || '';
        const schoolFeeStructure = feeStructures.find((f) =>
            f.scope === 'school' && String(f.schoolId || '').toLowerCase() === studentSchoolId
        ) || null;
        const fees = buildFeeBreakdown(registeredCourses, mandatoryFees, result.payments, {
            feeStructures,
            studentSchoolId
        });

        let clearance = evaluateFinancialClearance(targetStudent || {}, fees, schoolFeeStructure);
        let autoCleared = false;

        if (status === 'verified' && clearStudent) {
            const updatedClr = await updateStudentClearance(uid, {
                status: 'cleared',
                note: note || `Payment ${result.payment.reference} verified & student cleared by Student Finance`,
                clearedBy: actor
            });
            clearance = evaluateFinancialClearance({ ...(targetStudent || {}), clearance: updatedClr }, fees, schoolFeeStructure);
            autoCleared = true;
        } else if (status === 'verified' && !clearance.isHold && clearance.meets50Percent && !clearance.isManualCleared) {
            const updatedClr = await updateStudentClearance(uid, {
                status: 'cleared',
                note: `Auto-cleared: ${clearance.verifiedPercent}% of incoming semester fees verified`,
                clearedBy: actor
            });
            clearance = evaluateFinancialClearance({ ...(targetStudent || {}), clearance: updatedClr }, fees, schoolFeeStructure);
            autoCleared = true;
        }

        const msg = status === 'verified'
            ? (autoCleared
                ? `Payment verified! Balance reduced to KES ${Math.round(fees.balance).toLocaleString('en-KE')} and student is now CLEARED for course registration.`
                : `Payment verified! Balance reduced to KES ${Math.round(fees.balance).toLocaleString('en-KE')} (${clearance.verifiedPercent}% paid — 50% required for auto-clearance).`)
            : `Payment marked as ${status}.`;

        res.json({
            success: true,
            message: msg,
            autoCleared,
            payment: result.payment,
            fees,
            clearance
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- REGISTRAR: FULL-YEAR TRIMESTER ACADEMIC CALENDAR (Sept – Aug) ---- */
router.get('/calendar', ...requireRole('admin', 'registrar', 'finance', 'faculty', 'staff'), async (_req, res) => {
    try {
        const calendar = await getAcademicCalendar();
        res.json({
            success: true,
            calendar,
            categories: CALENDAR_CATEGORIES
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/calendar', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const actor = req.user.email || req.user.name || 'registrar';
        const event = await saveAcademicCalendarEvent(req.body || {}, actor);
        const calendar = await getAcademicCalendar();
        res.status(req.body?.id ? 200 : 201).json({
            success: true,
            event,
            calendar
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

router.delete('/calendar/:id', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const removed = await deleteAcademicCalendarEvent(req.params.id);
        if (!removed) {
            return res.status(404).json({ success: false, error: 'Calendar event not found.' });
        }
        const calendar = await getAcademicCalendar();
        res.json({ success: true, calendar });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- REGISTRAR: 5-DAY ORIENTATION PROGRAM (Monday – Friday) ---- */
router.get('/orientation', ...requireRole('admin', 'registrar', 'finance', 'faculty', 'staff'), async (_req, res) => {
    try {
        const orientation = await getOrientationProgram();
        res.json({ success: true, orientation });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.put('/orientation', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const actor = req.user.email || req.user.name || 'registrar';
        const orientation = await saveOrientationProgram(req.body || {}, actor);
        res.json({
            success: true,
            message: '5-Day Orientation Program saved and updated for all future admissions packs.',
            orientation
        });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

module.exports = router;
