/* ===========================
   PUBLIC ACADEMIC CATALOG & FEE PROSPECTUS API
   Unauthenticated endpoints for prospective applicants & students:
   - 5 Official Schools
   - Published 50-Course Majors (3 units/course, 5 courses/sem, 10 semesters)
   - Published School & Programme Fee Structures (KES)
   =========================== */

const express = require('express');
const {
    COURSES_PER_SEMESTER,
    UNITS_PER_COURSE,
    TOTAL_COURSES_FOR_GRADUATION,
    TOTAL_UNITS_FOR_GRADUATION,
    TOTAL_SEMESTERS,
    listSchools,
    listMajors,
    getMajorById,
    listFeeStructures,
    getFeeStructureForProgram,
    getAcademicCalendar
} = require('../services/data-store');
const { buildCoursesCatalogXlsx } = require('../utils/xlsx-generator');

const router = express.Router();

function resolveEffectiveFee(major, schoolsById, feeStructures = []) {
    const cleanName = String(major.name || '').trim().toLowerCase();
    const progOverride = feeStructures.find(
        (f) => f.published !== false &&
            f.scope === 'program' &&
            (String(f.program || '').trim().toLowerCase() === cleanName ||
                String(f.id || '').toLowerCase() === String(major.id || '').toLowerCase())
    );
    if (progOverride) return progOverride;

    const school = schoolsById.get(String(major.schoolId || '').toLowerCase());
    return feeStructures.find(
        (f) => f.published !== false &&
            f.scope === 'school' && (
                String(f.schoolId || '').toLowerCase() === String(major.schoolId || '').toLowerCase() ||
                (school && String(f.school || '').trim().toLowerCase() === String(school.name || '').trim().toLowerCase())
            )
    ) || null;
}

