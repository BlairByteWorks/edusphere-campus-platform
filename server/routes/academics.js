/* ===========================
   ACADEMICS API ROUTES
   Courses, Enrollment, Clash Checks, Timetable, Transcript & Datasheet
   =========================== */

const express = require('express');
const crypto = require('crypto');
const { requireAuth } = require('../middleware/auth');
const {
    CURRENT_SEMESTER,
    FEE_DUE_DATE,
    MAX_COURSES_PER_TERM,
    MAX_CREDITS_PER_TERM,
    MAX_CLASS_CAPACITY,
    getCourses,
    listSchools,
    listMajors,
    listLectureRooms,
    listLecturers,
    adjustCourseEnrollmentCount,
    resolveStudentSchool,
    ensureStudentInitialized,
    saveStudentRecord,
    getMandatoryFees,
    listFeeStructures,
    listGradeSubmissions,
    getOrientationProgram,
    FINANCE_CONTACT_INFO
} = require('../services/data-store');
const {
    calculateTermGPA,
    enrichCourseWithPoints,
    getAcademicStanding,
    checkScheduleConflict
} = require('../utils/gpa');
const { buildStudentDatasheetXlsx } = require('../utils/xlsx-generator');

const router = express.Router();

function resolveCourseUnitPricing(course = {}, feeStructures = [], fallbackSchoolId = '') {
    const credits = Math.max(1, Number(course.credits) || 3);
    const sid = String(course.schoolId || fallbackSchoolId || '').trim().toLowerCase();
    const schoolFee = sid
        ? (feeStructures || []).find((f) =>
            f.scope === 'school' && (
                String(f.schoolId || '').toLowerCase() === sid ||
                String(f.id || '').toLowerCase() === `school-${sid}`
            )
        )
        : null;

    if (schoolFee && Number(schoolFee.ratePerUnit) > 0) {
        const rate = Number(schoolFee.ratePerUnit);
        if (schoolFee.billingBasis === 'per_course') {
            return {
                unitRate: Math.round(rate / credits),
                tuitionFee: rate,
                billingBasis: 'per_course',
                feeStructureId: schoolFee.id || ''
            };
        }
        return {
            unitRate: rate,
            tuitionFee: rate * credits,
            billingBasis: 'per_unit',
            feeStructureId: schoolFee.id || ''
        };
    }

    const fallbackFee = Math.max(0, Number(course.tuitionFee) || 0);
    return {
        unitRate: credits > 0 ? Math.round(fallbackFee / credits) : 0,
        tuitionFee: fallbackFee,
        billingBasis: 'per_unit',
        feeStructureId: ''
    };
}

function buildFeeBreakdown(registeredCourses, mandatoryFees, payments, options = {}) {
    const feeStructures = Array.isArray(options.feeStructures) ? options.feeStructures : [];
    const studentSchoolId = String(options.studentSchoolId || '').trim().toLowerCase();

    const tuitionItems = (registeredCourses || []).map((c) => {
        const pricing = resolveCourseUnitPricing(c, feeStructures, studentSchoolId);
        const credits = Math.max(1, Number(c.credits) || 3);
        return {
            code: c.code,
            title: c.title,
            label: `${c.code} — ${c.title}`,
            credits,
            unitRate: pricing.unitRate,
            schoolCode: c.schoolCode || '',
            amount: pricing.tuitionFee
        };
    });

    const studentSchoolFee = studentSchoolId
        ? feeStructures.find((f) =>
            f.scope === 'school' && (
                String(f.schoolId || '').toLowerCase() === studentSchoolId ||
                String(f.id || '').toLowerCase() === `school-${studentSchoolId}`
            )
        )
        : null;

    const effectiveStatutoryFees = (studentSchoolFee && Array.isArray(studentSchoolFee.statutoryFees) && studentSchoolFee.statutoryFees.length > 0)
        ? studentSchoolFee.statutoryFees
        : (mandatoryFees || []);

    // Fees are only billed once the student has registered for at least one course
    const hasRegisteredCourses = tuitionItems.length > 0;
    const billedStatutoryFees = hasRegisteredCourses ? effectiveStatutoryFees : [];

    const tuitionTotal = tuitionItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const mandatoryTotal = billedStatutoryFees.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
    const totalBilled = tuitionTotal + mandatoryTotal;
    const totalPaid = (payments || [])
        .filter((p) => String(p.status || '').toLowerCase() === 'verified')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const pendingTotal = (payments || [])
        .filter((p) => String(p.status || '').toLowerCase() === 'pending')
        .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const balance = Math.max(0, totalBilled - totalPaid);
    const creditBalance = totalPaid > totalBilled ? totalPaid - totalBilled : 0;

    return {
        currency: 'KES',
        semester: CURRENT_SEMESTER,
        dueDate: FEE_DUE_DATE,
        hasRegisteredCourses,
        tuitionItems,
        mandatoryFees: billedStatutoryFees,
        scheduledStatutoryFees: effectiveStatutoryFees,
        tuitionTotal,
        mandatoryTotal,
        totalBilled,
        totalPaid,
        pendingTotal,
        balance,
        creditBalance,
        financeContacts: FINANCE_CONTACT_INFO
    };
}

