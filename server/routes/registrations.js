/* ===========================
   SEGREGATED TWO-STAGE REGISTRATION & PROVISIONING API
   Stage 1 (REGISTRAR): Admit applicant -> assigns sequential Reg No (2026100001)
                        and emails A4 Admission Letter with signed & dated SVG stamp.
   Stage 2 (ICT):       Provision portal account for admitted applicants -> creates
                        @svu.ac.ke username + temp password and emails login credentials.
   =========================== */

const express = require('express');
const { admin, db, isAdminConfigured } = require('../config/firebase-admin');
const { requireRole } = require('../middleware/auth');
const {
    STAFF_EMAIL_DOMAIN,
    isStaffEmail,
    isValidEmail,
    generatePassword,
    buildDefaultSchoolPassword,
    buildDefaultStudentPassword,
    buildSchoolEmail
} = require('../config/roles');
const {
    listRegistrations,
    getRegistrationById,
    findActiveRegistrationByPersonalEmail,
    nextRegistrationNumber,
    createRegistration,
    updateRegistration,
    ensureStudentInitialized,
    updateStudentProfile,
    saveLecturer,
    listMajors,
    listSchools,
    listFeeStructures,
    getFeeStructureForProgram,
    getAcademicCalendar,
    getOrientationProgram
} = require('../services/data-store');
const {
    isMailerConfigured,
    buildAdmissionOfferEmail,
    sendAdmissionOfferEmail,
    buildCredentialEmail,
    sendCredentialEmail
} = require('../services/mailer');
const { evaluateAdmissionCriteria } = require('../utils/admissions');

const router = express.Router();

async function isSchoolEmailTaken(candidateEmail, takenSet) {
    const clean = candidateEmail.toLowerCase();
    if (takenSet.has(clean)) return true;
    if (isAdminConfigured && admin) {
        try {
            await admin.auth().getUserByEmail(clean);
            return true;
        } catch (error) {
            if (error.code === 'auth/user-not-found') return false;
            throw error;
        }
    }
    return false;
}

async function resolveUniqueSchoolEmail(fullName) {
    const existing = await listRegistrations();
    const takenSet = new Set(
        existing
            .filter((r) => r.schoolEmail)
            .map((r) => String(r.schoolEmail).toLowerCase())
    );

    const firstCandidate = buildSchoolEmail(fullName);
    if (!firstCandidate) return '';

    if (!(await isSchoolEmailTaken(firstCandidate, takenSet))) {
        return firstCandidate;
    }

    for (let i = 2; i < 100; i += 1) {
        const candidate = buildSchoolEmail(fullName, i);
        // eslint-disable-next-line no-await-in-loop
        if (!(await isSchoolEmailTaken(candidate, takenSet))) {
            return candidate;
        }
    }

    return buildSchoolEmail(fullName, Date.now().toString().slice(-4));
}