router.get('/public', async (req, res) => {
    try {
        const [schools, majors, feeStructures] = await Promise.all([
            listSchools(),
            listMajors({ publishedOnly: true }),
            listFeeStructures()
        ]);

        const publishedFees = feeStructures.filter((f) => f.published !== false);
        const schoolsById = new Map(schools.map((s) => [String(s.id).toLowerCase(), s]));

        const enrichedMajors = majors.map((m) => {
            const school = schoolsById.get(String(m.schoolId || '').toLowerCase()) || null;
            return {
                ...m,
                schoolName: school?.name || '',
                schoolCode: school?.code || '',
                feeStructure: resolveEffectiveFee(m, schoolsById, publishedFees)
            };
        });

        const enrichedSchools = schools.map((s) => {
            const schoolMajors = enrichedMajors.filter((m) => String(m.schoolId || '').toLowerCase() === String(s.id).toLowerCase());
            const schoolFee = publishedFees.find(
                (f) => f.scope === 'school' &&
                    (String(f.schoolId || '').toLowerCase() === String(s.id).toLowerCase() ||
                        String(f.school || '').trim().toLowerCase() === String(s.name || '').trim().toLowerCase())
            ) || null;

            return {
                ...s,
                majors: schoolMajors,
                majorCount: schoolMajors.length,
                completeMajorCount: schoolMajors.filter((m) => m.isComplete || (m.courses || []).length >= TOTAL_COURSES_FOR_GRADUATION).length,
                feeStructure: schoolFee
            };
        });

        res.json({
            success: true,
            university: 'Savannah Valley University',
            currency: 'KES',
            academicRules: {
                coursesPerSemester: COURSES_PER_SEMESTER,
                unitsPerCourse: UNITS_PER_COURSE,
                unitsPerSemester: COURSES_PER_SEMESTER * UNITS_PER_COURSE,
                totalCoursesRequired: TOTAL_COURSES_FOR_GRADUATION,
                totalUnitsRequired: TOTAL_UNITS_FOR_GRADUATION,
                totalSemesters: TOTAL_SEMESTERS
            },
            schools: enrichedSchools,
            majors: enrichedMajors,
            feeStructures: publishedFees
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/majors/:id', async (req, res) => {
    try {
        const major = await getMajorById(req.params.id);
        if (!major || major.published === false) {
            return res.status(404).json({ success: false, error: 'Major not found.' });
        }

        const schools = await listSchools();
        const school = schools.find((s) => String(s.id).toLowerCase() === String(major.schoolId || '').toLowerCase()) || null;
        const feeStructure = await getFeeStructureForProgram(major.name, school?.id || major.schoolId);

        res.json({
            success: true,
            major: {
                ...major,
                schoolName: school?.name || '',
                schoolCode: school?.code || ''
            },
            school,
            feeStructure: feeStructure && feeStructure.published !== false ? feeStructure : null
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

/* ---- FULL MASTER COURSES LIST & DOWNLOADABLE CSV SHEET (PUBLIC) ---- */

function buildMasterCoursesList(schools = [], majors = []) {
    const schoolsById = new Map(schools.map((s) => [String(s.id).toLowerCase(), s]));
    const rows = [];

    for (const major of majors) {
        const school = schoolsById.get(String(major.schoolId || '').toLowerCase()) || null;
        const schoolCode = school?.code || '';
        const schoolName = school?.name || major.schoolId || '';
        const courses = Array.isArray(major.courses) ? major.courses : [];

        for (const c of courses) {
            rows.push({
                id: `${major.id}-${c.id || c.code}`,
                code: String(c.code || '').trim(),
                title: String(c.title || '').trim(),
                units: Number(c.units) || UNITS_PER_COURSE,
                semesterNumber: Number(c.semesterNumber) || 1,
                category: String(c.category || 'Major').trim(),
                majorId: major.id,
                majorCode: major.code || '',
                majorName: major.name || '',
                degreeLevel: major.degreeLevel || 'Undergraduate',
                schoolId: major.schoolId || '',
                schoolCode,
                schoolName
            });
        }
    }

    return rows.sort((a, b) =>
        String(a.schoolName).localeCompare(String(b.schoolName)) ||
        String(a.majorName).localeCompare(String(b.majorName)) ||
        a.semesterNumber - b.semesterNumber ||
        String(a.code).localeCompare(String(b.code))
    );
}

function filterCourses(courses = [], query = {}) {
    const schoolId = String(query.schoolId || '').trim().toLowerCase();
    const majorId = String(query.majorId || '').trim().toLowerCase();
    const semester = String(query.semester || '').trim().toLowerCase();
    const category = String(query.category || '').trim().toLowerCase();
    const search = String(query.search || '').trim().toLowerCase();

    return courses.filter((c) => {
        if (schoolId && schoolId !== 'all' && String(c.schoolId || '').toLowerCase() !== schoolId) return false;
        if (majorId && majorId !== 'all' && String(c.majorId || '').toLowerCase() !== majorId) return false;
        if (semester && semester !== 'all' && Number(c.semesterNumber) !== Number(semester)) return false;
        if (category && category !== 'all' && String(c.category || '').toLowerCase() !== category) return false;
        if (search) {
            const hay = `${c.code} ${c.title} ${c.majorName} ${c.majorCode} ${c.schoolName} ${c.schoolCode} ${c.category}`.toLowerCase();
            if (!hay.includes(search)) return false;
        }
        return true;
    });
}

function escapeCsvCell(val) {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function buildCoursesCsv(courses = [], filterLabel = 'All 5 Schools') {
    const generatedAt = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const header = ['#', 'School Code', 'School Name', 'Major Code', 'Major / Programme', 'Semester', 'Course Code', 'Course Title', 'Units', 'Category'];
    const lines = [
        ['SAVANNAH VALLEY UNIVERSITY — OFFICIAL MASTER COURSE CATALOG'].map(escapeCsvCell).join(','),
        ['Document Purpose', 'Accredited degree courses offered across Savannah Valley University academic schools, semester sequence, credit units, and course categories.'].map(escapeCsvCell).join(','),
        ['Scope', filterLabel, 'Total Courses', courses.length, 'Generated', generatedAt].map(escapeCsvCell).join(','),
        '',
        header.map(escapeCsvCell).join(',')
    ];

    courses.forEach((c, idx) => {
        lines.push([
            idx + 1,
            c.schoolCode,
            c.schoolName,
            c.majorCode,
            c.majorName,
            `Semester ${c.semesterNumber}`,
            c.code,
            c.title,
            c.units,
            c.category
        ].map(escapeCsvCell).join(','));
    });

    return `\uFEFF${lines.join('\r\n')}\r\n`;
}

router.get('/courses', async (req, res) => {
    try {
        const [schools, majors] = await Promise.all([
            listSchools(),
            listMajors({ publishedOnly: true })
        ]);
        const allCourses = buildMasterCoursesList(schools, majors);
        const filtered = filterCourses(allCourses, req.query || {});
        const summaryMajors = majors.map((m) => ({
            id: m.id,
            code: m.code,
            name: m.name,
            schoolId: m.schoolId,
            degreeLevel: m.degreeLevel || 'Undergraduate',
            courseCount: (m.courses || []).length
        }));

        res.json({
            success: true,
            university: 'Savannah Valley University',
            totalCourses: allCourses.length,
            filteredCount: filtered.length,
            totalSchools: schools.length,
            totalMajors: majors.length,
            schools,
            majors: summaryMajors,
            categories: ['Core', 'Major', 'Lab/Practicum', 'Capstone'],
            courses: filtered
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/courses/export', async (req, res) => {
    try {
        const [schools, majors] = await Promise.all([
            listSchools(),
            listMajors({ publishedOnly: true })
        ]);
        const allCourses = buildMasterCoursesList(schools, majors);
        const filtered = filterCourses(allCourses, req.query || {});
        const format = String(req.query.format || 'xlsx').toLowerCase();

        const parts = [];
        if (req.query.schoolId && req.query.schoolId !== 'all') {
            const s = schools.find((x) => String(x.id).toLowerCase() === String(req.query.schoolId).toLowerCase());
            parts.push(s ? s.name : req.query.schoolId);
        } else {
            parts.push(`All ${schools.length} Schools`);
        }
        if (req.query.majorId && req.query.majorId !== 'all') {
            const m = majors.find((x) => String(x.id).toLowerCase() === String(req.query.majorId).toLowerCase());
            if (m) parts.push(m.name);
        }
        if (req.query.semester && req.query.semester !== 'all') parts.push(`Semester ${req.query.semester}`);
        if (req.query.category && req.query.category !== 'all') parts.push(`Category: ${req.query.category}`);
        if (req.query.search && String(req.query.search).trim()) parts.push(`Search: "${String(req.query.search).trim()}"`);
        const filterLabel = parts.join(' · ');

        const suffix = req.query.schoolId && req.query.schoolId !== 'all'
            ? `-${String(req.query.schoolId).toUpperCase().replace(/[^A-Z0-9_-]/g, '')}`
            : '';

        if (format === 'csv') {
            const csv = buildCoursesCsv(filtered, filterLabel);
            res.setHeader('Content-Type', 'text/csv; charset=utf-8');
            res.setHeader('Content-Disposition', `attachment; filename="SVU-Courses-Catalog${suffix}.csv"`);
            return res.send(csv);
        }

        const xlsxBuffer = buildCoursesCatalogXlsx({
            courses: filtered,
            filterLabel,
            schoolsCount: schools.length,
            majorsCount: majors.length
        });
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="SVU-Courses-Catalog${suffix}.xlsx"`);
        return res.send(xlsxBuffer);
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/calendar-orientation', async (_req, res) => {
    try {
        const calendar = await getAcademicCalendar();
        res.json({
            success: true,
            academicYear: calendar?.academicYear || '2026/2027',
            calendar
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router._helpers = { buildMasterCoursesList, filterCourses, buildCoursesCsv };

module.exports = router;