/**
 * Evaluates whether a student is financially cleared to register courses.
 * Rules:
 * - Incoming (first-semester) students with no completed terms may register without upfront payment
 *   (unless placed on an explicit Financial Hold by the Office of the Finance Director).
 * - Continuing students (1+ completed semesters) must have at least 50% of semester fees verified
 *   OR explicit clearance from the Office of the Finance Director.
 * - A manual Financial Hold always blocks registration regardless of status or balance.
 */
function evaluateFinancialClearance(record = {}, fees = {}, schoolFeeStructure = null) {
    const completedTermsCount = Array.isArray(record.transcriptTerms)
        ? record.transcriptTerms.filter((t) => Array.isArray(t.courses) && t.courses.length > 0).length
        : 0;
    const isIncomingStudent = completedTermsCount === 0;

    const target = Number(schoolFeeStructure?.totalPerSemester) > 0
        ? Number(schoolFeeStructure.totalPerSemester)
        : Math.max(Number(fees.totalBilled) || 0, 1);
    const requiredMinimum50 = Math.ceil(target * 0.5);
    const verifiedPaid = Math.max(0, Number(fees.totalPaid) || 0);
    const pendingPaid = Math.max(0, Number(fees.pendingTotal) || 0);
    const verifiedPercent = target > 0 ? Math.min(100, Math.round((verifiedPaid / target) * 100)) : 0;
    const shortfallTo50 = Math.max(0, requiredMinimum50 - verifiedPaid);

    const manual = record.clearance || {};
    const manualStatus = String(manual.status || '').toLowerCase();
    const isHold = manualStatus === 'hold';
    const isManualCleared = manualStatus === 'cleared';
    const meets50Percent = verifiedPaid >= requiredMinimum50;
    const canRegister = !isHold && (isIncomingStudent || isManualCleared || meets50Percent);
    const status = isHold ? 'hold' : (canRegister ? 'cleared' : 'pending');

    let reason = '';
    if (isHold) {
        reason = `Registration blocked by Financial Hold${manual.note ? `: ${manual.note}` : ''}. Please contact the Office of the Finance Director (+254 700 100 320 / finance@svu.ac.ke).`;
    } else if (meets50Percent) {
        reason = `Cleared: ${verifiedPercent}% (KES ${Math.round(verifiedPaid).toLocaleString('en-KE')}) of semester fees verified.`;
    } else if (isManualCleared) {
        reason = `Cleared by the Office of the Finance Director${manual.note ? `: ${manual.note}` : ' (special approval)'}.`;
    } else if (isIncomingStudent) {
        reason = 'First-semester registration is open for incoming students. Your semester fee balance will appear once you add your first course; subsequent semesters require at least 50% fee clearance.';
    } else {
        const pendingNote = pendingPaid > 0
            ? ` You have KES ${Math.round(pendingPaid).toLocaleString('en-KE')} awaiting Finance verification.`
            : '';
        reason = `Financial clearance required: continuing students must pay at least 50% (KES ${Math.round(requiredMinimum50).toLocaleString('en-KE')}) of semester fees before registering courses. Verified paid: KES ${Math.round(verifiedPaid).toLocaleString('en-KE')} (${verifiedPercent}%). Shortfall: KES ${Math.round(shortfallTo50).toLocaleString('en-KE')}.${pendingNote} Contact the Office of the Finance Director (+254 700 100 320 / finance@svu.ac.ke) if you need special clearance.`;
    }

    return {
        status,
        canRegister,
        isIncomingStudent,
        completedTermsCount,
        meets50Percent,
        isManualCleared,
        isHold,
        semesterFeeTarget: target,
        requiredMinimum50,
        verifiedPaid,
        pendingPaid,
        verifiedPercent,
        shortfallTo50,
        note: manual.note || '',
        clearedBy: manual.clearedBy || '',
        updatedAt: manual.updatedAt || '',
        reason
    };
}