async function ensureSequentialStudentNumber(reg) {
    if (!reg || reg.role !== 'student') return reg;
    if (!['admitted', 'provisioned', 'approved'].includes(reg.status)) return reg;
    if (/^\d{10}$/.test(String(reg.studentId || '').trim())) return reg;

    const seqNo = await nextRegistrationNumber('student');
    const updated = await updateRegistration(reg.id, { studentId: seqNo }) || { ...reg, studentId: seqNo };

    if (reg.issuedUid) {
        await updateStudentProfile(reg.issuedUid, { studentId: seqNo }).catch(() => {});
        if (reg.role === 'faculty') {
            const allSchools = await listSchools().catch(() => []);
            const deptLow = String(reg.department || '').toLowerCase();
            const matchedSchool = allSchools.find((s) =>
                deptLow.includes(String(s.id || '').toLowerCase()) ||
                deptLow.includes(String(s.name || '').toLowerCase()) ||
                (deptLow.includes('computer') || deptLow.includes('software') || deptLow.includes('data')) && s.id === 'sst' ||
                deptLow.includes('business') && s.id === 'sbe' ||
                (deptLow.includes('humanities') || deptLow.includes('communication') || deptLow.includes('media')) && s.id === 'shss' ||
                (deptLow.includes('nursing') || deptLow.includes('health')) && s.id === 'snhs' ||
                (deptLow.includes('engineering') || deptLow.includes('math')) && s.id === 'seas'
            );
            await saveLecturer({
                name: reg.fullName,
                staffNumber: studentId,
                email: schoolEmail,
                personalEmail: reg.personalEmail || '',
                phone: reg.phone || '',
                schoolId: matchedSchool?.id || 'sst',
                employmentType: 'faculty',
                title: 'Lecturer',
                specialization: reg.department || '',
                uid: userRecord.uid,
                accountProvisioned: true,
                issuedPassword: password
            }, req.user.email || 'ict').catch(() => {});
        }

        if (db) {
            await db.collection('users').doc(reg.issuedUid).set({ studentId: seqNo }, { merge: true }).catch(() => {});
        }
    }

    return updated;
}

function matchFeeStructureFromList(feeStructures = [], program = '', department = '', majors = [], schools = []) {
    const cleanProg = String(program || '').trim().toLowerCase();
    const progSlug = cleanProg.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

    if (cleanProg) {
        const progMatch = feeStructures.find(
            (f) => (f.scope === 'program' || !f.scope) && (
                String(f.id || '').toLowerCase() === progSlug ||
                String(f.program || '').trim().toLowerCase() === cleanProg
            )
        );
        if (progMatch) return progMatch;
    }

    let schoolId = '';
    if (cleanProg && majors.length) {
        const m = majors.find((item) => String(item.name || '').trim().toLowerCase() === cleanProg || String(item.id || '').toLowerCase() === progSlug);
        if (m?.schoolId) schoolId = m.schoolId.toLowerCase();
    }
    if (!schoolId && department) {
        const cleanDept = String(department).trim().toLowerCase();
        const s = schools.find((item) =>
            String(item.id || '').toLowerCase() === cleanDept ||
            String(item.code || '').toLowerCase() === cleanDept ||
            String(item.name || '').trim().toLowerCase() === cleanDept
        );
        schoolId = s ? s.id.toLowerCase() : cleanDept.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    }

    if (schoolId) {
        const schoolMatch = feeStructures.find(
            (f) => f.scope === 'school' && (
                String(f.schoolId || '').toLowerCase() === schoolId ||
                String(f.id || '').toLowerCase() === `school-${schoolId}`
            )
        );
        if (schoolMatch) return schoolMatch;
    }

    return null;
}

function enrichRegistration(reg, feeStructure = null) {
    const out = { ...reg };
    if (feeStructure) {
        out.feeStructure = feeStructure;
    }
    if (['admitted', 'provisioned', 'approved'].includes(reg.status)) {
        out.offerEmail = buildAdmissionOfferEmail(reg, feeStructure || reg.feeStructure || null);
    }
    if (['provisioned', 'approved'].includes(reg.status) && reg.schoolEmail && reg.issuedPassword) {
        out.shareableEmail = buildCredentialEmail({
            fullName: reg.fullName,
            role: reg.role,
            personalEmail: reg.personalEmail,
            schoolEmail: reg.schoolEmail,
            issuedPassword: reg.issuedPassword,
            studentId: reg.studentId || '',
            referenceNo: reg.referenceNo || ''
        });
    }
    return out;
}

