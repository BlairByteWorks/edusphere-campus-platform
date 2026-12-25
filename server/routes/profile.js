/* ===========================
   STUDENT PROFILE & DIGITAL ID CARD ROUTES
   Savannah Valley University — Powered by EduSphere
   =========================== */

const express = require('express');
const { admin, isAdminConfigured } = require('../config/firebase-admin');
const { requireAuth } = require('../middleware/auth');
const {
    CURRENT_SEMESTER,
    getCourses,
    getMandatoryFees,
    listSchools,
    listMajors,
    listFeeStructures,
    resolveStudentSchool,
    ensureStudentInitialized,
    updateStudentProfile,
    findRegistrationByUid,
    updateRegistration,
    getFeeStructureForProgram
} = require('../services/data-store');
const { calculateTermGPA, getAcademicStanding } = require('../utils/gpa');
const { buildFeeBreakdown, evaluateFinancialClearance } = require('./academics');

const router = express.Router();

function computeAcademicSummary(terms = []) {
    let totalQualityPoints = 0;
    let totalCredits = 0;

    for (const term of terms) {
        const stats = calculateTermGPA(term.courses || []);
        totalQualityPoints += stats.qualityPoints;
        totalCredits += stats.credits;
    }

    const cgpa = totalCredits > 0 ? Number((totalQualityPoints / totalCredits).toFixed(2)) : 0.0;
    const standing = getAcademicStanding(cgpa, totalCredits);
    return { cgpa, totalCredits, standing };
}

function enrichProfile(profile) {
    const studentId = profile.studentId || 'SVU-2026-0000';
    const uid = String(profile.uid || '00000000');
    return {
        ...profile,
        department: profile.department || 'School of Computing & Engineering',
        phone: profile.phone || '',
        emergencyContact: profile.emergencyContact || '',
        validThrough: '2026-12-31',
        cardStatus: 'Active',
        libraryBarcode: `SVU-${studentId.replace(/[^A-Z0-9]/g, '')}`,
        qrPayload: `SVU|ID|${studentId}|${uid.slice(0, 8)}`
    };
}

router.get('/', requireAuth, async (req, res) => {
    try {
        const [record, allCourses, mandatoryFees, regRecord, schools, majors, feeStructures] = await Promise.all([
            ensureStudentInitialized(req.user),
            getCourses(),
            getMandatoryFees(),
            findRegistrationByUid(req.user.uid),
            listSchools(),
            listMajors(),
            listFeeStructures()
        ]);

        const registeredIds = new Set(record.registeredCourseIds || []);
        const registeredCourses = allCourses.filter((c) => registeredIds.has(c.id));
        const totalCredits = registeredCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
        const academic = computeAcademicSummary(record.transcriptTerms || []);
        const studentSchool = resolveStudentSchool(record.profile, schools, majors);
        const studentSchoolId = studentSchool?.id || '';
        const schoolFeeStructure = (feeStructures || []).find((f) =>
            f.scope === 'school' && String(f.schoolId || '').toLowerCase() === studentSchoolId
        ) || null;
        const fees = buildFeeBreakdown(registeredCourses, mandatoryFees, record.payments || [], {
            feeStructures,
            studentSchoolId
        });
        const clearance = evaluateFinancialClearance(record, fees, schoolFeeStructure);

        const rawProfile = record.profile || {};
        const mergedPhoto = rawProfile.passportPhoto || regRecord?.passportPhoto || '';
        const enrichedProfile = enrichProfile({ ...rawProfile, passportPhoto: mergedPhoto });
        const admission = regRecord
            ? { ...regRecord, passportPhoto: regRecord.passportPhoto || mergedPhoto }
            : {
                fullName: enrichedProfile.name,
                studentId: enrichedProfile.studentId,
                personalEmail: enrichedProfile.email,
                schoolEmail: enrichedProfile.email,
                phone: enrichedProfile.phone,
                program: enrichedProfile.program,
                department: enrichedProfile.department,
                passportPhoto: mergedPhoto,
                intake: CURRENT_SEMESTER,
                studyMode: 'Full-Time (On-Campus)',
                approvedAt: enrichedProfile.createdAt || new Date().toISOString()
            };
        const feeStructure = await getFeeStructureForProgram(
            admission.program || enrichedProfile.program,
            admission.department || enrichedProfile.department
        );

        res.json({
            success: true,
            profile: enrichedProfile,
            admission,
            feeStructure: feeStructure || null,
            clearance,
            summary: {
                semester: CURRENT_SEMESTER,
                registeredCount: registeredCourses.length,
                totalCredits,
                cgpa: academic.cgpa,
                standing: academic.standing,
                feeBalance: fees.balance,
                totalBilled: fees.totalBilled,
                totalPaid: fees.totalPaid,
                currency: 'KES'
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.patch('/', requireAuth, async (req, res) => {
    try {
        await ensureStudentInitialized(req.user);
        const allowed = ['name', 'program', 'department', 'yearOfStudy', 'phone', 'emergencyContact', 'passportPhoto'];
        const updates = {};

        for (const field of allowed) {
            if (req.body && req.body[field] !== undefined) {
                updates[field] = String(req.body[field]).trim();
            }
        }

        if (updates.passportPhoto) {
            const validPhoto = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(updates.passportPhoto);
            if (!validPhoto || updates.passportPhoto.length > 450000) {
                return res.status(400).json({ success: false, error: 'Passport photograph must be a valid image under 320 KB.' });
            }
        }

        if (updates.name !== undefined && updates.name.length < 2) {
            return res.status(400).json({ success: false, error: 'Full name must be at least 2 characters.' });
        }

        const updated = await updateStudentProfile(req.user.uid, updates);
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Student profile not found.' });
        }

        res.json({
            success: true,
            message: 'Profile updated successfully.',
            profile: enrichProfile(updated)
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Self-service password change (students can change from <RegNo>.Sv to any password they prefer)
router.post('/change-password', requireAuth, async (req, res) => {
    try {
        const newPassword = String(req.body?.newPassword || '').trim();
        if (newPassword.length < 8) {
            return res.status(400).json({ success: false, error: 'New password must be at least 8 characters long.' });
        }
        if (isAdminConfigured) {
            await admin.auth().updateUser(req.user.uid, { password: newPassword });
        }
        const reg = await findRegistrationByUid(req.user.uid);
        if (reg?.id) {
            await updateRegistration(reg.id, { issuedPassword: newPassword });
        }
        res.json({
            success: true,
            message: 'Your portal password has been updated successfully. Use your new password next time you sign in.'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