function escapeCsvCell(val) {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function buildLookupMaps(schools = [], rooms = [], lecturers = []) {
    const schoolMap = new Map(schools.map((s) => [String(s.id || '').toLowerCase(), s]));
    const roomById = new Map(rooms.map((r) => [String(r.id || '').toLowerCase(), r]));
    const roomByName = new Map(rooms.map((r) => [String(r.name || '').trim().toLowerCase(), r]));
    const lecById = new Map(lecturers.map((l) => [String(l.id || '').toLowerCase(), l]));
    const lecByEmail = new Map(lecturers.map((l) => [String(l.email || '').trim().toLowerCase(), l]));
    const lecByName = new Map(lecturers.map((l) => [String(l.name || '').trim().toLowerCase(), l]));
    return { schoolMap, roomById, roomByName, lecById, lecByEmail, lecByName };
}

function enrichCourse(course, maps, feeStructures = []) {
    const { schoolMap, roomById, roomByName, lecById, lecByEmail, lecByName } = maps;
    const room =
        (course.roomId && roomById.get(String(course.roomId).toLowerCase())) ||
        (course.room && roomByName.get(String(course.room).trim().toLowerCase())) ||
        null;
    const lec =
        (course.lecturerId && lecById.get(String(course.lecturerId).toLowerCase())) ||
        (course.lecturerEmail && lecByEmail.get(String(course.lecturerEmail).trim().toLowerCase())) ||
        (course.lecturer && lecByName.get(String(course.lecturer).trim().toLowerCase())) ||
        null;
    const resolvedSchoolId = String(course.schoolId || room?.schoolId || lec?.schoolId || '').toLowerCase();
    const school = resolvedSchoolId ? schoolMap.get(resolvedSchoolId) : null;
    const pricing = resolveCourseUnitPricing({ ...course, schoolId: resolvedSchoolId }, feeStructures, resolvedSchoolId);

    const capacity = Math.min(MAX_CLASS_CAPACITY, Number(course.capacity) || 40);
    const enrolledCount = Math.max(0, Number(course.enrolledCount) || 0);
    const seatsLeft = Math.max(0, capacity - enrolledCount);
    const fillPercent = capacity > 0 ? Math.min(100, Math.round((enrolledCount / capacity) * 100)) : 100;
    const isFull = seatsLeft <= 0;
    const availabilityStatus = isFull ? 'full' : (seatsLeft <= 5 ? 'almost_full' : 'open');

    return {
        ...course,
        schoolId: resolvedSchoolId || school?.id || '',
        schoolCode: school?.code || '',
        schoolName: school?.name || '',
        roomCode: room?.code || '',
        roomType: room?.type || 'Lecture Room',
        roomBuilding: room?.building || '',
        roomCapacity: room?.capacity ? Math.min(MAX_CLASS_CAPACITY, Number(room.capacity)) : capacity,
        lecturerType: course.lecturerType || lec?.employmentType || 'faculty',
        unitRate: pricing.unitRate,
        tuitionFee: pricing.tuitionFee,
        capacity,
        enrolledCount,
        seatsLeft,
        fillPercent,
        isFull,
        availabilityStatus
    };
}

// Public/Auth catalog browsing (enriched with school, room, lecturer, unit pricing & seat availability)
router.get('/courses', async (req, res) => {
    try {
        const search = String(req.query.search || '').trim().toLowerCase();
        const department = String(req.query.department || '').trim();
        const schoolId = String(req.query.schoolId || '').trim().toLowerCase();
        const availability = String(req.query.availability || 'all').trim().toLowerCase();

        const [rawCourses, rawSchools, rooms, lecturers, feeStructures] = await Promise.all([
            getCourses(),
            listSchools(),
            listLectureRooms(),
            listLecturers(),
            listFeeStructures()
        ]);

        const maps = buildLookupMaps(rawSchools, rooms, lecturers);
        const allEnriched = rawCourses.map((c) => enrichCourse(c, maps, feeStructures));

        const schools = rawSchools.map((s) => {
            const sid = String(s.id || '').toLowerCase();
            const sCourses = allEnriched.filter((c) => c.schoolId === sid);
            const fullCourses = sCourses.filter((c) => c.isFull).length;
            return {
                id: s.id,
                code: s.code,
                name: s.name,
                totalCourses: sCourses.length,
                openCourses: sCourses.length - fullCourses,
                fullCourses
            };
        });

        let courses = allEnriched;
        if (schoolId && schoolId !== 'all') {
            courses = courses.filter((c) => c.schoolId === schoolId);
        }
        if (department && department !== 'all') {
            courses = courses.filter((c) => String(c.department || '').toLowerCase() === department.toLowerCase());
        }
        if (availability === 'open') {
            courses = courses.filter((c) => !c.isFull);
        } else if (availability === 'full') {
            courses = courses.filter((c) => c.isFull);
        }
        if (search) {
            courses = courses.filter((c) =>
                `${c.code} ${c.title} ${c.lecturer} ${c.department} ${c.schoolName} ${c.schoolCode} ${c.room} ${c.roomCode}`.toLowerCase().includes(search)
            );
        }

        const departments = Array.from(new Set(allEnriched.map((c) => c.department).filter(Boolean))).sort();
        res.json({
            success: true,
            semester: CURRENT_SEMESTER,
            maxClassCapacity: MAX_CLASS_CAPACITY,
            schools,
            departments,
            courses
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get current student's enrollments + detected school + live semester fee breakdown
router.get('/enrollments', requireAuth, async (req, res) => {
    try {
        const [allCourses, schools, majors, rooms, lecturers, mandatoryFees, feeStructures, record] = await Promise.all([
            getCourses(),
            listSchools(),
            listMajors(),
            listLectureRooms(),
            listLecturers(),
            getMandatoryFees(),
            listFeeStructures(),
            ensureStudentInitialized(req.user)
        ]);

        const maps = buildLookupMaps(schools, rooms, lecturers);
        const registeredIds = new Set(record.registeredCourseIds || []);
        const registeredCourses = allCourses
            .filter((c) => registeredIds.has(c.id))
            .map((c) => enrichCourse(c, maps, feeStructures));
        const totalCredits = registeredCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
        const studentSchool = resolveStudentSchool(record.profile, schools, majors);
        const fees = buildFeeBreakdown(registeredCourses, mandatoryFees, record.payments, {
            feeStructures,
            studentSchoolId: studentSchool?.id || ''
        });
        const schoolFeeStructure = (feeStructures || []).find((f) =>
            f.scope === 'school' && String(f.schoolId || '').toLowerCase() === String(studentSchool?.id || '').toLowerCase()
        ) || null;
        const clearance = evaluateFinancialClearance(record, fees, schoolFeeStructure);

        res.json({
            success: true,
            student: record.profile,
            studentSchool,
            semester: CURRENT_SEMESTER,
            maxCourses: MAX_COURSES_PER_TERM,
            maxCredits: MAX_CREDITS_PER_TERM,
            totalCredits,
            courses: registeredCourses,
            fees,
            clearance
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Register a course (server-side validation: duplicates, capacity, max credits, time clash)
router.post('/enrollments', requireAuth, async (req, res) => {
    try {
        const courseId = String(req.body?.courseId || '').trim();
        if (!courseId) {
            return res.status(400).json({ success: false, error: 'Course ID is required.' });
        }

        const [allCourses, schools, majors, mandatoryFees, feeStructures, record] = await Promise.all([
            getCourses(),
            listSchools(),
            listMajors(),
            getMandatoryFees(),
            listFeeStructures(),
            ensureStudentInitialized(req.user)
        ]);

        const target = allCourses.find((c) => c.id === courseId);
        if (!target) {
            return res.status(404).json({ success: false, error: 'Course not found.' });
        }

        const registeredIds = record.registeredCourseIds || [];
        if (registeredIds.includes(courseId)) {
            return res.status(409).json({ success: false, error: `You are already registered for ${target.code}.` });
        }

        const cap = Math.min(MAX_CLASS_CAPACITY, Number(target.capacity) || 40);
        const currentEnrolled = Math.max(0, Number(target.enrolledCount) || 0);
        if (currentEnrolled >= cap) {
            return res.status(409).json({
                success: false,
                error: `${target.code} is full (${currentEnrolled}/${cap} seats filled). Please select another open class.`
            });
        }

        const registeredCourses = allCourses.filter((c) => registeredIds.includes(c.id));
        const studentSchool = resolveStudentSchool(record.profile, schools, majors);
        const schoolFeeStructure = (feeStructures || []).find((f) =>
            f.scope === 'school' && String(f.schoolId || '').toLowerCase() === String(studentSchool?.id || '').toLowerCase()
        ) || null;
        const currentFees = buildFeeBreakdown(registeredCourses, mandatoryFees, record.payments, {
            feeStructures,
            studentSchoolId: studentSchool?.id || ''
        });
        const clearance = evaluateFinancialClearance(record, currentFees, schoolFeeStructure);
        if (!clearance.canRegister) {
            return res.status(403).json({
                success: false,
                code: 'FINANCIAL_CLEARANCE_REQUIRED',
                clearance,
                error: clearance.reason
            });
        }

        if (registeredCourses.length >= MAX_COURSES_PER_TERM) {
            return res.status(400).json({
                success: false,
                error: `You may register for a maximum of ${MAX_COURSES_PER_TERM} courses per semester (${MAX_CREDITS_PER_TERM} units). Drop a course first to swap.`
            });
        }

        const currentCredits = registeredCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
        if (currentCredits + Number(target.credits) > MAX_CREDITS_PER_TERM) {
            return res.status(400).json({
                success: false,
                error: `Adding ${target.code} exceeds the maximum limit of ${MAX_CREDITS_PER_TERM} units per semester (${MAX_COURSES_PER_TERM} courses × 3 units).`
            });
        }

        for (const existing of registeredCourses) {
            const conflictDays = checkScheduleConflict(existing, target);
            if (conflictDays) {
                return res.status(409).json({
                    success: false,
                    error: `Time clash on ${conflictDays.join(', ')} with ${existing.code} (${existing.startTime}–${existing.endTime}).`
                });
            }
        }

        const updatedIds = [...registeredIds, courseId];
        await saveStudentRecord(req.user.uid, { registeredCourseIds: updatedIds });
        const nextEnrolled = await adjustCourseEnrollmentCount(courseId, +1);
        const updatedTarget = nextEnrolled !== null ? { ...target, enrolledCount: nextEnrolled } : target;

        const updatedCourses = [...registeredCourses, updatedTarget];
        res.status(201).json({
            success: true,
            message: `Registered for ${target.code} — ${target.title}.`,
            enrolledCount: updatedTarget.enrolledCount,
            totalCredits: currentCredits + Number(target.credits),
            courses: updatedCourses,
            fees: buildFeeBreakdown(updatedCourses, mandatoryFees, record.payments, {
                feeStructures,
                studentSchoolId: studentSchool?.id || ''
            }),
            clearance
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Drop a registered course
router.delete('/enrollments/:courseId', requireAuth, async (req, res) => {
    try {
        const courseId = String(req.params.courseId || '').trim();
        const [allCourses, schools, majors, mandatoryFees, feeStructures, record] = await Promise.all([
            getCourses(),
            listSchools(),
            listMajors(),
            getMandatoryFees(),
            listFeeStructures(),
            ensureStudentInitialized(req.user)
        ]);

        const registeredIds = record.registeredCourseIds || [];
        if (!registeredIds.includes(courseId)) {
            return res.status(404).json({ success: false, error: 'You are not registered for this course.' });
        }

        const updatedIds = registeredIds.filter((id) => id !== courseId);
        await saveStudentRecord(req.user.uid, { registeredCourseIds: updatedIds });
        await adjustCourseEnrollmentCount(courseId, -1);

        const updatedCourses = allCourses.filter((c) => updatedIds.includes(c.id));
        const totalCredits = updatedCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
        const studentSchool = resolveStudentSchool(record.profile, schools, majors);

        res.json({
            success: true,
            message: 'Course dropped and semester fees updated.',
            totalCredits,
            courses: updatedCourses,
            fees: buildFeeBreakdown(updatedCourses, mandatoryFees, record.payments, {
                feeStructures,
                studentSchoolId: studentSchool?.id || ''
            })
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Official & Unofficial 4.0 GPA Academic Transcript (with readiness status for official sealed copy)
router.get('/transcript', requireAuth, async (req, res) => {
    try {
        const [record, allCourses, submissions] = await Promise.all([
            ensureStudentInitialized(req.user),
            getCourses(),
            listGradeSubmissions({ studentUid: req.user.uid })
        ]);

        const terms = (record.transcriptTerms || []).map((term) => {
            const courses = (term.courses || []).map((c) => enrichCourseWithPoints(c));
            const stats = calculateTermGPA(courses);
            return {
                semester: term.semester,
                courses,
                termGPA: stats.gpa,
                termCredits: stats.credits,
                qualityPoints: stats.qualityPoints
            };
        });

        const totalQualityPoints = Number(terms.reduce((s, t) => s + t.qualityPoints, 0).toFixed(2));
        const totalCredits = terms.reduce((s, t) => s + t.termCredits, 0);
        const cgpa = totalCredits > 0 ? Number((totalQualityPoints / totalCredits).toFixed(2)) : 0.0;
        const standing = getAcademicStanding(cgpa, totalCredits);
        const verificationCode = `SVU-TR-${crypto.createHash('sha1').update(req.user.uid).digest('hex').slice(0, 8).toUpperCase()}`;
        const generatedAt = new Date().toISOString();

        // Determine whether ALL current-semester registered course grades are submitted & compiled by Registrar
        const currentTermKey = String(CURRENT_SEMESTER || '').trim().toLowerCase();
        const compiledTerm = terms.find((t) => String(t.semester || '').trim().toLowerCase() === currentTermKey);
        const compiledCodes = new Set((compiledTerm?.courses || []).map((c) => String(c.code || '').trim().toUpperCase()));

        const registeredIds = new Set(record.registeredCourseIds || []);
        const registeredCourses = allCourses.filter((c) => registeredIds.has(c.id));

        const subByCode = new Map();
        let totalPendingSubmissions = 0;
        let lastCompiledAt = '';
        for (const sub of (submissions || [])) {
            const sSemKey = String(sub.semester || '').trim().toLowerCase();
            if (sub.status === 'submitted') totalPendingSubmissions += 1;
            if (sub.status === 'compiled' && sub.compiledAt && sub.compiledAt > lastCompiledAt) {
                lastCompiledAt = sub.compiledAt;
            }
            if (sSemKey === currentTermKey) {
                subByCode.set(String(sub.code || '').trim().toUpperCase(), sub);
            }
        }

        let compiledCount = 0;
        let awaitingRegistrarCount = 0;
        let awaitingLecturerCount = 0;
        let returnedCount = 0;

        const courseChecklist = registeredCourses.map((c) => {
            const codeUpper = String(c.code || '').trim().toUpperCase();
            const sub = subByCode.get(codeUpper);
            let status = 'awaiting_lecturer';
            if (compiledCodes.has(codeUpper)) {
                status = 'compiled';
                compiledCount += 1;
            } else if (sub && sub.status === 'submitted') {
                status = 'awaiting_registrar';
                awaitingRegistrarCount += 1;
            } else if (sub && sub.status === 'returned') {
                status = 'returned';
                returnedCount += 1;
            } else {
                awaitingLecturerCount += 1;
            }
            return {
                id: c.id,
                code: c.code,
                title: c.title,
                lecturer: c.lecturer || 'TBA',
                credits: Number(c.credits) || 3,
                status
            };
        });

        const officialReady =
            terms.length > 0 &&
            awaitingLecturerCount === 0 &&
            awaitingRegistrarCount === 0 &&
            returnedCount === 0 &&
            totalPendingSubmissions === 0;

        const officialStatus = {
            semester: CURRENT_SEMESTER,
            registeredCount: registeredCourses.length,
            compiledCount,
            awaitingRegistrarCount,
            awaitingLecturerCount,
            returnedCount,
            totalPendingSubmissions,
            courseChecklist,
            officialReady,
            lastCompiledAt: lastCompiledAt || generatedAt
        };

        res.json({
            success: true,
            student: record.profile,
            scale: '4.0 GPA',
            cgpa,
            totalCredits,
            totalQualityPoints,
            standing,
            verificationCode,
            generatedAt,
            officialStatus,
            terms
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Structured JSON Datasheet (Courses, Lecturers, Times, Rooms + Unit-Based Fee Breakdown)
router.get('/datasheet', requireAuth, async (req, res) => {
    try {
        const [allCourses, schools, majors, rooms, lecturers, mandatoryFees, feeStructures, record] = await Promise.all([
            getCourses(),
            listSchools(),
            listMajors(),
            listLectureRooms(),
            listLecturers(),
            getMandatoryFees(),
            listFeeStructures(),
            ensureStudentInitialized(req.user)
        ]);
        const maps = buildLookupMaps(schools, rooms, lecturers);
        const registeredIds = new Set(record.registeredCourseIds || []);
        const courses = allCourses
            .filter((c) => registeredIds.has(c.id))
            .map((c) => enrichCourse(c, maps, feeStructures));
        const totalCredits = courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
        const studentSchool = resolveStudentSchool(record.profile, schools, majors);
        const fees = buildFeeBreakdown(courses, mandatoryFees, record.payments, {
            feeStructures,
            studentSchoolId: studentSchool?.id || ''
        });

        res.json({
            success: true,
            university: 'Savannah Valley University',
            student: record.profile,
            studentSchool,
            semester: CURRENT_SEMESTER,
            totalCredits,
            generatedAt: new Date().toISOString(),
            courses,
            fees
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Downloadable Branded Excel Datasheet (.xlsx)
router.get('/datasheet.xlsx', requireAuth, async (req, res) => {
    try {
        const [allCourses, schools, majors, rooms, lecturers, mandatoryFees, feeStructures, record] = await Promise.all([
            getCourses(),
            listSchools(),
            listMajors(),
            listLectureRooms(),
            listLecturers(),
            getMandatoryFees(),
            listFeeStructures(),
            ensureStudentInitialized(req.user)
        ]);
        const maps = buildLookupMaps(schools, rooms, lecturers);
        const registeredIds = new Set(record.registeredCourseIds || []);
        const courses = allCourses
            .filter((c) => registeredIds.has(c.id))
            .map((c) => enrichCourse(c, maps, feeStructures));
        const totalCredits = courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
        const studentSchool = resolveStudentSchool(record.profile, schools, majors);
        const schoolFeeStructure = feeStructures.find((f) =>
            f.scope === 'school' && String(f.schoolId || '').toLowerCase() === String(studentSchool?.id || '').toLowerCase()
        ) || null;
        const fees = buildFeeBreakdown(courses, mandatoryFees, record.payments, {
            feeStructures,
            studentSchoolId: studentSchool?.id || ''
        });
        const clearance = evaluateFinancialClearance(record, fees, schoolFeeStructure);
        const buffer = buildStudentDatasheetXlsx({
            profile: record.profile,
            semester: CURRENT_SEMESTER,
            courses,
            fees,
            clearance,
            totalCredits
        });
        const safeId = String(record.profile.studentId || 'SVU').replace(/[^a-zA-Z0-9_-]/g, '');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="SVU-Datasheet-${safeId}.xlsx"`);
        res.send(buffer);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Downloadable CSV Datasheet (Courses, Lecturer, Schedule, Room, Unit Pricing + Fee Summary)
router.get('/datasheet.csv', requireAuth, async (req, res) => {
    try {
        const [allCourses, schools, majors, rooms, lecturers, mandatoryFees, feeStructures, record] = await Promise.all([
            getCourses(),
            listSchools(),
            listMajors(),
            listLectureRooms(),
            listLecturers(),
            getMandatoryFees(),
            listFeeStructures(),
            ensureStudentInitialized(req.user)
        ]);
        const maps = buildLookupMaps(schools, rooms, lecturers);
        const registeredIds = new Set(record.registeredCourseIds || []);
        const courses = allCourses
            .filter((c) => registeredIds.has(c.id))
            .map((c) => enrichCourse(c, maps, feeStructures));
        const totalCredits = courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
        const studentSchool = resolveStudentSchool(record.profile, schools, majors);
        const fees = buildFeeBreakdown(courses, mandatoryFees, record.payments, {
            feeStructures,
            studentSchoolId: studentSchool?.id || ''
        });

        const lines = [];
        lines.push(['SAVANNAH VALLEY UNIVERSITY — COURSE REGISTRATION & FEE DATASHEET'].map(escapeCsvCell).join(','));
        lines.push(['Document Purpose', 'Official semester course registration schedule, assigned lecturers, venues, and itemized KES fee breakdown payable.'].map(escapeCsvCell).join(','));
        lines.push(['Student Name', record.profile.name, 'Student ID', record.profile.studentId].map(escapeCsvCell).join(','));
        lines.push(['Program', record.profile.program, 'Semester', CURRENT_SEMESTER].map(escapeCsvCell).join(','));
        lines.push(['Total Credits', totalCredits, 'Generated At', new Date().toISOString().split('T')[0]].map(escapeCsvCell).join(','));
        lines.push('');
        lines.push(['Course Code', 'Course Title', 'Credits', 'Lecturer', 'Days', 'Time', 'Room', 'Tuition (KES)'].map(escapeCsvCell).join(','));

        courses.forEach((c) => {
            lines.push([
                c.code,
                c.title,
                c.credits,
                c.lecturer,
                (c.days || []).join('/'),
                `${c.startTime} - ${c.endTime}`,
                c.room,
                c.tuitionFee
            ].map(escapeCsvCell).join(','));
        });

        lines.push('');
        lines.push(['SEMESTER FEE BREAKDOWN (KES)', 'AMOUNT (KES)'].map(escapeCsvCell).join(','));
        lines.push(['Total Registered Course Tuition', fees.tuitionTotal].map(escapeCsvCell).join(','));
        fees.mandatoryFees.forEach((f) => {
            lines.push([f.label, f.amount].map(escapeCsvCell).join(','));
        });
        lines.push(['TOTAL SEMESTER FEES BILLED', fees.totalBilled].map(escapeCsvCell).join(','));
        lines.push(['TOTAL PAYMENTS RECEIVED', fees.totalPaid].map(escapeCsvCell).join(','));
        lines.push(['CURRENT BALANCE DUE (KES)', fees.balance].map(escapeCsvCell).join(','));
        lines.push(['PAYMENT DUE DATE', fees.dueDate].map(escapeCsvCell).join(','));

        const csv = `\uFEFF${lines.join('\r\n')}\r\n`;
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="SVU-Datasheet-${record.profile.studentId}.csv"`);
        res.send(csv);
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Authenticated-only: New Students' 5-Day Orientation Program (admitted/signed-in students only)
router.get('/orientation', requireAuth, async (_req, res) => {
    try {
        const orientation = await getOrientationProgram();
        res.json({ success: true, orientation });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;
module.exports.buildFeeBreakdown = buildFeeBreakdown;
module.exports.evaluateFinancialClearance = evaluateFinancialClearance;