/* ---- PUBLIC: Applicant submits registration request (no school email exposed) ---- */
router.post('/', async (req, res) => {
    try {
        const fullName = String(req.body?.fullName || '').trim().replace(/\s+/g, ' ');
        const personalEmail = String(req.body?.personalEmail || '').trim().toLowerCase();
        const role = String(req.body?.role || 'student').trim().toLowerCase();
        const department = String(req.body?.department || '').trim();
        const program = String(req.body?.program || '').trim();
        const phone = String(req.body?.phone || '').trim();
        const nationalId = String(req.body?.nationalId || '').trim();
        const gender = String(req.body?.gender || '').trim();
        const dateOfBirth = String(req.body?.dateOfBirth || '').trim();
        const intake = String(req.body?.intake || 'Fall 2026').trim();
        const studyMode = String(req.body?.studyMode || 'Full-Time (On-Campus)').trim();
        const previousSchool = String(req.body?.previousSchool || '').trim();
        const qualification = String(req.body?.qualification || '').trim();
        const entryGrade = String(req.body?.entryGrade || '').trim();
        const nextOfKinName = String(req.body?.nextOfKinName || '').trim();
        const nextOfKinPhone = String(req.body?.nextOfKinPhone || '').trim();
        const passportPhoto = String(req.body?.passportPhoto || '').trim();

        const nameWords = fullName.split(' ').filter(Boolean);
        if (nameWords.length < 2) {
            return res.status(400).json({
                success: false,
                error: 'Please enter your full name (at least first name and surname).'
            });
        }
        if (!isValidEmail(personalEmail)) {
            return res.status(400).json({ success: false, error: 'Please enter a valid personal email address.' });
        }
        if (isStaffEmail(personalEmail)) {
            return res.status(400).json({
                success: false,
                error: `Please register using your personal email address (not @${STAFF_EMAIL_DOMAIN}).`
            });
        }
        if (!['student', 'faculty', 'staff'].includes(role)) {
            return res.status(400).json({
                success: false,
                error: 'Self-registration is available for Student, Faculty, and Staff accounts.'
            });
        }
        if (!phone) {
            return res.status(400).json({ success: false, error: 'Please enter a valid phone number.' });
        }
        if (!nationalId) {
            return res.status(400).json({ success: false, error: 'Please enter your National ID or Passport number.' });
        }
        if (role === 'student' && (!qualification || !entryGrade)) {
            return res.status(400).json({ success: false, error: 'Please select your entry qualification and grade.' });
        }
        if (role === 'student') {
            const validPhoto = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(passportPhoto);
            if (!passportPhoto || !validPhoto) {
                return res.status(400).json({
                    success: false,
                    error: 'A cropped passport-size photograph (35mm × 45mm) is required for student applications.'
                });
            }
            if (passportPhoto.length > 450000) {
                return res.status(400).json({
                    success: false,
                    error: 'Passport photograph is too large. Please use the built-in passport editor to crop and compress it.'
                });
            }
        }

        const existing = await findActiveRegistrationByPersonalEmail(personalEmail);
        if (existing) {
            return res.status(409).json({
                success: false,
                error: ['admitted', 'provisioned', 'approved'].includes(existing.status)
                    ? `This personal email was already processed (${existing.referenceNo}).`
                    : `A registration with this email is already pending Registrar review (${existing.referenceNo}).`
            });
        }

        const proposedSchoolEmail = buildSchoolEmail(fullName);
        if (!proposedSchoolEmail) {
            return res.status(400).json({ success: false, error: 'Could not process that name. Please check spelling.' });
        }

        const eligibility = evaluateAdmissionCriteria({ role, program, qualification, entryGrade });

        const registration = await createRegistration({
            fullName,
            personalEmail,
            role,
            department,
            program,
            phone,
            nationalId,
            gender,
            dateOfBirth,
            intake,
            studyMode,
            previousSchool,
            qualification,
            entryGrade,
            nextOfKinName,
            nextOfKinPhone,
            passportPhoto: role === 'student' ? passportPhoto : '',
            eligibility,
            proposedSchoolEmail
        });

        const calculatedFee = role === 'student' ? await getFeeStructureForProgram(program, department) : null;

        res.status(201).json({
            success: true,
            message: `Registration submitted (${registration.referenceNo}). Once reviewed by the Office of the Registrar, you will hear from us at ${personalEmail}.`,
            registration: {
                id: registration.id,
                referenceNo: registration.referenceNo,
                fullName: registration.fullName,
                personalEmail: registration.personalEmail,
                role: registration.role,
                department: registration.department,
                program: registration.program,
                intake: registration.intake,
                eligibility: registration.eligibility,
                calculatedSemesterFee: calculatedFee ? calculatedFee.totalPerSemester : null,
                status: registration.status
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- REGISTRAR / ICT / SUPER ADMIN: View registrations ---- */
router.get('/', ...requireRole('admin', 'registrar', 'ict'), async (req, res) => {
    try {
        const status = req.query.status ? String(req.query.status).toLowerCase() : 'all';
        const [list, feeStructures, majors, schools] = await Promise.all([
            listRegistrations({ status }),
            listFeeStructures(),
            listMajors(),
            listSchools()
        ]);
        const upgraded = await Promise.all(list.map((reg) => ensureSequentialStudentNumber(reg)));

        // Hide issuedPassword from Registrar (SoD: only ICT & Super Admin see account passwords)
        const canSeeSecrets = req.user.role === 'admin' || req.user.role === 'ict';
        const sanitized = upgraded.map((reg) => {
            const feeStructure = reg.role === 'student'
                ? matchFeeStructureFromList(feeStructures, reg.program, reg.department, majors, schools)
                : null;
            const enriched = enrichRegistration(reg, feeStructure);
            if (!canSeeSecrets) {
                delete enriched.issuedPassword;
                delete enriched.shareableEmail;
            }
            return enriched;
        });

        res.json({
            success: true,
            smtpConfigured: isMailerConfigured(),
            staffEmailDomain: STAFF_EMAIL_DOMAIN,
            registrations: sanitized
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- STAGE 1 (REGISTRAR / SUPER ADMIN): Admit applicant, assign sequential Reg No & send Offer Email + A4 Letter ---- */
router.post('/:id/admit', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const reg = await getRegistrationById(req.params.id);
        if (!reg) {
            return res.status(404).json({ success: false, error: 'Registration record not found.' });
        }
        if (['admitted', 'provisioned', 'approved'].includes(reg.status)) {
            return res.status(409).json({ success: false, error: 'This applicant has already been admitted.' });
        }

        const needsSeq = (reg.role === 'student' || reg.role === 'faculty')
            ? !/^\d{10}$/.test(String(reg.studentId || '').trim())
            : !reg.studentId;
        const registrationNumber = needsSeq ? await nextRegistrationNumber(reg.role, 'faculty') : reg.studentId;
        const now = new Date().toISOString();
        const forOffer = {
            ...reg,
            status: 'admitted',
            studentId: registrationNumber,
            admittedBy: req.user.email || req.user.name || 'registrar',
            admittedAt: now,
            admissionEmailSentAt: now
        };

        const [feeStructure, allFeeRaw, orientation, calendar] = reg.role === 'student'
            ? await Promise.all([
                getFeeStructureForProgram(reg.program, reg.department),
                listFeeStructures(),
                getOrientationProgram(),
                getAcademicCalendar()
            ])
            : [null, [], null, null];
        const allFeeStructures = reg.role === 'student'
            ? allFeeRaw.filter((f) => f.scope === 'school' && f.published !== false)
            : [];
        const emailResult = await sendAdmissionOfferEmail(forOffer, feeStructure, allFeeStructures, { orientation, calendar });

        const attachedDocuments = reg.role === 'student'
            ? [
                'Admission Letter (Registrar)',
                ...(feeStructure ? ['Official Fee Structure (Office of the Finance Director)'] : []),
                '5-Day Orientation Program (Registrar)',
                'Full-Year Academic Calendar (Registrar)'
            ]
            : ['Appointment Approval Notice'];

        const updated = await updateRegistration(reg.id, {
            status: 'admitted',
            studentId: registrationNumber,
            admittedBy: forOffer.admittedBy,
            admittedAt: now,
            attachedFeeIssuedBy: feeStructure ? 'Office of the Finance Director' : '',
            attachedDocuments,
            admissionEmailStatus: emailResult.sent
                ? 'sent'
                : (emailResult.mode === 'failed' ? 'failed' : 'not_configured'),
            admissionEmailError: emailResult.sent ? '' : (emailResult.reason || ''),
            admissionEmailSentAt: emailResult.sent ? now : ''
        });

        res.json({
            success: true,
            message: emailResult.sent
                ? `Admitted! Reg No. ${registrationNumber} assigned. Admission Letter${feeStructure ? ', Finance Fee Structure' : ''}, 5-Day Orientation Program & Full-Year Academic Calendar emailed to ${reg.personalEmail}. Ready for ICT provisioning.`
                : `Admitted! Reg No. ${registrationNumber} assigned and queued for ICT provisioning. (${emailResult.reason || 'SMTP not connected yet.'})`,
            registration: enrichRegistration(updated, feeStructure),
            emailResult
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- REGISTRAR / SUPER ADMIN: Resend Offer of Admission Email + A4 Letter ---- */
router.post('/:id/resend-admission-email', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const regRaw = await getRegistrationById(req.params.id);
        if (!regRaw || !['admitted', 'provisioned', 'approved'].includes(regRaw.status)) {
            return res.status(404).json({ success: false, error: 'Admitted registration not found.' });
        }
        const reg = await ensureSequentialStudentNumber(regRaw);

        const now = new Date().toISOString();
        const [feeStructure, allFeeRaw, orientation, calendar] = reg.role === 'student'
            ? await Promise.all([
                getFeeStructureForProgram(reg.program, reg.department),
                listFeeStructures(),
                getOrientationProgram(),
                getAcademicCalendar()
            ])
            : [null, [], null, null];
        const allFeeStructures = reg.role === 'student'
            ? allFeeRaw.filter((f) => f.scope === 'school' && f.published !== false)
            : [];
        const emailResult = await sendAdmissionOfferEmail(
            { ...reg, admissionEmailSentAt: now },
            feeStructure,
            allFeeStructures,
            { orientation, calendar }
        );

        const updated = await updateRegistration(reg.id, {
            attachedFeeIssuedBy: feeStructure ? 'Office of the Finance Director' : '',
            admissionEmailStatus: emailResult.sent
                ? 'sent'
                : (emailResult.mode === 'failed' ? 'failed' : 'not_configured'),
            admissionEmailError: emailResult.sent ? '' : (emailResult.reason || ''),
            admissionEmailSentAt: emailResult.sent ? now : (reg.admissionEmailSentAt || '')
        });

        res.json({
            success: true,
            message: emailResult.sent
                ? `Admission pack (Offer Letter${feeStructure ? ', Finance Fee Structure' : ''}, 5-Day Orientation Program & Full-Year Academic Calendar) resent to ${reg.personalEmail}.`
                : (emailResult.reason || 'Could not send email.'),
            registration: enrichRegistration(updated, feeStructure),
            emailResult
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- STAGE 2 (ICT / SUPER ADMIN): Provision @svu.ac.ke account & password for admitted applicants ---- */
async function handleProvision(req, res) {
    try {
        const reg = await getRegistrationById(req.params.id);
        if (!reg) {
            return res.status(404).json({ success: false, error: 'Registration record not found.' });
        }
        if (['provisioned', 'approved'].includes(reg.status)) {
            return res.status(409).json({ success: false, error: 'Portal account has already been issued for this applicant.' });
        }
        if (reg.status !== 'admitted') {
            return res.status(400).json({
                success: false,
                error: 'Segregation of Duties: ICT can only issue portal accounts after the Office of the Registrar admits the applicant.'
            });
        }

        const schoolEmail = await resolveUniqueSchoolEmail(reg.fullName);
        if (!schoolEmail) {
            return res.status(400).json({ success: false, error: 'Could not generate a valid school email.' });
        }

        const needsStudentSeq = (reg.role === 'student' || reg.role === 'faculty')
            ? !/^\d{10}$/.test(String(reg.studentId || '').trim())
            : !reg.studentId;
        const studentId = needsStudentSeq ? await nextRegistrationNumber(reg.role, 'faculty') : reg.studentId;

        const customPassword = req.body?.password ? String(req.body.password).trim() : '';
        if (customPassword && customPassword.length < 8) {
            return res.status(400).json({ success: false, error: 'Issued password must be at least 8 characters.' });
        }
        // Official default SVU password format: <RegistrationOrStaffNumber>.Sv (e.g. 2026100001.Sv / 2026200021.Sv)
        const password = customPassword || ((reg.role === 'student' || reg.role === 'faculty')
            ? buildDefaultSchoolPassword(studentId)
            : generatePassword(10));

        const userRecord = await admin.auth().createUser({
            email: schoolEmail,
            password,
            displayName: reg.fullName,
            emailVerified: true
        });

        await admin.auth().setCustomUserClaims(userRecord.uid, { role: reg.role });

        const emergencyContact = [reg.nextOfKinName, reg.nextOfKinPhone].filter(Boolean).join(' — ');
        if (reg.role === 'student') {
            await ensureStudentInitialized(
                { uid: userRecord.uid, email: schoolEmail, name: reg.fullName },
                {
                    studentId,
                    name: reg.fullName,
                    department: reg.department || 'School of Computing & Technology',
                    program: reg.program || 'BSc. Software Engineering',
                    phone: reg.phone || '',
                    emergencyContact,
                    personalEmail: reg.personalEmail || '',
                    passportPhoto: reg.passportPhoto || ''
                }
            );
            await updateStudentProfile(userRecord.uid, {
                name: reg.fullName,
                department: reg.department || 'School of Computing & Technology',
                program: reg.program || 'BSc. Software Engineering',
                phone: reg.phone || '',
                emergencyContact,
                personalEmail: reg.personalEmail || '',
                passportPhoto: reg.passportPhoto || ''
            });
        }

        if (reg.role === 'faculty') {
            const allSchools = await listSchools().catch(() => []);
            const deptLow = String(reg.department || '').toLowerCase();
            const matchedSchool = allSchools.find((s) =>
                deptLow.includes(String(s.id || '').toLowerCase()) ||
                deptLow.includes(String(s.name || '').toLowerCase()) ||
                (deptLow.includes('computer') || deptLow.includes('software') || deptLow.includes('data')) && s.id === 'sst' ||
                deptLow.includes('business') && s.id === 'sbe' ||
                (deptLow.includes('humanities') || deptLow.includes('communication') || deptLow.includes('media')) && s.id === 'shss' ||
                (deptLow.includes('nursing') || deptLow.includes('health')) && s.id === 'snhs' ||
                (deptLow.includes('engineering') || deptLow.includes('math')) && s.id === 'seas'
            );
            await saveLecturer({
                name: reg.fullName,
                staffNumber: studentId,
                email: schoolEmail,
                personalEmail: reg.personalEmail || '',
                phone: reg.phone || '',
                schoolId: matchedSchool?.id || 'sst',
                employmentType: 'faculty',
                title: 'Lecturer',
                specialization: reg.department || '',
                uid: userRecord.uid,
                accountProvisioned: true,
                issuedPassword: password
            }, req.user.email || 'ict').catch(() => {});
        }

        if (db) {
            await db.collection('users').doc(userRecord.uid).set({
                email: schoolEmail,
                personalEmail: reg.personalEmail,
                displayName: reg.fullName,
                role: reg.role,
                department: reg.department || '',
                program: reg.program || '',
                phone: reg.phone || '',
                studentId,
                passportPhoto: reg.passportPhoto || '',
                registrationRef: reg.referenceNo,
                createdAt: new Date().toISOString(),
                provisionedBy: req.user.email || req.user.uid
            }, { merge: true });
        }

        const now = new Date().toISOString();
        const emailResult = await sendCredentialEmail({
            fullName: reg.fullName,
            role: reg.role,
            personalEmail: reg.personalEmail,
            schoolEmail,
            issuedPassword: password,
            studentId,
            referenceNo: reg.referenceNo
        });

        const updated = await updateRegistration(reg.id, {
            status: 'provisioned',
            studentId,
            schoolEmail,
            issuedPassword: password,
            issuedUid: userRecord.uid,
            provisionedBy: req.user.email || req.user.name || 'ict',
            provisionedAt: now,
            emailDeliveryStatus: emailResult.sent
                ? 'sent'
                : (emailResult.mode === 'failed' ? 'failed' : 'not_configured'),
            emailError: emailResult.sent ? '' : (emailResult.reason || ''),
            emailSentAt: emailResult.sent ? now : ''
        });

        res.json({
            success: true,
            message: emailResult.sent
                ? `Account provisioned! ${schoolEmail} created and credentials emailed from ICT to ${reg.personalEmail}.`
                : `Account provisioned! ${schoolEmail} created. (${emailResult.reason || 'Connect SMTP to email credentials.'})`,
            registration: enrichRegistration(updated),
            emailResult
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
}

router.post('/:id/provision', ...requireRole('admin', 'ict'), handleProvision);
router.post('/:id/approve', ...requireRole('admin', 'ict'), handleProvision);

/* ---- ICT / SUPER ADMIN: Resend Portal Credentials Email ---- */
router.post('/:id/resend-email', ...requireRole('admin', 'ict'), async (req, res) => {
    try {
        const reg = await getRegistrationById(req.params.id);
        if (!reg || !['provisioned', 'approved'].includes(reg.status)) {
            return res.status(404).json({ success: false, error: 'Provisioned account not found.' });
        }

        const emailResult = await sendCredentialEmail({
            fullName: reg.fullName,
            role: reg.role,
            personalEmail: reg.personalEmail,
            schoolEmail: reg.schoolEmail,
            issuedPassword: reg.issuedPassword,
            studentId: reg.studentId || '',
            referenceNo: reg.referenceNo
        });

        const now = new Date().toISOString();
        const updated = await updateRegistration(reg.id, {
            emailDeliveryStatus: emailResult.sent
                ? 'sent'
                : (emailResult.mode === 'failed' ? 'failed' : 'not_configured'),
            emailError: emailResult.sent ? '' : (emailResult.reason || ''),
            emailSentAt: emailResult.sent ? now : (reg.emailSentAt || '')
        });

        res.json({
            success: true,
            message: emailResult.sent
                ? `Credentials emailed from ICT to ${reg.personalEmail}.`
                : (emailResult.reason || 'SMTP not configured.'),
            registration: enrichRegistration(updated),
            emailResult
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- REGISTRAR / SUPER ADMIN: Reject pending registration ---- */
router.post('/:id/reject', ...requireRole('admin', 'registrar'), async (req, res) => {
    try {
        const reg = await getRegistrationById(req.params.id);
        if (!reg) {
            return res.status(404).json({ success: false, error: 'Registration not found.' });
        }
        if (['admitted', 'provisioned', 'approved'].includes(reg.status)) {
            return res.status(409).json({ success: false, error: 'Already admitted registrations cannot be rejected.' });
        }

        const updated = await updateRegistration(reg.id, {
            status: 'rejected',
            rejectionReason: String(req.body?.reason || '').trim(),
            rejectedBy: req.user.email || req.user.name || 'registrar',
            rejectedAt: new Date().toISOString()
        });

        res.json({
            success: true,
            message: 'Registration rejected.',
            registration: updated
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
