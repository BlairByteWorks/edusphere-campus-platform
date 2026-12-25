/* ===========================
   UNIFIED DATA STORE
   Firestore (Admin SDK) + Local JSON Fallback
   Savannah Valley University — KES & 4.0 GPA
   =========================== */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { db, isAdminConfigured, projectId } = require('../config/firebase-admin');
const { scoreToGrade, calculateQualityPoints, checkScheduleConflict } = require('../utils/gpa');
const {
    COURSES_PER_SEMESTER,
    UNITS_PER_COURSE,
    TOTAL_COURSES_FOR_GRADUATION,
    TOTAL_UNITS_FOR_GRADUATION,
    TOTAL_SEMESTERS,
    SEED_SCHOOLS,
    SEED_MAJORS,
    buildStarterCurriculum
} = require('../data/seed-schools-majors');
const { MAX_CLASS_CAPACITY, SEED_LECTURE_ROOMS, SEED_LECTURERS } = require('../data/seed-rooms-faculty');
const {
    ACADEMIC_YEAR,
    CALENDAR_CATEGORIES,
    SEED_ACADEMIC_CALENDAR,
    SEED_ORIENTATION_PROGRAM
} = require('../data/seed-calendar-orientation');

const CURRENT_SEMESTER = 'Fall 2026';
const FEE_DUE_DATE = '2026-10-15';
const MAX_COURSES_PER_TERM = COURSES_PER_SEMESTER; // 5 courses per semester
const MAX_CREDITS_PER_TERM = COURSES_PER_SEMESTER * UNITS_PER_COURSE; // 15 units per semester
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const SEED_COURSES = [
    {
        id: 'CSC301',
        code: 'CSC 301',
        title: 'Software Engineering & System Design',
        schoolId: 'sst',
        department: 'Computer Science',
        credits: 3,
        lecturerId: 'lec-aochieng',
        lecturer: 'Dr. Amara Ochieng',
        lecturerType: 'faculty',
        lecturerEmail: 'aochieng@svu.ac.ke',
        days: ['Mon', 'Wed'],
        startTime: '09:00',
        endTime: '10:30',
        roomId: 'sst-101',
        room: 'Innovation Hall 204',
        capacity: 45,
        enrolledCount: 28,
        semester: CURRENT_SEMESTER,
        tuitionFee: 18500
    },
    {
        id: 'CSC314',
        code: 'CSC 314',
        title: 'Database Systems & Cloud Storage',
        schoolId: 'sst',
        department: 'Computer Science',
        credits: 3,
        lecturerId: 'lec-dkamau',
        lecturer: 'Prof. David Kamau',
        lecturerType: 'faculty',
        lecturerEmail: 'dkamau@svu.ac.ke',
        days: ['Tue', 'Thu'],
        startTime: '10:30',
        endTime: '12:00',
        roomId: 'sst-102',
        room: 'Science Wing 108',
        capacity: 40,
        enrolledCount: 37,
        semester: CURRENT_SEMESTER,
        tuitionFee: 19000
    },
    {
        id: 'CSC322',
        code: 'CSC 322',
        title: 'Mobile Application Development',
        schoolId: 'sst',
        department: 'Computer Science',
        credits: 3,
        lecturerId: 'lec-wmwangi',
        lecturer: 'Ms. Wanjiku Mwangi',
        lecturerType: 'adjunct',
        lecturerEmail: 'wmwangi@svu.ac.ke',
        days: ['Mon', 'Wed'],
        startTime: '09:30',
        endTime: '11:00',
        roomId: 'sst-lab1',
        room: 'Computing Lab B-202',
        capacity: 35,
        enrolledCount: 22,
        semester: CURRENT_SEMESTER,
        tuitionFee: 20000
    },
    {
        id: 'DST210',
        code: 'DST 210',
        title: 'Data Analytics & Visualization',
        schoolId: 'sst',
        department: 'Data Science',
        credits: 3,
        lecturerId: 'lec-snjoroge',
        lecturer: 'Dr. Samuel Njoroge',
        lecturerType: 'faculty',
        lecturerEmail: 'snjoroge@svu.ac.ke',
        days: ['Tue', 'Thu'],
        startTime: '14:00',
        endTime: '15:30',
        roomId: 'sst-lab2',
        room: 'Cybersecurity & Networks Lab 301',
        capacity: 35,
        enrolledCount: 27,
        semester: CURRENT_SEMESTER,
        tuitionFee: 18500
    },
    {
        id: 'BUS205',
        code: 'BUS 205',
        title: 'Entrepreneurship & Venture Strategy',
        schoolId: 'sbe',
        department: 'Business',
        credits: 3,
        lecturerId: 'lec-gachieng',
        lecturer: 'Dr. Grace Achieng',
        lecturerType: 'faculty',
        lecturerEmail: 'gachieng@svu.ac.ke',
        days: ['Fri'],
        startTime: '09:00',
        endTime: '12:00',
        roomId: 'sbe-101',
        room: 'Executive Suite 102',
        capacity: 45,
        enrolledCount: 41,
        semester: CURRENT_SEMESTER,
        tuitionFee: 16500
    },
    {
        id: 'FIN304',
        code: 'FIN 304',
        title: 'Taxation & IFRS Reporting',
        schoolId: 'sbe',
        department: 'Finance & Accounting',
        credits: 3,
        lecturerId: 'lec-jmutiso',
        lecturer: 'CPA Joseph Mutiso',
        lecturerType: 'adjunct',
        lecturerEmail: 'jmutiso@svu.ac.ke',
        days: ['Tue', 'Thu'],
        startTime: '09:00',
        endTime: '10:30',
        roomId: 'sbe-102',
        room: 'Commerce Seminar 205',
        capacity: 45,
        enrolledCount: 30,
        semester: CURRENT_SEMESTER,
        tuitionFee: 16500
    },
    {
        id: 'MAT220',
        code: 'MAT 220',
        title: 'Probability & Applied Statistics',
        schoolId: 'seas',
        department: 'Mathematics',
        credits: 3,
        lecturerId: 'lec-pmutua',
        lecturer: 'Prof. Peter Mutua',
        lecturerType: 'faculty',
        lecturerEmail: 'pmutua@svu.ac.ke',
        days: ['Mon', 'Wed'],
        startTime: '14:00',
        endTime: '15:30',
        roomId: 'seas-101',
        room: 'Academic Block A-110',
        capacity: 45,
        enrolledCount: 38,
        semester: CURRENT_SEMESTER,
        tuitionFee: 16000
    },
    {
        id: 'HUM108',
        code: 'HUM 108',
        title: 'Ethics in Technology & Society',
        schoolId: 'shss',
        department: 'Humanities',
        credits: 3,
        lecturerId: 'lec-fkiprop',
        lecturer: 'Dr. Faith Kiprop',
        lecturerType: 'faculty',
        lecturerEmail: 'fkiprop@svu.ac.ke',
        days: ['Wed', 'Fri'],
        startTime: '11:30',
        endTime: '13:00',
        roomId: 'shss-101',
        room: 'Humanities Hall 201',
        capacity: 45,
        enrolledCount: 29,
        semester: CURRENT_SEMESTER,
        tuitionFee: 15000
    },
    {
        id: 'ENG215',
        code: 'ENG 215',
        title: 'Power Electronics & Embedded Systems',
        schoolId: 'seas',
        department: 'Engineering',
        credits: 3,
        lecturerId: 'lec-botieno',
        lecturer: 'Eng. Brian Otieno',
        lecturerType: 'faculty',
        lecturerEmail: 'botieno@svu.ac.ke',
        days: ['Tue', 'Thu'],
        startTime: '08:00',
        endTime: '10:00',
        roomId: 'seas-lab1',
        room: 'Power & Electronics Lab',
        capacity: 30,
        enrolledCount: 24,
        semester: CURRENT_SEMESTER,
        tuitionFee: 21500
    },
    {
        id: 'NSG204',
        code: 'NSG 204',
        title: 'Clinical Nursing Practice & Care',
        schoolId: 'snhs',
        department: 'Nursing',
        credits: 3,
        lecturerId: 'lec-lwambui',
        lecturer: 'RN. Lucy Wambui',
        lecturerType: 'adjunct',
        lecturerEmail: 'lwambui@svu.ac.ke',
        days: ['Mon', 'Thu'],
        startTime: '11:00',
        endTime: '12:30',
        roomId: 'snhs-lab1',
        room: 'Clinical Nursing Skills Lab A',
        capacity: 30,
        enrolledCount: 27,
        semester: CURRENT_SEMESTER,
        tuitionFee: 21000
    },
    {
        id: 'CSC330',
        code: 'CSC 330',
        title: 'Cloud Architecture & DevOps',
        schoolId: 'sst',
        department: 'Computer Science',
        credits: 3,
        lecturerId: 'lec-vkiprono',
        lecturer: 'Mr. Victor Kiprono',
        lecturerType: 'adjunct',
        lecturerEmail: 'vkiprono@svu.ac.ke',
        days: ['Wed', 'Fri'],
        startTime: '14:00',
        endTime: '15:30',
        roomId: 'sst-104',
        room: 'Data & AI Seminar Room 304',
        capacity: 35,
        enrolledCount: 35,
        semester: CURRENT_SEMESTER,
        tuitionFee: 19500
    },
    {
        id: 'ACC212',
        code: 'ACC 212',
        title: 'Corporate Financial Accounting',
        schoolId: 'sbe',
        department: 'Finance & Accounting',
        credits: 3,
        lecturerId: 'lec-mkariuki',
        lecturer: 'Dr. Miriam Kariuki',
        lecturerType: 'faculty',
        lecturerEmail: 'mkariuki@svu.ac.ke',
        days: ['Mon', 'Wed'],
        startTime: '11:00',
        endTime: '12:30',
        roomId: 'sbe-103',
        room: 'Accounting Lecture Room 208',
        capacity: 45,
        enrolledCount: 45,
        semester: CURRENT_SEMESTER,
        tuitionFee: 16500
    },
    {
        id: 'IRP204',
        code: 'IRP 204',
        title: 'International Diplomacy & Foreign Policy',
        schoolId: 'shss',
        department: 'International Relations',
        credits: 3,
        lecturerId: 'lec-pomondi',
        lecturer: 'Amb. Peter Omondi',
        lecturerType: 'adjunct',
        lecturerEmail: 'pomondi@svu.ac.ke',
        days: ['Mon', 'Wed'],
        startTime: '10:00',
        endTime: '11:30',
        roomId: 'shss-102',
        room: 'Diplomacy Room 104',
        capacity: 40,
        enrolledCount: 36,
        semester: CURRENT_SEMESTER,
        tuitionFee: 15000
    },
    {
        id: 'JRN210',
        code: 'JRN 210',
        title: 'Broadcast & Digital Journalism',
        schoolId: 'shss',
        department: 'Journalism & Media',
        credits: 3,
        lecturerId: 'lec-kbarasa',
        lecturer: 'Mr. Kevin Barasa',
        lecturerType: 'adjunct',
        lecturerEmail: 'kbarasa@svu.ac.ke',
        days: ['Tue', 'Thu'],
        startTime: '14:00',
        endTime: '15:30',
        roomId: 'shss-lab1',
        room: 'Broadcast & Media Studio',
        capacity: 30,
        enrolledCount: 30,
        semester: CURRENT_SEMESTER,
        tuitionFee: 15500
    },
    {
        id: 'NSG302',
        code: 'NSG 302',
        title: 'Medical-Surgical Nursing I',
        schoolId: 'snhs',
        department: 'Nursing',
        credits: 3,
        lecturerId: 'lec-bwanjiku',
        lecturer: 'Prof. Beatrice Wanjiku',
        lecturerType: 'faculty',
        lecturerEmail: 'bwanjiku@svu.ac.ke',
        days: ['Tue', 'Thu'],
        startTime: '09:00',
        endTime: '10:30',
        roomId: 'snhs-101',
        room: 'Health Sciences Theatre 101',
        capacity: 45,
        enrolledCount: 45,
        semester: CURRENT_SEMESTER,
        tuitionFee: 21000
    },
    {
        id: 'PUB215',
        code: 'PUB 215',
        title: 'Epidemiology & Community Health',
        schoolId: 'snhs',
        department: 'Public Health',
        credits: 3,
        lecturerId: 'lec-echebet',
        lecturer: 'Dr. Esther Chebet',
        lecturerType: 'faculty',
        lecturerEmail: 'echebet@svu.ac.ke',
        days: ['Wed', 'Fri'],
        startTime: '08:30',
        endTime: '10:00',
        roomId: 'snhs-103',
        room: 'Community Health Room 202',
        capacity: 40,
        enrolledCount: 22,
        semester: CURRENT_SEMESTER,
        tuitionFee: 20000
    },
    {
        id: 'ENG310',
        code: 'ENG 310',
        title: 'Renewable Energy & Smart Grids',
        schoolId: 'seas',
        department: 'Engineering',
        credits: 3,
        lecturerId: 'lec-dkipchoge',
        lecturer: 'Eng. Daniel Kipchoge',
        lecturerType: 'adjunct',
        lecturerEmail: 'dkipchoge@svu.ac.ke',
        days: ['Wed', 'Fri'],
        startTime: '10:00',
        endTime: '12:00',
        roomId: 'seas-lab2',
        room: 'Control & Robotics Lab',
        capacity: 30,
        enrolledCount: 30,
        semester: CURRENT_SEMESTER,
        tuitionFee: 21500
    }
];

const FINANCE_CONTACT_INFO = {
    officeName: 'Office of the Finance Director',
    phones: ['+254 700 100 320', '+254 711 200 450'],
    emails: ['finance@svu.ac.ke'],
    mpesaPaybill: '400222',
    bankName: 'KCB Bank Kenya — Nairobi Branch',
    bankAccountName: 'Savannah Valley University Fees Collection Account',
    bankAccountNo: '1104829510'
};

const MANDATORY_FEES = [
    { id: 'reg', label: 'Semester Registration & Examination Fee', amount: 6000 },
    { id: 'lib', label: 'University Library & Digital E-Resources Fee', amount: 4500 },
    { id: 'lab', label: 'ICT Infrastructure, Wi-Fi & Laboratory Levy', amount: 8500 },
    { id: 'activity', label: 'Student Union & Co-Curricular Activity Fee', amount: 3000 },
    { id: 'med', label: 'Student Medical & Emergency Health Cover', amount: 4000 },
    { id: 'welfare', label: 'Caution & Student Welfare Maintenance Levy', amount: 2500 }
];

const SEED_FEE_STRUCTURES = [
    {
        id: 'school-sst',
        scope: 'school',
        schoolId: 'sst',
        school: 'School of Science & Technology',
        program: 'All School of Science & Technology Majors',
        academicYear: '2026/2027',
        billingBasis: 'per_unit',
        ratePerUnit: 19500,
        coursesPerSemester: 5,
        unitsPerCourse: 3,
        totalSemesters: 10,
        statutoryFees: [
            { id: 'reg', label: 'Semester Registration & Examination Fee', amount: 6000 },
            { id: 'lib', label: 'University Library & Digital E-Resources Fee', amount: 4500 },
            { id: 'lab', label: 'Computing, Cloud Lab & ICT Infrastructure Levy', amount: 10500 },
            { id: 'activity', label: 'Student Union & Co-Curricular Activity Fee', amount: 3000 },
            { id: 'med', label: 'Student Medical & Emergency Health Cover', amount: 4000 },
            { id: 'welfare', label: 'Caution & Student Welfare Maintenance Levy', amount: 2500 }
        ],
        published: true,
        notes: 'Includes dedicated software, cloud sandbox & cybersecurity lab access.'
    },
    {
        id: 'school-sbe',
        scope: 'school',
        schoolId: 'sbe',
        school: 'School of Business & Economics',
        program: 'All School of Business & Economics Majors',
        academicYear: '2026/2027',
        billingBasis: 'per_unit',
        ratePerUnit: 16500,
        coursesPerSemester: 5,
        unitsPerCourse: 3,
        totalSemesters: 10,
        statutoryFees: [
            { id: 'reg', label: 'Semester Registration & Examination Fee', amount: 6000 },
            { id: 'lib', label: 'University Library & Digital E-Resources Fee', amount: 4500 },
            { id: 'lab', label: 'ICT Infrastructure, Wi-Fi & Trading Lab Levy', amount: 7500 },
            { id: 'activity', label: 'Student Union & Co-Curricular Activity Fee', amount: 3000 },
            { id: 'med', label: 'Student Medical & Emergency Health Cover', amount: 4000 },
            { id: 'welfare', label: 'Caution & Student Welfare Maintenance Levy', amount: 2500 }
        ],
        published: true,
        notes: 'Includes financial modeling databases and case study licensing.'
    },
    {
        id: 'school-shss',
        scope: 'school',
        schoolId: 'shss',
        school: 'School of Humanities & Social Sciences',
        program: 'All School of Humanities & Social Sciences Majors',
        academicYear: '2026/2027',
        billingBasis: 'per_unit',
        ratePerUnit: 14500,
        coursesPerSemester: 5,
        unitsPerCourse: 3,
        totalSemesters: 10,
        statutoryFees: [
            { id: 'reg', label: 'Semester Registration & Examination Fee', amount: 6000 },
            { id: 'lib', label: 'University Library & Digital E-Resources Fee', amount: 4500 },
            { id: 'lab', label: 'ICT Infrastructure, Wi-Fi & Media Studio Levy', amount: 7000 },
            { id: 'activity', label: 'Student Union & Co-Curricular Activity Fee', amount: 3000 },
            { id: 'med', label: 'Student Medical & Emergency Health Cover', amount: 4000 },
            { id: 'welfare', label: 'Caution & Student Welfare Maintenance Levy', amount: 2500 }
        ],
        published: true,
        notes: 'Includes broadcast media studio access and research archive subscriptions.'
    },
    {
        id: 'school-snhs',
        scope: 'school',
        schoolId: 'snhs',
        school: 'School of Nursing & Health Sciences',
        program: 'All School of Nursing & Health Sciences Majors',
        academicYear: '2026/2027',
        billingBasis: 'per_unit',
        ratePerUnit: 21000,
        coursesPerSemester: 5,
        unitsPerCourse: 3,
        totalSemesters: 10,
        statutoryFees: [
            { id: 'reg', label: 'Semester Registration & Examination Fee', amount: 6000 },
            { id: 'lib', label: 'University Library & Digital E-Resources Fee', amount: 4500 },
            { id: 'lab', label: 'Clinical Simulation Lab, Consumables & ICT Levy', amount: 12000 },
            { id: 'activity', label: 'Student Union & Co-Curricular Activity Fee', amount: 3000 },
            { id: 'med', label: 'Student Medical & Clinical Indemnity Cover', amount: 5000 },
            { id: 'welfare', label: 'Caution & Student Welfare Maintenance Levy', amount: 2500 }
        ],
        published: true,
        notes: 'Includes clinical skills simulation consumables and teaching hospital placement indemnity.'
    },
    {
        id: 'school-seas',
        scope: 'school',
        schoolId: 'seas',
        school: 'School of Engineering & Applied Sciences',
        program: 'All School of Engineering & Applied Sciences Majors',
        academicYear: '2026/2027',
        billingBasis: 'per_unit',
        ratePerUnit: 20000,
        coursesPerSemester: 5,
        unitsPerCourse: 3,
        totalSemesters: 10,
        statutoryFees: [
            { id: 'reg', label: 'Semester Registration & Examination Fee', amount: 6000 },
            { id: 'lib', label: 'University Library & Digital E-Resources Fee', amount: 4500 },
            { id: 'lab', label: 'Engineering Workshop, Hardware Lab & ICT Levy', amount: 11500 },
            { id: 'activity', label: 'Student Union & Co-Curricular Activity Fee', amount: 3000 },
            { id: 'med', label: 'Student Medical & Emergency Health Cover', amount: 4000 },
            { id: 'welfare', label: 'Caution & Student Welfare Maintenance Levy', amount: 2500 }
        ],
        published: true,
        notes: 'Includes power electronics, robotics & CAD workshop consumables.'
    }
];

const HISTORICAL_TERMS = [
    {
        semester: 'Spring 2025',
        courses: [
            { code: 'CSC 101', title: 'Introduction to Programming', credits: 3, lecturer: 'Dr. Amara Ochieng', score: 91 },
            { code: 'MAT 110', title: 'Discrete Mathematics', credits: 3, lecturer: 'Prof. Peter Mutua', score: 86 },
            { code: 'COM 102', title: 'Academic Writing & Research', credits: 3, lecturer: 'Dr. Faith Kiprop', score: 82 },
            { code: 'CSC 105', title: 'Computer Architecture', credits: 3, lecturer: 'Eng. Brian Otieno', score: 88 }
        ]
    },
    {
        semester: 'Fall 2025',
        courses: [
            { code: 'CSC 201', title: 'Data Structures & Algorithms', credits: 4, lecturer: 'Prof. David Kamau', score: 89 },
            { code: 'CSC 208', title: 'Web Design & Frontend Systems', credits: 3, lecturer: 'Ms. Wanjiku Mwangi', score: 94 },
            { code: 'DST 102', title: 'Foundations of Data Science', credits: 3, lecturer: 'Dr. Samuel Njoroge', score: 84 },
            { code: 'BUS 101', title: 'Principles of Management', credits: 3, lecturer: 'Dr. Grace Achieng', score: 79 }
        ]
    }
];

function createInitialDb() {
    return {
        courses: SEED_COURSES,
        schools: SEED_SCHOOLS,
        majors: SEED_MAJORS,
        lectureRooms: SEED_LECTURE_ROOMS,
        lecturers: SEED_LECTURERS,
        feeSchedules: { [CURRENT_SEMESTER]: MANDATORY_FEES },
        feeStructures: [],
        enrollments: {},
        transcripts: {},
        payments: {},
        students: {},
        tickets: [],
        registrations: [],
        gradeSubmissions: [],
        serviceRequests: [],
        classMessages: [],
        academicCalendar: SEED_ACADEMIC_CALENDAR,
        orientationProgram: SEED_ORIENTATION_PROGRAM,
        counters: { studentSeq: 100000, facultySeq: 200020, adjunctSeq: 300015, staffSeq: 400000 }
    };
}

function ensureLocalDb() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
        fs.writeFileSync(DB_FILE, JSON.stringify(createInitialDb(), null, 2), 'utf8');
    }
}

function readLocalDb() {
    ensureLocalDb();
    try {
        const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        return {
            ...createInitialDb(),
            ...parsed,
            schools: Array.isArray(parsed.schools) && parsed.schools.length > 0 ? parsed.schools : SEED_SCHOOLS,
            majors: Array.isArray(parsed.majors) && parsed.majors.length > 0 ? parsed.majors : SEED_MAJORS,
            lectureRooms: Array.isArray(parsed.lectureRooms) && parsed.lectureRooms.length > 0 ? parsed.lectureRooms : SEED_LECTURE_ROOMS,
            lecturers: Array.isArray(parsed.lecturers) && parsed.lecturers.length > 0 ? parsed.lecturers : SEED_LECTURERS,
            feeStructures: Array.isArray(parsed.feeStructures) ? parsed.feeStructures : [],
            tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
            registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
            gradeSubmissions: Array.isArray(parsed.gradeSubmissions) ? parsed.gradeSubmissions : [],
            serviceRequests: Array.isArray(parsed.serviceRequests) ? parsed.serviceRequests : [],
            academicCalendar: parsed.academicCalendar && Array.isArray(parsed.academicCalendar.events) && parsed.academicCalendar.events.length > 0
                ? parsed.academicCalendar
                : SEED_ACADEMIC_CALENDAR,
            orientationProgram: parsed.orientationProgram && Array.isArray(parsed.orientationProgram.days) && parsed.orientationProgram.days.length === 5
                ? parsed.orientationProgram
                : SEED_ORIENTATION_PROGRAM,
            counters: parsed.counters && typeof parsed.counters === 'object'
                ? { studentSeq: Number(parsed.counters.studentSeq) || 100000, staffSeq: Number(parsed.counters.staffSeq) || 0 }
                : { studentSeq: 100000, staffSeq: 0 }
        };
    } catch {
        return createInitialDb();
    }
}

function writeLocalDb(data) {
    ensureLocalDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function generateStudentId(uid) {
    const hash = crypto.createHash('sha256').update(String(uid)).digest('hex').slice(0, 4).toUpperCase();
    return `SVU-2026-${hash}`;
}

function buildSeededHistory() {
    return HISTORICAL_TERMS.map((term) => ({
        semester: term.semester,
        courses: term.courses.map((c) => {
            const graded = scoreToGrade(c.score);
            return {
                code: c.code,
                title: c.title,
                credits: c.credits,
                lecturer: c.lecturer,
                score: graded.score,
                grade: graded.letter,
                gradePoints: graded.points
            };
        })
    }));
}

function buildDefaultPayments(uid) {
    const prefix = String(uid || 'SVU').slice(0, 4).toUpperCase();
    return [
        {
            id: `pay-${crypto.randomBytes(3).toString('hex')}`,
            receiptNo: `SVU-RCP-2026-${prefix}01`,
            semester: CURRENT_SEMESTER,
            date: '2026-08-28',
            method: 'M-Pesa',
            reference: 'THK84M9P2Q',
            amount: 45000,
            status: 'verified'
        },
        {
            id: `pay-${crypto.randomBytes(3).toString('hex')}`,
            receiptNo: `SVU-RCP-2026-${prefix}02`,
            semester: CURRENT_SEMESTER,
            date: '2026-09-12',
            method: 'Bank Transfer',
            reference: 'KCB-9948210',
            amount: 20000,
            status: 'pending'
        }
    ];
}

const DEFAULT_REGISTERED_IDS = ['CSC301', 'CSC314', 'DST210', 'BUS205'];

/* ===========================
   COURSES CRUD
   =========================== */

async function getCourses() {
    const seedById = new Map(SEED_COURSES.map((c) => [c.id, c]));

    const buildBackfill = (existing, seed) => {
        const patch = {};
        if (!existing.schoolId && seed.schoolId) patch.schoolId = seed.schoolId;
        if (!existing.roomId && seed.roomId) patch.roomId = seed.roomId;
        if (!existing.lecturerId && seed.lecturerId) patch.lecturerId = seed.lecturerId;
        if (!existing.lecturerType && seed.lecturerType) patch.lecturerType = seed.lecturerType;
        if (!existing.lecturerEmail && seed.lecturerEmail) patch.lecturerEmail = seed.lecturerEmail;
        if (Number(existing.capacity) > MAX_CLASS_CAPACITY) patch.capacity = MAX_CLASS_CAPACITY;
        return patch;
    };

    if (isAdminConfigured && db) {
        const snap = await db.collection('courses').get();
        if (snap.empty) {
            const batch = db.batch();
            SEED_COURSES.forEach((c) => batch.set(db.collection('courses').doc(c.id), c));
            await batch.commit();
            return [...SEED_COURSES];
        }
        const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const existingIds = new Set(docs.map((c) => c.id));
        const missingSeeds = SEED_COURSES.filter((c) => !existingIds.has(c.id));
        const batch = db.batch();
        let writes = 0;

        docs.forEach((c) => {
            const seed = seedById.get(c.id);
            const patch = seed
                ? buildBackfill(c, seed)
                : (Number(c.capacity) > MAX_CLASS_CAPACITY ? { capacity: MAX_CLASS_CAPACITY } : {});
            if (Object.keys(patch).length > 0) {
                Object.assign(c, patch);
                batch.set(db.collection('courses').doc(c.id), patch, { merge: true });
                writes += 1;
            }
        });

        missingSeeds.forEach((c) => {
            docs.push(c);
            batch.set(db.collection('courses').doc(c.id), c);
            writes += 1;
        });

        if (writes > 0) {
            await batch.commit();
        }
        return docs;
    }

    const local = readLocalDb();
    const list = [...(local.courses || SEED_COURSES)];
    const existingIds = new Set(list.map((c) => c.id));
    let dirty = false;

    const synced = list.map((c) => {
        const seed = seedById.get(c.id);
        const patch = seed
            ? buildBackfill(c, seed)
            : (Number(c.capacity) > MAX_CLASS_CAPACITY ? { capacity: MAX_CLASS_CAPACITY } : {});
        if (Object.keys(patch).length > 0) {
            dirty = true;
            return { ...c, ...patch };
        }
        return c;
    });

    SEED_COURSES.forEach((seed) => {
        if (!existingIds.has(seed.id)) {
            synced.push(seed);
            dirty = true;
        }
    });

    if (dirty) {
        local.courses = synced;
        writeLocalDb(local);
    }
    return synced;
}

async function adjustCourseEnrollmentCount(courseId, delta) {
    const cleanId = String(courseId || '').trim();
    const step = Number(delta) || 0;
    if (!cleanId || step === 0) return null;

    if (isAdminConfigured && db) {
        const ref = db.collection('courses').doc(cleanId);
        const snap = await ref.get();
        if (!snap.exists) return null;
        const data = snap.data() || {};
        const cap = Math.min(MAX_CLASS_CAPACITY, Number(data.capacity) || MAX_CLASS_CAPACITY);
        const current = Number(data.enrolledCount) || 0;
        const nextCount = Math.max(0, Math.min(cap, current + step));
        await ref.set({ enrolledCount: nextCount }, { merge: true });
        return nextCount;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.courses) ? local.courses : [];
    const idx = list.findIndex((c) => c.id === cleanId);
    if (idx === -1) return null;
    const target = list[idx];
    const cap = Math.min(MAX_CLASS_CAPACITY, Number(target.capacity) || MAX_CLASS_CAPACITY);
    const current = Number(target.enrolledCount) || 0;
    const nextCount = Math.max(0, Math.min(cap, current + step));
    list[idx] = { ...target, enrolledCount: nextCount };
    local.courses = list;
    writeLocalDb(local);
    return nextCount;
}

function resolveStudentSchool(profile = {}, schools = [], majors = []) {
    if (!Array.isArray(schools) || schools.length === 0) return null;
    const schoolById = new Map(schools.map((s) => [String(s.id || '').toLowerCase(), s]));
    const formatSchool = (s) => (s ? { id: s.id, code: s.code, name: s.name } : null);

    // 1. Direct schoolId match
    const rawSchoolId = String(profile.schoolId || '').trim().toLowerCase();
    if (rawSchoolId && schoolById.has(rawSchoolId)) {
        return formatSchool(schoolById.get(rawSchoolId));
    }

    // 2. Match profile.program against majors (exact then substring)
    const rawProgram = String(profile.program || '').trim().toLowerCase();
    if (rawProgram && Array.isArray(majors) && majors.length > 0) {
        const exactMajor = majors.find((m) =>
            String(m.name || '').trim().toLowerCase() === rawProgram ||
            String(m.code || '').trim().toLowerCase() === rawProgram
        );
        if (exactMajor && schoolById.has(String(exactMajor.schoolId || '').toLowerCase())) {
            return formatSchool(schoolById.get(String(exactMajor.schoolId).toLowerCase()));
        }
        const partialMajor = majors.find((m) => {
            const name = String(m.name || '').trim().toLowerCase();
            return name && (rawProgram.includes(name) || name.includes(rawProgram));
        });
        if (partialMajor && schoolById.has(String(partialMajor.schoolId || '').toLowerCase())) {
            return formatSchool(schoolById.get(String(partialMajor.schoolId).toLowerCase()));
        }
    }

    // 3. Match profile.department against school id, code, or name
    const rawDept = String(profile.department || '').trim().toLowerCase();
    if (rawDept) {
        const exactSchool = schools.find((s) =>
            String(s.id || '').trim().toLowerCase() === rawDept ||
            String(s.code || '').trim().toLowerCase() === rawDept ||
            String(s.name || '').trim().toLowerCase() === rawDept
        );
        if (exactSchool) return formatSchool(exactSchool);
    }

    // 4. Keyword fallback across department + program
    const haystack = `${rawDept} ${rawProgram}`.trim();
    if (haystack) {
        if (/nursing|health|medical|clinical|public health|midwifery|pharma/.test(haystack) && schoolById.has('snhs')) {
            return formatSchool(schoolById.get('snhs'));
        }
        if (/business|commerce|finance|accounting|economics|management|marketing|supply chain/.test(haystack) && schoolById.has('sbe')) {
            return formatSchool(schoolById.get('sbe'));
        }
        if (/humanities|social|international|diplomacy|journalism|media|psychology|communication/.test(haystack) && schoolById.has('shss')) {
            return formatSchool(schoolById.get('shss'));
        }
        if (/engineering|electrical|electronic|mathematics|statistics|actuarial|applied science|mechanics/.test(haystack) && schoolById.has('seas')) {
            return formatSchool(schoolById.get('seas'));
        }
        if (/computer|computing|software|data science|information technology|cyber|science & technology|applied computer/.test(haystack) && schoolById.has('sst')) {
            return formatSchool(schoolById.get('sst'));
        }
    }

    return null;
}

async function addCourse(courseData) {
    const id = (courseData.id || courseData.code.replace(/\s+/g, '').toUpperCase());
    const clean = {
        id,
        code: courseData.code.trim().toUpperCase(),
        title: courseData.title.trim(),
        schoolId: String(courseData.schoolId || '').trim().toLowerCase(),
        department: (courseData.department || 'General').trim(),
        credits: Number(courseData.credits) || 3,
        lecturerId: String(courseData.lecturerId || '').trim(),
        lecturer: (courseData.lecturer || 'TBA').trim(),
        lecturerType: courseData.lecturerType === 'adjunct' ? 'adjunct' : 'faculty',
        lecturerEmail: String(courseData.lecturerEmail || '').trim().toLowerCase(),
        days: Array.isArray(courseData.days) && courseData.days.length ? courseData.days : ['Mon', 'Wed'],
        startTime: courseData.startTime || '10:00',
        endTime: courseData.endTime || '11:30',
        roomId: String(courseData.roomId || '').trim().toLowerCase(),
        room: (courseData.room || 'Main Block').trim(),
        capacity: Number(courseData.capacity) || 40,
        enrolledCount: 0,
        semester: courseData.semester || CURRENT_SEMESTER,
        tuitionFee: Number(courseData.tuitionFee) || 18000
    };

    if (isAdminConfigured && db) {
        await db.collection('courses').doc(id).set(clean);
        return clean;
    }

    const local = readLocalDb();
    local.courses = (local.courses || []).filter((c) => c.id !== id);
    local.courses.push(clean);
    writeLocalDb(local);
    return clean;
}

async function updateCourse(courseId, updates = {}) {
    const buildMerged = (existing) => ({
        ...existing,
        id: courseId,
        code: updates.code !== undefined ? String(updates.code).trim().toUpperCase() : existing.code,
        title: updates.title !== undefined ? String(updates.title).trim() : existing.title,
        schoolId: updates.schoolId !== undefined ? String(updates.schoolId).trim().toLowerCase() : (existing.schoolId || ''),
        department: updates.department !== undefined ? String(updates.department).trim() : existing.department,
        credits: updates.credits !== undefined ? Number(updates.credits) || existing.credits : existing.credits,
        lecturerId: updates.lecturerId !== undefined ? String(updates.lecturerId).trim() : (existing.lecturerId || ''),
        lecturer: updates.lecturer !== undefined ? String(updates.lecturer).trim() : existing.lecturer,
        lecturerType: updates.lecturerType !== undefined ? (updates.lecturerType === 'adjunct' ? 'adjunct' : 'faculty') : (existing.lecturerType || 'faculty'),
        lecturerEmail: updates.lecturerEmail !== undefined ? String(updates.lecturerEmail).trim().toLowerCase() : (existing.lecturerEmail || ''),
        days: Array.isArray(updates.days) && updates.days.length ? updates.days : existing.days,
        startTime: updates.startTime !== undefined ? String(updates.startTime) : existing.startTime,
        endTime: updates.endTime !== undefined ? String(updates.endTime) : existing.endTime,
        roomId: updates.roomId !== undefined ? String(updates.roomId).trim().toLowerCase() : (existing.roomId || ''),
        room: updates.room !== undefined ? String(updates.room).trim() : existing.room,
        capacity: updates.capacity !== undefined ? Number(updates.capacity) || existing.capacity : existing.capacity,
        tuitionFee: updates.tuitionFee !== undefined ? Number(updates.tuitionFee) : existing.tuitionFee,
        enrolledCount: existing.enrolledCount || 0,
        semester: updates.semester || existing.semester || CURRENT_SEMESTER
    });

    if (isAdminConfigured && db) {
        const ref = db.collection('courses').doc(courseId);
        const snap = await ref.get();
        if (!snap.exists) return null;
        const merged = buildMerged(snap.data());
        await ref.set(merged);
        return merged;
    }

    const local = readLocalDb();
    const list = local.courses || [];
    const idx = list.findIndex((c) => c.id === courseId);
    if (idx === -1) return null;

    const merged = buildMerged(list[idx]);
    list[idx] = merged;
    local.courses = list;
    writeLocalDb(local);
    return merged;
}

/* ===========================
   CLASSROOMS, FACULTY & ADJUNCT ROSTER + CLASH VALIDATION
   =========================== */

async function listLectureRooms({ schoolId = '' } = {}) {
    let rooms = [];
    if (isAdminConfigured && db) {
        const snap = await db.collection('lecture_rooms').get();
        if (snap.empty) {
            const batch = db.batch();
            SEED_LECTURE_ROOMS.forEach((r) => batch.set(db.collection('lecture_rooms').doc(r.id), r));
            await batch.commit();
            rooms = [...SEED_LECTURE_ROOMS];
        } else {
            rooms = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            const existingIds = new Set(rooms.map((r) => r.id));
            const batch = db.batch();
            let dirty = false;

            // Clamp any existing room above MAX_CLASS_CAPACITY (45)
            for (const r of rooms) {
                if (Number(r.capacity) > MAX_CLASS_CAPACITY) {
                    r.capacity = MAX_CLASS_CAPACITY;
                    batch.set(db.collection('lecture_rooms').doc(r.id), { capacity: MAX_CLASS_CAPACITY }, { merge: true });
                    dirty = true;
                }
            }
            // Top up newly added seed rooms without touching custom rooms
            for (const seedRoom of SEED_LECTURE_ROOMS) {
                if (!existingIds.has(seedRoom.id)) {
                    batch.set(db.collection('lecture_rooms').doc(seedRoom.id), seedRoom);
                    rooms.push(seedRoom);
                    dirty = true;
                }
            }
            if (dirty) await batch.commit();
        }
    } else {
        const local = readLocalDb();
        rooms = Array.isArray(local.lectureRooms) && local.lectureRooms.length > 0 ? [...local.lectureRooms] : [...SEED_LECTURE_ROOMS];
        const existingIds = new Set(rooms.map((r) => r.id));
        let dirty = false;
        rooms = rooms.map((r) => {
            if (Number(r.capacity) > MAX_CLASS_CAPACITY) {
                dirty = true;
                return { ...r, capacity: MAX_CLASS_CAPACITY };
            }
            return r;
        });
        for (const seedRoom of SEED_LECTURE_ROOMS) {
            if (!existingIds.has(seedRoom.id)) {
                rooms.push(seedRoom);
                dirty = true;
            }
        }
        if (dirty) {
            local.lectureRooms = rooms;
            writeLocalDb(local);
        }
    }

    return rooms
        .filter((r) => (!schoolId || schoolId === 'all' || String(r.schoolId || '').toLowerCase() === String(schoolId).toLowerCase()))
        .sort((a, b) => String(a.schoolId || '').localeCompare(String(b.schoolId || '')) || String(a.code || '').localeCompare(String(b.code || '')));
}

async function saveLectureRoom(data = {}, actor = 'registrar') {
    const code = String(data.code || '').trim().toUpperCase();
    const name = String(data.name || '').trim();
    const schoolId = String(data.schoolId || '').trim().toLowerCase();
    if (!code || !name || !schoolId) {
        throw new Error('Room code, room name, and school are required.');
    }
    const requestedCap = Number(data.capacity) || 40;
    if (requestedCap > MAX_CLASS_CAPACITY) {
        throw new Error(`Classroom capacity cannot exceed ${MAX_CLASS_CAPACITY} students per class.`);
    }
    const id = String(data.id || code).trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const record = {
        id,
        code,
        name,
        schoolId,
        type: String(data.type || 'Lecture Hall').trim(),
        capacity: Math.max(5, Math.min(MAX_CLASS_CAPACITY, requestedCap)),
        building: String(data.building || '').trim(),
        active: data.active !== false,
        updatedBy: String(actor || 'registrar'),
        updatedAt: new Date().toISOString()
    };

    if (isAdminConfigured && db) {
        await db.collection('lecture_rooms').doc(id).set(record, { merge: true });
        return record;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.lectureRooms) ? [...local.lectureRooms] : [...SEED_LECTURE_ROOMS];
    const idx = list.findIndex((r) => r.id === id);
    if (idx !== -1) list[idx] = { ...list[idx], ...record };
    else list.push(record);
    local.lectureRooms = list;
    writeLocalDb(local);
    return record;
}

async function deleteLectureRoom(id) {
    const cleanId = String(id || '').trim().toLowerCase();
    if (!cleanId) return false;
    if (isAdminConfigured && db) {
        await db.collection('lecture_rooms').doc(cleanId).delete();
        return true;
    }
    const local = readLocalDb();
    const list = Array.isArray(local.lectureRooms) ? local.lectureRooms : [];
    const next = list.filter((r) => r.id !== cleanId);
    if (next.length === list.length) return false;
    local.lectureRooms = next;
    writeLocalDb(local);
    return true;
}

async function listLecturers({ schoolId = '', employmentType = '' } = {}) {
    const seedById = new Map(SEED_LECTURERS.map((s) => [s.id, s]));
    let list = [];
    let dirty = false;
    const dirtyDocs = [];

    if (isAdminConfigured && db) {
        const snap = await db.collection('lecturers').get();
        if (snap.empty) {
            const batch = db.batch();
            SEED_LECTURERS.forEach((l) => batch.set(db.collection('lecturers').doc(l.id), l));
            await batch.commit();
            list = [...SEED_LECTURERS];
        } else {
            list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            const existingIds = new Set(list.map((l) => l.id));
            for (const seedLec of SEED_LECTURERS) {
                if (!existingIds.has(seedLec.id)) {
                    dirtyDocs.push(seedLec);
                    list.push({ ...seedLec });
                }
            }
        }
    } else {
        const local = readLocalDb();
        list = Array.isArray(local.lecturers) && local.lecturers.length > 0 ? [...local.lecturers] : [...SEED_LECTURERS];
        const existingIds = new Set(list.map((l) => l.id));
        for (const seedLec of SEED_LECTURERS) {
            if (!existingIds.has(seedLec.id)) {
                list.push({ ...seedLec });
                dirty = true;
            }
        }
    }

    // Backfill permanent unique staffNumber on any lecturer record missing one
    const usedNumbers = new Set(list.map((l) => String(l.staffNumber || '').trim()).filter(Boolean));
    for (let i = 0; i < list.length; i += 1) {
        const l = list[i];
        if (/^\d{10}$/.test(String(l.staffNumber || '').trim())) continue;
        const seedMatch = seedById.get(l.id);
        let assigned = seedMatch?.staffNumber && !usedNumbers.has(seedMatch.staffNumber) ? seedMatch.staffNumber : '';
        if (!assigned) {
            // eslint-disable-next-line no-await-in-loop
            assigned = await nextRegistrationNumber('faculty', l.employmentType === 'adjunct' ? 'adjunct' : 'faculty');
            while (usedNumbers.has(assigned)) {
                // eslint-disable-next-line no-await-in-loop
                assigned = await nextRegistrationNumber('faculty', l.employmentType === 'adjunct' ? 'adjunct' : 'faculty');
            }
        }
        usedNumbers.add(assigned);
        list[i] = { ...l, staffNumber: assigned };
        dirtyDocs.push(list[i]);
        dirty = true;
    }

    if (isAdminConfigured && db && dirtyDocs.length > 0) {
        const batch = db.batch();
        dirtyDocs.forEach((doc) => batch.set(db.collection('lecturers').doc(doc.id), doc, { merge: true }));
        await batch.commit();
    } else if (!isAdminConfigured && dirty) {
        const local = readLocalDb();
        local.lecturers = list;
        writeLocalDb(local);
    }

    return list
        .filter((l) => (!schoolId || schoolId === 'all' || String(l.schoolId || '').toLowerCase() === String(schoolId).toLowerCase()))
        .filter((l) => (!employmentType || employmentType === 'all' || String(l.employmentType || 'faculty').toLowerCase() === String(employmentType).toLowerCase()))
        .sort((a, b) => String(a.schoolId || '').localeCompare(String(b.schoolId || '')) || String(a.employmentType || '').localeCompare(String(b.employmentType || '')) || String(a.staffNumber || '').localeCompare(String(b.staffNumber || '')) || String(a.name || '').localeCompare(String(b.name || '')));
}

async function saveLecturer(data = {}, actor = 'registrar') {
    const name = String(data.name || '').trim();
    const schoolId = String(data.schoolId || '').trim().toLowerCase();
    if (!name || !schoolId) {
        throw new Error('Lecturer name and school are required.');
    }
    const employmentType = String(data.employmentType || 'faculty').toLowerCase() === 'adjunct' ? 'adjunct' : 'faculty';
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
    const id = String(data.id || `lec-${slug}`).trim().toLowerCase();
    const now = new Date().toISOString();

    let existing = null;
    if (isAdminConfigured && db) {
        const snap = await db.collection('lecturers').doc(id).get();
        existing = snap.exists ? { id: snap.id, ...snap.data() } : null;
    } else {
        const local = readLocalDb();
        const list = Array.isArray(local.lecturers) ? local.lecturers : [];
        existing = list.find((l) => l.id === id) || null;
    }

    const staffNumber = String(data.staffNumber || existing?.staffNumber || '').trim() ||
        await nextRegistrationNumber('faculty', employmentType);

    const record = {
        ...(existing || {}),
        id,
        staffNumber,
        name,
        email: String(data.email !== undefined ? data.email : (existing?.email || '')).trim().toLowerCase(),
        personalEmail: String(data.personalEmail !== undefined ? data.personalEmail : (existing?.personalEmail || '')).trim().toLowerCase(),
        phone: String(data.phone !== undefined ? data.phone : (existing?.phone || '')).trim(),
        schoolId,
        employmentType,
        title: String(data.title || existing?.title || (employmentType === 'adjunct' ? 'Adjunct Lecturer' : 'Lecturer')).trim(),
        specialization: String(data.specialization !== undefined ? data.specialization : (existing?.specialization || '')).trim(),
        maxCoursesPerTerm: Math.max(1, Number(data.maxCoursesPerTerm) || existing?.maxCoursesPerTerm || (employmentType === 'adjunct' ? 2 : 4)),
        active: data.active !== undefined ? data.active !== false : (existing?.active !== false),
        uid: String(data.uid !== undefined ? data.uid : (existing?.uid || '')).trim(),
        accountProvisioned: data.accountProvisioned !== undefined ? Boolean(data.accountProvisioned) : Boolean(existing?.accountProvisioned),
        issuedPassword: data.issuedPassword !== undefined ? String(data.issuedPassword) : String(existing?.issuedPassword || ''),
        emailDeliveryStatus: data.emailDeliveryStatus !== undefined ? String(data.emailDeliveryStatus) : String(existing?.emailDeliveryStatus || ''),
        createdAt: existing?.createdAt || now,
        updatedBy: String(actor || 'registrar'),
        updatedAt: now
    };

    if (isAdminConfigured && db) {
        await db.collection('lecturers').doc(id).set(record, { merge: true });
        return record;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.lecturers) ? [...local.lecturers] : [...SEED_LECTURERS];
    const idx = list.findIndex((l) => l.id === id);
    if (idx !== -1) list[idx] = record;
    else list.push(record);
    local.lecturers = list;
    writeLocalDb(local);
    return record;
}

async function assignCoursesToLecturer(lecturer, courseIds = [], { excludeUnselected = false } = {}) {
    if (!lecturer || !lecturer.id) throw new Error('Lecturer record is required.');
    const desiredSet = new Set((Array.isArray(courseIds) ? courseIds : []).map((x) => String(x || '').trim()).filter(Boolean));
    const [allCourses, rooms] = await Promise.all([getCourses(), listLectureRooms()]);

    // Build virtual schedule copy to catch clashes between selected courses and other assigned courses
    const simulated = allCourses.map((c) => {
        const isSelected = desiredSet.has(c.id);
        const wasMine = String(c.lecturerId || '').toLowerCase() === String(lecturer.id).toLowerCase();
        if (isSelected) {
            return {
                ...c,
                lecturerId: lecturer.id,
                lecturer: lecturer.name,
                lecturerEmail: lecturer.email || '',
                lecturerType: lecturer.employmentType || 'faculty',
                lecturerStaffNumber: lecturer.staffNumber || ''
            };
        }
        if (excludeUnselected && wasMine) {
            return {
                ...c,
                lecturerId: '',
                lecturer: 'TBA',
                lecturerEmail: '',
                lecturerType: 'faculty',
                lecturerStaffNumber: ''
            };
        }
        return c;
    });

    // Check every newly selected course for time clashes with this lecturer's other classes
    for (const c of simulated) {
        if (!desiredSet.has(c.id)) continue;
        const res = checkCandidateAgainstSchedules(c, simulated, rooms, c.id);
        if (!res.ok && res.type === 'lecturer') {
            throw Object.assign(new Error(res.error), { status: 409, conflictType: 'lecturer' });
        }
    }

    const updatedCourses = [];
    for (const c of allCourses) {
        const isSelected = desiredSet.has(c.id);
        const wasMine = String(c.lecturerId || '').toLowerCase() === String(lecturer.id).toLowerCase();
        if (isSelected) {
            // eslint-disable-next-line no-await-in-loop
            const u = await updateCourse(c.id, {
                lecturerId: lecturer.id,
                lecturer: lecturer.name,
                lecturerEmail: lecturer.email || '',
                lecturerType: lecturer.employmentType || 'faculty',
                lecturerStaffNumber: lecturer.staffNumber || ''
            });
            if (u) updatedCourses.push(u);
        } else if (excludeUnselected && wasMine) {
            // eslint-disable-next-line no-await-in-loop
            await updateCourse(c.id, {
                lecturerId: '',
                lecturer: 'TBA',
                lecturerEmail: '',
                lecturerStaffNumber: ''
            });
        }
    }

    return updatedCourses;
}

async function deleteLecturer(id) {
    const cleanId = String(id || '').trim().toLowerCase();
    if (!cleanId) return false;
    if (isAdminConfigured && db) {
        await db.collection('lecturers').doc(cleanId).delete();
        return true;
    }
    const local = readLocalDb();
    const list = Array.isArray(local.lecturers) ? local.lecturers : [];
    const next = list.filter((l) => l.id !== cleanId);
    if (next.length === list.length) return false;
    local.lecturers = next;
    writeLocalDb(local);
    return true;
}

function checkCandidateAgainstSchedules(candidate, existingCourses = [], rooms = [], excludeCourseId = null) {
    const term = String(candidate.semester || CURRENT_SEMESTER).trim().toLowerCase();
    const candRoomId = String(candidate.roomId || '').trim().toLowerCase();
    const candRoomName = String(candidate.room || '').trim().toLowerCase();
    const candLecId = String(candidate.lecturerId || '').trim().toLowerCase();
    const candLecName = String(candidate.lecturer || '').trim().toLowerCase();

    // 0. Hard university class size cap (max 45 students per class)
    if (Number(candidate.capacity) > MAX_CLASS_CAPACITY) {
        return {
            ok: false,
            type: 'capacity',
            error: `Class size limit: A class cannot host more than ${MAX_CLASS_CAPACITY} students. Split into an additional section or classroom.`
        };
    }

    // 1. Room capacity check
    if (candRoomId || candRoomName) {
        const room = rooms.find(
            (r) => (candRoomId && String(r.id || '').toLowerCase() === candRoomId) ||
                (candRoomName && String(r.name || '').trim().toLowerCase() === candRoomName)
        );
        if (room && Number(candidate.capacity) > Number(room.capacity)) {
            return {
                ok: false,
                type: 'capacity',
                error: `Capacity overflow: ${candidate.capacity} students exceeds ${room.name} (${room.code}) capacity of ${room.capacity} seats.`
            };
        }
    }

    // 2. Room & Lecturer time-clash checks within same semester
    for (const other of existingCourses) {
        if (excludeCourseId && other.id === excludeCourseId) continue;
        const otherTerm = String(other.semester || CURRENT_SEMESTER).trim().toLowerCase();
        if (otherTerm !== term) continue;

        const overlapDays = checkScheduleConflict(other, candidate);
        if (!overlapDays) continue;

        const otherRoomId = String(other.roomId || '').trim().toLowerCase();
        const otherRoomName = String(other.room || '').trim().toLowerCase();
        const sameRoom = (candRoomId && otherRoomId && candRoomId === otherRoomId) ||
            (candRoomName && otherRoomName && candRoomName === otherRoomName);
        if (sameRoom) {
            return {
                ok: false,
                type: 'room',
                conflictCourse: other,
                error: `Room clash: ${candidate.room || other.room} is already booked for ${other.code} (${other.title}) on ${overlapDays.join(', ')} ${other.startTime}–${other.endTime}.`
            };
        }

        const otherLecId = String(other.lecturerId || '').trim().toLowerCase();
        const otherLecName = String(other.lecturer || '').trim().toLowerCase();
        const sameLec = (candLecId && otherLecId && candLecId === otherLecId) ||
            (candLecName && candLecName !== 'tba' && otherLecName && candLecName === otherLecName);
        if (sameLec) {
            return {
                ok: false,
                type: 'lecturer',
                conflictCourse: other,
                error: `Lecturer clash: ${candidate.lecturer || other.lecturer} is already teaching ${other.code} (${other.title}) on ${overlapDays.join(', ')} ${other.startTime}–${other.endTime}.`
            };
        }
    }

    return { ok: true };
}

async function validateCourseSchedule(candidate, excludeCourseId = null) {
    const [existingCourses, rooms] = await Promise.all([getCourses(), listLectureRooms()]);
    return checkCandidateAgainstSchedules(candidate, existingCourses, rooms, excludeCourseId);
}

async function deleteCourse(courseId) {
    if (isAdminConfigured && db) {
        await db.collection('courses').doc(courseId).delete();
        return true;
    }
    const local = readLocalDb();
    local.courses = (local.courses || []).filter((c) => c.id !== courseId);
    writeLocalDb(local);
    return true;
}

/* ===========================
   STUDENT RECORDS, GRADES & PAYMENTS
   =========================== */

/**
 * Generates sequential 10-digit university numbers in order of registration:
 * - Students:         2026100001, 2026100002, ...
 * - Full-Time Faculty: 2026200021, 2026200022, ... (seeds occupy 2026200001–2026200020)
 * - Adjunct Lecturers: 2026300016, 2026300017, ... (seeds occupy 2026300001–2026300015)
 * - Staff:             2026400001, 2026400002, ...
 */
async function nextRegistrationNumber(role = 'student', employmentType = 'faculty') {
    const year = new Date().getFullYear();
    const isAdjunct = role === 'faculty' && String(employmentType || '').toLowerCase() === 'adjunct';
    const key = role === 'student'
        ? 'studentSeq'
        : (isAdjunct ? 'adjunctSeq' : (role === 'faculty' ? 'facultySeq' : 'staffSeq'));
    const defaults = {
        studentSeq: 100000,
        facultySeq: 200020,
        adjunctSeq: 300015,
        staffSeq: 400000
    };

    if (isAdminConfigured && db) {
        const counterRef = db.collection('counters').doc('registrations');
        const seq = await db.runTransaction(async (tx) => {
            const snap = await tx.get(counterRef);
            const data = snap.exists ? snap.data() : {};
            const baseVal = Number(data[key]);
            const floorVal = defaults[key];
            const current = (Number.isFinite(baseVal) && baseVal >= floorVal) ? baseVal : floorVal;
            const next = current + 1;
            tx.set(counterRef, { ...defaults, ...data, [key]: next }, { merge: true });
            return next;
        });

        return `${year}${seq}`;
    }

    const local = readLocalDb();
    if (!local.counters) local.counters = { ...defaults };
    const baseVal = Number(local.counters[key]);
    const floorVal = defaults[key];
    const current = (Number.isFinite(baseVal) && baseVal >= floorVal) ? baseVal : floorVal;
    const next = current + 1;
    local.counters[key] = next;
    writeLocalDb(local);
    return `${year}${next}`;
}

const NON_STUDENT_ROLES = ['admin', 'registrar', 'finance', 'ict', 'faculty', 'staff'];

async function ensureStudentInitialized(user, overrides = {}) {
    const uid = user.uid;
    const role = String(user.role || '').toLowerCase();
    const isStaffAccount = NON_STUDENT_ROLES.includes(role) && !overrides.forceStudent;

    // Prevent staff/admin accounts from ever generating fake student records in Finance/Registrar tables
    if (isStaffAccount) {
        return {
            profile: {
                uid,
                studentId: '',
                name: overrides.name || user.name || user.email?.split('@')[0] || 'Staff',
                email: user.email || '',
                personalEmail: overrides.personalEmail || '',
                program: overrides.program || '',
                department: overrides.department || '',
                yearOfStudy: '',
                phone: overrides.phone || '',
                emergencyContact: '',
                semester: CURRENT_SEMESTER
            },
            registeredCourseIds: [],
            transcriptTerms: [],
            payments: [],
            clearance: { status: 'pending', note: '', clearedBy: '', updatedAt: '' }
        };
    }

    const buildCleanStudentRecord = () => ({
        profile: {
            uid,
            studentId: overrides.studentId || generateStudentId(uid),
            name: overrides.name || user.name || user.email?.split('@')[0] || 'Student',
            email: user.email || '',
            personalEmail: overrides.personalEmail || '',
            program: overrides.program || 'BSc. Software Engineering',
            department: overrides.department || 'School of Computing & Technology',
            yearOfStudy: overrides.yearOfStudy || 'Year 1',
            phone: overrides.phone || '',
            emergencyContact: overrides.emergencyContact || '',
            passportPhoto: overrides.passportPhoto || '',
            semester: CURRENT_SEMESTER
        },
        registeredCourseIds: [],
        transcriptTerms: [],
        payments: [],
        clearance: { status: 'pending', note: '', clearedBy: '', updatedAt: new Date().toISOString() }
    });

    if (isAdminConfigured && db) {
        const ref = db.collection('student_records').doc(uid);
        const snap = await ref.get();
        if (!snap.exists) {
            const record = buildCleanStudentRecord();
            await ref.set(record);
            return record;
        }
        return snap.data();
    }

    const local = readLocalDb();
    if (!local.students[uid]) {
        const record = buildCleanStudentRecord();
        local.students[uid] = record.profile;
        local.enrollments[uid] = [];
        local.transcripts[uid] = [];
        local.payments[uid] = [];
        if (!local.clearance) local.clearance = {};
        local.clearance[uid] = record.clearance;
        writeLocalDb(local);
    }

    return {
        profile: local.students[uid],
        registeredCourseIds: local.enrollments[uid] || [],
        transcriptTerms: local.transcripts[uid] || [],
        payments: local.payments[uid] || [],
        clearance: local.clearance?.[uid] || null
    };
}

async function getStudentRecord(uid) {
    if (isAdminConfigured && db) {
        const snap = await db.collection('student_records').doc(uid).get();
        return snap.exists ? snap.data() : null;
    }

    const local = readLocalDb();
    if (!local.students[uid]) return null;
    return {
        profile: local.students[uid],
        registeredCourseIds: local.enrollments[uid] || [],
        transcriptTerms: local.transcripts[uid] || [],
        payments: local.payments[uid] || [],
        clearance: local.clearance?.[uid] || null
    };
}

async function listAllStudents() {
    if (isAdminConfigured && db) {
        const snap = await db.collection('student_records').get();
        return snap.docs.map((doc) => ({ uid: doc.id, ...doc.data() }));
    }

    const local = readLocalDb();
    return Object.keys(local.students || {}).map((uid) => ({
        uid,
        profile: local.students[uid],
        registeredCourseIds: local.enrollments[uid] || [],
        transcriptTerms: local.transcripts[uid] || [],
        payments: local.payments[uid] || [],
        clearance: local.clearance?.[uid] || null
    }));
}

async function saveStudentRecord(uid, partial) {
    if (isAdminConfigured && db) {
        await db.collection('student_records').doc(uid).set(partial, { merge: true });
        return;
    }

    const local = readLocalDb();
    if (partial.profile) local.students[uid] = partial.profile;
    if (partial.registeredCourseIds) local.enrollments[uid] = partial.registeredCourseIds;
    if (partial.transcriptTerms) local.transcripts[uid] = partial.transcriptTerms;
    if (partial.payments) local.payments[uid] = partial.payments;
    if (partial.clearance) {
        if (!local.clearance) local.clearance = {};
        local.clearance[uid] = partial.clearance;
    }
    writeLocalDb(local);
}

async function updateStudentClearance(uid, { status, note = '', clearedBy = 'finance' }) {
    const allowed = ['cleared', 'pending', 'hold'];
    if (!allowed.includes(status)) {
        throw new Error('Clearance status must be cleared, pending, or hold.');
    }
    const existing = await getStudentRecord(uid);
    if (!existing) return null;

    const clearance = {
        status,
        note: String(note || '').trim(),
        clearedBy: String(clearedBy || 'finance'),
        updatedAt: new Date().toISOString()
    };
    await saveStudentRecord(uid, { clearance });
    return clearance;
}

async function updateStudentProfile(uid, updates = {}) {
    const existing = await getStudentRecord(uid);
    if (!existing) return null;

    const current = existing.profile || {};
    const mergedProfile = {
        ...current,
        ...(updates.studentId ? { studentId: String(updates.studentId).trim() } : {}),
        name: updates.name !== undefined && String(updates.name).trim() ? String(updates.name).trim() : current.name,
        program: updates.program !== undefined ? String(updates.program).trim() : (current.program || ''),
        department: updates.department !== undefined ? String(updates.department).trim() : (current.department || ''),
        yearOfStudy: updates.yearOfStudy !== undefined ? String(updates.yearOfStudy).trim() : (current.yearOfStudy || ''),
        phone: updates.phone !== undefined ? String(updates.phone).trim() : (current.phone || ''),
        emergencyContact: updates.emergencyContact !== undefined ? String(updates.emergencyContact).trim() : (current.emergencyContact || ''),
        passportPhoto: updates.passportPhoto !== undefined ? String(updates.passportPhoto).trim() : (current.passportPhoto || ''),
        personalEmail: updates.personalEmail !== undefined ? String(updates.personalEmail).trim() : (current.personalEmail || ''),
        updatedAt: new Date().toISOString()
    };

    await saveStudentRecord(uid, { profile: mergedProfile });
    return mergedProfile;
}

async function recordStudentGrade(uid, { semester, code, title, credits, lecturer, score }) {
    const record = await getStudentRecord(uid);
    if (!record) return null;

    const cleanSemester = String(semester || CURRENT_SEMESTER).trim();
    const cleanCode = String(code || '').trim().toUpperCase();
    const numCredits = Number(credits) || 3;
    const graded = scoreToGrade(score, numCredits);
    const entry = {
        code: cleanCode,
        title: String(title || cleanCode).trim(),
        credits: numCredits,
        lecturer: String(lecturer || 'Faculty').trim(),
        score: graded.score,
        grade: graded.letter,
        gradePoints: graded.points,
        qualityPoints: graded.qualityPoints
    };

    const terms = Array.isArray(record.transcriptTerms)
        ? record.transcriptTerms.map((t) => ({ ...t, courses: [...(t.courses || [])] }))
        : [];

    let term = terms.find((t) => t.semester.toLowerCase() === cleanSemester.toLowerCase());
    if (!term) {
        term = { semester: cleanSemester, courses: [] };
        terms.push(term);
    }

    const courseIdx = term.courses.findIndex((c) => String(c.code).toUpperCase() === cleanCode);
    if (courseIdx !== -1) {
        term.courses[courseIdx] = entry;
    } else {
        term.courses.push(entry);
    }

    await saveStudentRecord(uid, { transcriptTerms: terms });
    return terms;
}

/* ===========================
   LECTURER → REGISTRAR GRADE SUBMISSIONS & GPA COMPILATION
   Lecturers submit per-course grades; Registrar combines & publishes official 4.0 GPA
   =========================== */

async function submitGradeToRegistrar({
    studentUid,
    semester,
    courseId = '',
    code,
    title,
    credits = 3,
    score,
    lecturerUid = '',
    lecturerName = 'Faculty',
    lecturerEmail = '',
    lecturerType = 'faculty',
    remarks = ''
}) {
    const cleanUid = String(studentUid || '').trim();
    if (!cleanUid) throw new Error('Student UID is required.');

    const record = await getStudentRecord(cleanUid);
    if (!record) throw new Error('Student record not found.');

    const numericScore = Number(score);
    if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
        throw new Error('Score must be a valid number between 0 and 100.');
    }

    const cleanSemester = String(semester || CURRENT_SEMESTER).trim();
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) throw new Error('Course code is required.');

    const numCredits = Number(credits) || 3;
    const graded = scoreToGrade(numericScore, numCredits);
    const id = `${cleanUid}__${slugifyProgram(cleanSemester)}__${slugifyProgram(cleanCode)}`;
    const now = new Date().toISOString();

    const submission = {
        id,
        studentUid: cleanUid,
        studentId: record.profile?.studentId || '',
        studentName: record.profile?.name || 'Student',
        studentProgram: record.profile?.program || '',
        semester: cleanSemester,
        courseId: String(courseId || '').trim(),
        code: cleanCode,
        title: String(title || cleanCode).trim(),
        credits: numCredits,
        score: graded.score,
        grade: graded.letter,
        gradePoints: graded.points,
        qualityPoints: graded.qualityPoints,
        lecturerUid: String(lecturerUid || '').trim(),
        lecturerName: String(lecturerName || 'Faculty').trim(),
        lecturerEmail: String(lecturerEmail || '').trim().toLowerCase(),
        lecturerType: lecturerType === 'adjunct' ? 'adjunct' : 'faculty',
        remarks: String(remarks || '').trim(),
        status: 'submitted',
        submittedAt: now,
        returnReason: '',
        returnedBy: '',
        returnedAt: '',
        compiledAt: '',
        compiledBy: ''
    };

    if (isAdminConfigured && db) {
        await db.collection('grade_submissions').doc(id).set(submission);
        return submission;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.gradeSubmissions) ? [...local.gradeSubmissions] : [];
    const idx = list.findIndex((item) => item.id === id);
    if (idx !== -1) list[idx] = submission;
    else list.push(submission);
    local.gradeSubmissions = list;
    writeLocalDb(local);
    return submission;
}

async function listGradeSubmissions({ status = 'all', studentUid = '', semester = '', lecturerEmail = '', lecturerUid = '', courseId = '' } = {}) {
    let list = [];
    if (isAdminConfigured && db) {
        const snap = await db.collection('grade_submissions').get();
        list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } else {
        const local = readLocalDb();
        list = Array.isArray(local.gradeSubmissions) ? [...local.gradeSubmissions] : [];
    }

    const statusFilter = String(status || 'all').toLowerCase();
    const semFilter = String(semester || '').trim().toLowerCase();
    const emailFilter = String(lecturerEmail || '').trim().toLowerCase();
    const uidFilter = String(lecturerUid || '').trim();
    const courseFilter = String(courseId || '').trim();

    return list
        .filter((item) => statusFilter === 'all' || String(item.status || '').toLowerCase() === statusFilter)
        .filter((item) => !studentUid || item.studentUid === studentUid)
        .filter((item) => !semFilter || String(item.semester || '').trim().toLowerCase() === semFilter)
        .filter((item) => {
            if (!uidFilter && !emailFilter) return true;
            const matchUid = uidFilter && String(item.lecturerUid || '').trim() === uidFilter;
            const matchEmail = emailFilter && String(item.lecturerEmail || '').trim().toLowerCase() === emailFilter;
            return matchUid || matchEmail;
        })
        .filter((item) => !courseFilter || item.courseId === courseFilter)
        .map((item) => {
            const cr = Number(item.credits) || 3;
            const gp = Number(item.gradePoints) || 0;
            const qp = typeof item.qualityPoints === 'number' && !Number.isNaN(item.qualityPoints)
                ? Number(item.qualityPoints.toFixed(2))
                : calculateQualityPoints(gp, cr);
            return { ...item, credits: cr, gradePoints: gp, qualityPoints: qp };
        })
        .sort((a, b) => String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')));
}

async function compileStudentGradesToTranscript(studentUid, { semester = '', submissionIds = [], compiledBy = 'registrar' } = {}) {
    const cleanUid = String(studentUid || '').trim();
    if (!cleanUid) throw new Error('Student UID is required.');

    const record = await getStudentRecord(cleanUid);
    if (!record) throw new Error('Student record not found.');

    const pendingAll = await listGradeSubmissions({ status: 'submitted', studentUid: cleanUid });
    const semFilter = String(semester || '').trim().toLowerCase();
    const idSet = Array.isArray(submissionIds) && submissionIds.length > 0 ? new Set(submissionIds) : null;

    const toCompile = pendingAll.filter((sub) => {
        const semOk = !semFilter || String(sub.semester || '').trim().toLowerCase() === semFilter;
        const idOk = !idSet || idSet.has(sub.id);
        return semOk && idOk;
    });

    if (toCompile.length === 0) {
        throw new Error('No pending lecturer grade submissions found to compile.');
    }

    const terms = Array.isArray(record.transcriptTerms)
        ? record.transcriptTerms.map((t) => ({ ...t, courses: [...(t.courses || [])] }))
        : [];

    const now = new Date().toISOString();
    const compiledIds = [];

    for (const sub of toCompile) {
        const cleanSemester = String(sub.semester || CURRENT_SEMESTER).trim();
        const cleanCode = String(sub.code || '').trim().toUpperCase();
        const subCredits = Number(sub.credits) || 3;
        const subGradePoints = Number(sub.gradePoints) || 0;
        const entry = {
            code: cleanCode,
            title: String(sub.title || cleanCode).trim(),
            credits: subCredits,
            lecturer: String(sub.lecturerName || 'Faculty').trim(),
            score: Number(sub.score) || 0,
            grade: sub.grade,
            gradePoints: subGradePoints,
            qualityPoints: calculateQualityPoints(subGradePoints, subCredits)
        };

        let term = terms.find((t) => String(t.semester || '').toLowerCase() === cleanSemester.toLowerCase());
        if (!term) {
            term = { semester: cleanSemester, courses: [] };
            terms.push(term);
        }

        const cIdx = term.courses.findIndex((c) => String(c.code || '').toUpperCase() === cleanCode);
        if (cIdx !== -1) term.courses[cIdx] = entry;
        else term.courses.push(entry);
        compiledIds.push(sub.id);
    }

    await saveStudentRecord(cleanUid, { transcriptTerms: terms });

    if (isAdminConfigured && db) {
        const batch = db.batch();
        for (const id of compiledIds) {
            batch.set(
                db.collection('grade_submissions').doc(id),
                { status: 'compiled', compiledAt: now, compiledBy: String(compiledBy || 'registrar') },
                { merge: true }
            );
        }
        await batch.commit();
    } else {
        const local = readLocalDb();
        const idLookup = new Set(compiledIds);
        local.gradeSubmissions = (Array.isArray(local.gradeSubmissions) ? local.gradeSubmissions : []).map((sub) =>
            idLookup.has(sub.id)
                ? { ...sub, status: 'compiled', compiledAt: now, compiledBy: String(compiledBy || 'registrar') }
                : sub
        );
        writeLocalDb(local);
    }

    return {
        compiledCount: compiledIds.length,
        compiledIds,
        transcriptTerms: terms
    };
}

async function returnGradeSubmission(submissionId, { reason = '', returnedBy = 'registrar' } = {}) {
    const cleanId = String(submissionId || '').trim();
    if (!cleanId) return null;
    const now = new Date().toISOString();
    const patch = {
        status: 'returned',
        returnReason: String(reason || '').trim(),
        returnedBy: String(returnedBy || 'registrar'),
        returnedAt: now
    };

    if (isAdminConfigured && db) {
        const ref = db.collection('grade_submissions').doc(cleanId);
        const snap = await ref.get();
        if (!snap.exists) return null;
        const updated = { id: snap.id, ...snap.data(), ...patch };
        await ref.set(patch, { merge: true });
        return updated;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.gradeSubmissions) ? [...local.gradeSubmissions] : [];
    const idx = list.findIndex((item) => item.id === cleanId);
    if (idx === -1) return null;
    const updated = { ...list[idx], ...patch };
    list[idx] = updated;
    local.gradeSubmissions = list;
    writeLocalDb(local);
    return updated;
}

async function updatePaymentStatus(uid, paymentId, status, verifiedBy = 'admin', note = '') {
    const allowed = ['pending', 'verified', 'rejected'];
    if (!allowed.includes(status)) {
        throw new Error('Invalid payment status.');
    }

    const record = await getStudentRecord(uid);
    if (!record) return null;

    const payments = Array.isArray(record.payments) ? [...record.payments] : [];
    const idx = payments.findIndex((p) => p.id === paymentId);
    if (idx === -1) return null;

    const updated = {
        ...payments[idx],
        status,
        verifiedBy,
        verificationNote: String(note || '').trim(),
        verifiedAt: new Date().toISOString()
    };
    payments[idx] = updated;

    await saveStudentRecord(uid, { payments });
    return { payment: updated, payments };
}

/* ===========================
   HELPDESK TICKETING
   =========================== */

async function listTickets({ uid = null, includeAll = false } = {}) {
    let tickets = [];
    if (isAdminConfigured && db) {
        const snap = await db.collection('helpdesk_tickets').get();
        tickets = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } else {
        const local = readLocalDb();
        tickets = Array.isArray(local.tickets) ? [...local.tickets] : [];
    }

    const filtered = includeAll || !uid
        ? tickets
        : tickets.filter((t) => t.userId === uid);

    return filtered.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

async function createTicket(user, { category, priority, subject, description }) {
    const now = new Date().toISOString();
    const id = `tkt-${crypto.randomBytes(4).toString('hex')}`;
    const ticketNo = `SVU-TKT-2026-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const allowedPriorities = ['low', 'normal', 'high', 'urgent'];
    const cleanPriority = allowedPriorities.includes(String(priority || '').toLowerCase())
        ? String(priority).toLowerCase()
        : 'normal';

    const ticket = {
        id,
        ticketNo,
        userId: user.uid,
        userName: user.name || user.email?.split('@')[0] || 'Student',
        userEmail: user.email || '',
        category: String(category || 'IT Support').trim(),
        priority: cleanPriority,
        subject: String(subject || '').trim(),
        description: String(description || '').trim(),
        status: 'open',
        resolutionNote: '',
        replies: [],
        createdAt: now,
        updatedAt: now
    };

    if (isAdminConfigured && db) {
        await db.collection('helpdesk_tickets').doc(id).set(ticket);
        return ticket;
    }

    const local = readLocalDb();
    local.tickets = [ticket, ...(local.tickets || [])];
    writeLocalDb(local);
    return ticket;
}

async function addTicketReply(ticketId, { authorName, authorEmail, authorRole, message }) {
    const now = new Date().toISOString();
    const reply = {
        id: `rep-${crypto.randomBytes(3).toString('hex')}`,
        authorName: String(authorName || 'User').trim(),
        authorEmail: String(authorEmail || '').trim(),
        authorRole: String(authorRole || 'student').trim(),
        message: String(message || '').trim(),
        createdAt: now
    };

    if (isAdminConfigured && db) {
        const ref = db.collection('helpdesk_tickets').doc(ticketId);
        const snap = await ref.get();
        if (!snap.exists) return null;
        const existing = snap.data();
        const replies = [...(existing.replies || []), reply];
        const updated = { ...existing, replies, updatedAt: now };
        await ref.set({ replies, updatedAt: now }, { merge: true });
        return updated;
    }

    const local = readLocalDb();
    const tickets = local.tickets || [];
    const idx = tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) return null;

    tickets[idx] = {
        ...tickets[idx],
        replies: [...(tickets[idx].replies || []), reply],
        updatedAt: now
    };
    local.tickets = tickets;
    writeLocalDb(local);
    return tickets[idx];
}

async function updateTicket(ticketId, { status, resolutionNote }, actor = 'staff') {
    const allowed = ['open', 'in_progress', 'resolved', 'closed'];
    const now = new Date().toISOString();
    const patch = { updatedAt: now, updatedBy: actor };

    if (status !== undefined) {
        if (!allowed.includes(status)) {
            throw new Error('Invalid ticket status.');
        }
        patch.status = status;
    }
    if (resolutionNote !== undefined) {
        patch.resolutionNote = String(resolutionNote).trim();
    }

    if (isAdminConfigured && db) {
        const ref = db.collection('helpdesk_tickets').doc(ticketId);
        const snap = await ref.get();
        if (!snap.exists) return null;
        const updated = { ...snap.data(), ...patch };
        await ref.set(patch, { merge: true });
        return updated;
    }

    const local = readLocalDb();
    const tickets = local.tickets || [];
    const idx = tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) return null;

    tickets[idx] = { ...tickets[idx], ...patch };
    local.tickets = tickets;
    writeLocalDb(local);
    return tickets[idx];
}

/* ===========================
   REGISTRATIONS & ISSUED CREDENTIALS
   =========================== */

async function listRegistrations({ status = 'all' } = {}) {
    let regs = [];
    if (isAdminConfigured && db) {
        const snap = await db.collection('registrations').get();
        regs = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } else {
        const local = readLocalDb();
        regs = Array.isArray(local.registrations) ? [...local.registrations] : [];
    }

    const filter = String(status || 'all').toLowerCase();
    const filtered = filter && filter !== 'all'
        ? regs.filter((r) => String(r.status || 'pending').toLowerCase() === filter)
        : regs;

    return filtered.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

async function getRegistrationById(id) {
    if (isAdminConfigured && db) {
        const snap = await db.collection('registrations').doc(id).get();
        return snap.exists ? { id: snap.id, ...snap.data() } : null;
    }

    const local = readLocalDb();
    return (local.registrations || []).find((r) => r.id === id) || null;
}

async function findActiveRegistrationByPersonalEmail(personalEmail) {
    const clean = String(personalEmail || '').trim().toLowerCase();
    const all = await listRegistrations({ status: 'all' });
    return all.find(
        (r) => String(r.personalEmail || '').toLowerCase() === clean &&
            (r.status === 'pending' || r.status === 'approved')
    ) || null;
}

async function findRegistrationByUid(uid) {
    if (!uid) return null;
    const all = await listRegistrations({ status: 'all' });
    return all.find((r) => r.issuedUid === uid && ['admitted', 'provisioned', 'approved'].includes(r.status)) || null;
}

async function createRegistration(data = {}) {
    const now = new Date().toISOString();
    const id = `reg-${crypto.randomBytes(4).toString('hex')}`;
    const referenceNo = `SVU-REG-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const record = {
        id,
        referenceNo,
        fullName: String(data.fullName || '').trim(),
        personalEmail: String(data.personalEmail || '').trim().toLowerCase(),
        role: ['student', 'faculty', 'staff'].includes(data.role) ? data.role : 'student',
        department: String(data.department || '').trim(),
        program: String(data.program || '').trim(),
        phone: String(data.phone || '').trim(),
        nationalId: String(data.nationalId || '').trim(),
        gender: String(data.gender || '').trim(),
        dateOfBirth: String(data.dateOfBirth || '').trim(),
        intake: String(data.intake || 'Fall 2026').trim(),
        studyMode: String(data.studyMode || 'Full-Time (On-Campus)').trim(),
        previousSchool: String(data.previousSchool || '').trim(),
        qualification: String(data.qualification || '').trim(),
        entryGrade: String(data.entryGrade || '').trim(),
        nextOfKinName: String(data.nextOfKinName || '').trim(),
        nextOfKinPhone: String(data.nextOfKinPhone || '').trim(),
        passportPhoto: String(data.passportPhoto || '').trim(),
        eligibility: data.eligibility || { eligible: true, label: 'Pending Review', reason: '' },
        proposedSchoolEmail: String(data.proposedSchoolEmail || '').trim().toLowerCase(),
        schoolEmail: '',
        issuedPassword: '',
        issuedUid: '',
        studentId: '',
        status: 'pending',
        emailDeliveryStatus: 'not_sent',
        emailError: '',
        emailSentAt: '',
        sharedAt: '',
        approvedBy: '',
        approvedAt: '',
        rejectionReason: '',
        createdAt: now,
        updatedAt: now
    };

    if (isAdminConfigured && db) {
        await db.collection('registrations').doc(id).set(record);
        return record;
    }

    const local = readLocalDb();
    local.registrations = [record, ...(local.registrations || [])];
    writeLocalDb(local);
    return record;
}

async function updateRegistration(id, patch = {}) {
    const updates = { ...patch, updatedAt: new Date().toISOString() };

    if (isAdminConfigured && db) {
        const ref = db.collection('registrations').doc(id);
        const snap = await ref.get();
        if (!snap.exists) return null;
        const updated = { id: snap.id, ...snap.data(), ...updates };
        await ref.set(updates, { merge: true });
        return updated;
    }

    const local = readLocalDb();
    const regs = local.registrations || [];
    const idx = regs.findIndex((r) => r.id === id);
    if (idx === -1) return null;

    regs[idx] = { ...regs[idx], ...updates };
    local.registrations = regs;
    writeLocalDb(local);
    return regs[idx];
}

async function getMandatoryFees() {
    return MANDATORY_FEES;
}

/* ===========================
   SCHOOLS & 50-COURSE MAJORS (REGISTRAR)
   =========================== */

async function listSchools() {
    let schools = [];
    if (isAdminConfigured && db) {
        const snap = await db.collection('schools').get();
        if (snap.empty) {
            const batch = db.batch();
            SEED_SCHOOLS.forEach((s) => batch.set(db.collection('schools').doc(s.id), s));
            await batch.commit();
            schools = [...SEED_SCHOOLS];
        } else {
            schools = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        }
    } else {
        const local = readLocalDb();
        schools = Array.isArray(local.schools) && local.schools.length > 0 ? [...local.schools] : [...SEED_SCHOOLS];
    }

    return schools.sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99) || String(a.name || '').localeCompare(String(b.name || '')));
}

async function saveSchool(data = {}, actor = 'registrar') {
    const name = String(data.name || '').trim();
    if (!name) throw new Error('School name is required.');
    const code = String(data.code || name.replace(/[^A-Za-z]/g, '').slice(0, 4)).trim().toUpperCase();
    const id = String(data.id || code.toLowerCase() || slugifyProgram(name)).trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const now = new Date().toISOString();

    const existingList = await listSchools();
    const prev = existingList.find((s) => s.id === id);

    const record = {
        id,
        code,
        name,
        dean: String(data.dean || prev?.dean || 'Office of the Dean').trim(),
        description: String(data.description || prev?.description || '').trim(),
        email: String(data.email || prev?.email || `${code.toLowerCase()}@svu.ac.ke`).trim(),
        suggestedRatePerUnit: Math.max(0, Number(data.suggestedRatePerUnit ?? prev?.suggestedRatePerUnit ?? 18000)),
        order: Number(data.order ?? prev?.order ?? (existingList.length + 1)),
        updatedBy: String(actor || 'registrar'),
        updatedAt: now
    };

    if (isAdminConfigured && db) {
        await db.collection('schools').doc(id).set(record, { merge: true });
        return record;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.schools) ? [...local.schools] : [...SEED_SCHOOLS];
    const idx = list.findIndex((s) => s.id === id);
    if (idx !== -1) list[idx] = { ...list[idx], ...record };
    else list.push(record);
    local.schools = list;
    writeLocalDb(local);
    return record;
}

async function deleteSchool(id) {
    const cleanId = String(id || '').trim().toLowerCase();
    if (!cleanId) return false;
    if (isAdminConfigured && db) {
        await db.collection('schools').doc(cleanId).delete();
        return true;
    }
    const local = readLocalDb();
    const list = Array.isArray(local.schools) ? local.schools : [];
    const next = list.filter((s) => s.id !== cleanId);
    if (next.length === list.length) return false;
    local.schools = next;
    writeLocalDb(local);
    return true;
}

function normalizeMajorCourses(rawCourses = [], prefix = 'GEN', majorName = '', schoolCode = 'SVU', autoGenerate = false) {
    let list = Array.isArray(rawCourses) ? rawCourses : [];
    if (autoGenerate && list.length < TOTAL_COURSES_FOR_GRADUATION) {
        const starter = buildStarterCurriculum(prefix, majorName, schoolCode);
        const existingKeys = new Set(list.map((c) => `${Number(c.semesterNumber) || 1}:${String(c.code || '').trim().toUpperCase()}`));
        const existingCountPerSem = {};
        list.forEach((c) => {
            const sem = Math.min(TOTAL_SEMESTERS, Math.max(1, Number(c.semesterNumber) || 1));
            existingCountPerSem[sem] = (existingCountPerSem[sem] || 0) + 1;
        });

        for (const sCourse of starter) {
            if (list.length >= TOTAL_COURSES_FOR_GRADUATION) break;
            const sem = sCourse.semesterNumber;
            const key = `${sem}:${sCourse.code.toUpperCase()}`;
            if ((existingCountPerSem[sem] || 0) < COURSES_PER_SEMESTER && !existingKeys.has(key)) {
                list.push(sCourse);
                existingKeys.add(key);
                existingCountPerSem[sem] = (existingCountPerSem[sem] || 0) + 1;
            }
        }
    }

    return list
        .map((c, idx) => {
            const sem = Math.min(TOTAL_SEMESTERS, Math.max(1, Number(c.semesterNumber) || 1));
            const code = String(c.code || `${prefix} ${100 + idx}`).trim().toUpperCase();
            const title = String(c.title || '').trim();
            return {
                id: String(c.id || `${slugifyProgram(code)}-${sem}-${idx + 1}`).trim(),
                code,
                title,
                semesterNumber: sem,
                units: UNITS_PER_COURSE,
                category: ['Core', 'Major', 'Lab/Practicum', 'Capstone'].includes(c.category) ? c.category : 'Major',
                order: idx + 1
            };
        })
        .filter((c) => c.title.length > 0)
        .sort((a, b) => a.semesterNumber - b.semesterNumber || a.order - b.order)
        .map((c, idx) => ({ ...c, order: idx + 1 }));
}

async function listMajors({ schoolId = '', publishedOnly = false } = {}) {
    let majors = [];
    if (isAdminConfigured && db) {
        const snap = await db.collection('majors').get();
        if (snap.empty) {
            const batch = db.batch();
            SEED_MAJORS.forEach((m) => batch.set(db.collection('majors').doc(m.id), m));
            await batch.commit();
            majors = [...SEED_MAJORS];
        } else {
            majors = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        }
    } else {
        const local = readLocalDb();
        majors = Array.isArray(local.majors) && local.majors.length > 0 ? [...local.majors] : [...SEED_MAJORS];
    }

    return majors
        .filter((m) => (!schoolId || schoolId === 'all' || String(m.schoolId || '').toLowerCase() === String(schoolId).toLowerCase()))
        .filter((m) => (!publishedOnly || m.published !== false))
        .sort((a, b) => String(a.schoolId || '').localeCompare(String(b.schoolId || '')) || String(a.name || '').localeCompare(String(b.name || '')));
}

async function getMajorById(id) {
    const cleanId = String(id || '').trim().toLowerCase();
    if (!cleanId) return null;
    if (isAdminConfigured && db) {
        const snap = await db.collection('majors').doc(cleanId).get();
        if (snap.exists) return { id: snap.id, ...snap.data() };
    }
    const all = await listMajors();
    return all.find((m) => String(m.id || '').toLowerCase() === cleanId || String(m.name || '').trim().toLowerCase() === cleanId) || null;
}

async function saveMajor(data = {}, actor = 'registrar') {
    const name = String(data.name || '').trim();
    if (!name) throw new Error('Major name is required.');
    const schoolId = String(data.schoolId || '').trim().toLowerCase();
    if (!schoolId) throw new Error('Please select a school for this major.');

    const schools = await listSchools();
    const school = schools.find((s) => s.id === schoolId || s.code.toLowerCase() === schoolId || s.name.toLowerCase() === schoolId);
    const resolvedSchoolId = school ? school.id : schoolId;
    const schoolCode = school ? school.code : 'SVU';

    const code = String(data.code || name.replace(/[^A-Za-z]/g, '').slice(0, 3)).trim().toUpperCase();
    const id = String(data.id || slugifyProgram(name)).trim().toLowerCase();
    const existing = await getMajorById(id);

    const hasIncomingCourses = Array.isArray(data.courses);
    const sourceCourses = hasIncomingCourses ? data.courses : (existing?.courses || []);
    const autoGenerate = Boolean(data.autoGenerateCourses);
    const courses = normalizeMajorCourses(sourceCourses, code, name, schoolCode, autoGenerate);
    const courseCount = courses.length;
    const totalUnits = courseCount * UNITS_PER_COURSE;
    const now = new Date().toISOString();

    const record = {
        id,
        code,
        name,
        schoolId: resolvedSchoolId,
        degreeLevel: String(data.degreeLevel || existing?.degreeLevel || 'Undergraduate').trim(),
        description: String(data.description !== undefined ? data.description : (existing?.description || '')).trim(),
        coursesPerSemester: COURSES_PER_SEMESTER,
        unitsPerCourse: UNITS_PER_COURSE,
        totalSemesters: TOTAL_SEMESTERS,
        totalCoursesRequired: TOTAL_COURSES_FOR_GRADUATION,
        totalUnitsRequired: TOTAL_UNITS_FOR_GRADUATION,
        courses,
        courseCount,
        totalUnits,
        isComplete: courseCount >= TOTAL_COURSES_FOR_GRADUATION,
        published: data.published !== undefined ? Boolean(data.published) : (existing ? existing.published !== false : true),
        updatedBy: String(actor || 'registrar'),
        createdAt: existing?.createdAt || now,
        updatedAt: now
    };

    if (isAdminConfigured && db) {
        await db.collection('majors').doc(id).set(record);
        return record;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.majors) ? [...local.majors] : [...SEED_MAJORS];
    const idx = list.findIndex((m) => m.id === id);
    if (idx !== -1) list[idx] = record;
    else list.push(record);
    local.majors = list;
    writeLocalDb(local);
    return record;
}

async function deleteMajor(id) {
    const cleanId = String(id || '').trim().toLowerCase();
    if (!cleanId) return false;
    if (isAdminConfigured && db) {
        await db.collection('majors').doc(cleanId).delete();
        return true;
    }
    const local = readLocalDb();
    const list = Array.isArray(local.majors) ? local.majors : [];
    const next = list.filter((m) => m.id !== cleanId);
    if (next.length === list.length) return false;
    local.majors = next;
    writeLocalDb(local);
    return true;
}

/* ===========================
   FINANCE-MANAGED SCHOOL & PROGRAMME FEE STRUCTURES
   Default formula: 5 Courses/Sem × 3 Units/Course = 15 Units/Sem × Rate/Unit (KES)
   =========================== */

function slugifyProgram(name = '') {
    return String(name || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || `prog-${crypto.randomBytes(3).toString('hex')}`;
}

function normalizeFeeStructure(data = {}, existingId = '', actor = 'finance') {
    const rawSchoolId = String(data.schoolId || '').trim().toLowerCase();
    const rawProgram = String(data.program || '').trim();
    const scope = data.scope === 'program' || (!rawSchoolId && rawProgram) ? 'program' : 'school';

    if (scope === 'school' && !rawSchoolId && !String(data.school || '').trim()) {
        throw new Error('School selection is required for a school fee structure.');
    }
    if (scope === 'program' && !rawProgram) {
        throw new Error('Programme name is required.');
    }

    const schoolId = rawSchoolId || slugifyProgram(data.school || '');
    const id = String(existingId || data.id || (scope === 'school' ? `school-${schoolId}` : slugifyProgram(rawProgram))).trim().toLowerCase();
    const school = String(data.school || '').trim();
    const program = scope === 'program' ? rawProgram : (rawProgram || `All ${school || 'School'} Majors`);
    const academicYear = String(data.academicYear || `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`).trim();

    const coursesPerSemester = Math.max(1, Number(data.coursesPerSemester) || COURSES_PER_SEMESTER);
    const unitsPerCourse = Math.max(1, Number(data.unitsPerCourse) || UNITS_PER_COURSE);
    const unitsPerSemester = coursesPerSemester * unitsPerCourse;
    const totalSemesters = Math.max(1, Number(data.totalSemesters) || TOTAL_SEMESTERS);
    const billingBasis = data.billingBasis === 'per_course' ? 'per_course' : 'per_unit';
    const ratePerUnit = Math.max(0, Number(data.ratePerUnit) || 0);

    const costPerCourse = ratePerUnit > 0
        ? (billingBasis === 'per_course' ? ratePerUnit : ratePerUnit * unitsPerCourse)
        : Math.round((Math.max(0, Number(data.tuitionPerSemester) || 0)) / coursesPerSemester);

    const tuitionPerSemester = ratePerUnit > 0
        ? (billingBasis === 'per_course' ? ratePerUnit * coursesPerSemester : ratePerUnit * unitsPerSemester)
        : Math.max(0, Number(data.tuitionPerSemester) || 0);

    const rawStatutory = Array.isArray(data.statutoryFees) ? data.statutoryFees : MANDATORY_FEES;
    const statutoryFees = rawStatutory
        .map((item, idx) => ({
            id: String(item.id || `fee-${idx + 1}`).trim(),
            label: String(item.label || '').trim(),
            amount: Math.max(0, Number(item.amount) || 0)
        }))
        .filter((item) => item.label.length > 0);

    const statutoryTotal = statutoryFees.reduce((sum, item) => sum + item.amount, 0);
    const totalPerSemester = tuitionPerSemester + statutoryTotal;
    const annualTotal2Sem = totalPerSemester * 2;
    const annualTotal3Sem = totalPerSemester * 3;
    const fullProgramTotal = totalPerSemester * totalSemesters;
    const now = new Date().toISOString();

    return {
        id,
        scope,
        schoolId: scope === 'school' ? schoolId : rawSchoolId,
        school,
        program,
        academicYear,
        currency: 'KES',
        billingBasis,
        ratePerUnit,
        coursesPerSemester,
        unitsPerCourse,
        unitsPerSemester,
        totalSemesters,
        costPerCourse,
        tuitionPerSemester,
        statutoryFees,
        statutoryTotal,
        totalPerSemester,
        annualTotal2Sem,
        annualTotal3Sem,
        fullProgramTotal,
        published: data.published !== false,
        notes: String(data.notes || '').trim(),
        updatedBy: String(actor || 'finance').trim(),
        updatedAt: now
    };
}

async function listFeeStructures() {
    const normalizedSeeds = SEED_FEE_STRUCTURES.map((s) => normalizeFeeStructure(s, s.id, 'finance'));
    let items = [];
    if (isAdminConfigured && db) {
        const snap = await db.collection('fee_structures').get();
        if (snap.empty) {
            const batch = db.batch();
            normalizedSeeds.forEach((doc) => batch.set(db.collection('fee_structures').doc(doc.id), { ...doc, createdAt: doc.updatedAt }));
            await batch.commit();
            items = normalizedSeeds;
        } else {
            items = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            const existingIds = new Set(items.map((i) => String(i.id || '').toLowerCase()));
            const missing = normalizedSeeds.filter((s) => !existingIds.has(s.id));
            if (missing.length > 0) {
                const batch = db.batch();
                missing.forEach((doc) => {
                    batch.set(db.collection('fee_structures').doc(doc.id), { ...doc, createdAt: doc.updatedAt });
                    items.push(doc);
                });
                await batch.commit();
            }
        }
    } else {
        const local = readLocalDb();
        items = Array.isArray(local.feeStructures) ? [...local.feeStructures] : [];
        const existingIds = new Set(items.map((i) => String(i.id || '').toLowerCase()));
        let dirty = false;
        normalizedSeeds.forEach((doc) => {
            if (!existingIds.has(doc.id)) {
                items.push({ ...doc, createdAt: doc.updatedAt });
                dirty = true;
            }
        });
        if (dirty) {
            local.feeStructures = items;
            writeLocalDb(local);
        }
    }

    return items.sort((a, b) => {
        if (a.scope === 'school' && b.scope !== 'school') return -1;
        if (a.scope !== 'school' && b.scope === 'school') return 1;
        const schoolCmp = String(a.school || '').localeCompare(String(b.school || ''));
        if (schoolCmp !== 0) return schoolCmp;
        return String(a.program || '').localeCompare(String(b.program || ''));
    });
}

async function getFeeStructureForProgram(program = '', schoolNameOrId = '') {
    const cleanProg = String(program || '').trim().toLowerCase();
    const progSlug = cleanProg ? slugifyProgram(cleanProg) : '';
    const [list, majors, schools] = await Promise.all([
        listFeeStructures(),
        listMajors(),
        listSchools()
    ]);

    // 1. Exact programme-level override
    if (cleanProg) {
        const progMatch = list.find(
            (fsItem) =>
                (fsItem.scope === 'program' || !fsItem.scope) && (
                    String(fsItem.id || '').toLowerCase() === progSlug ||
                    String(fsItem.program || '').trim().toLowerCase() === cleanProg
                )
        );
        if (progMatch) return progMatch;
    }

    // 2. Match via major -> schoolId -> school fee structure
    let resolvedSchoolId = '';
    if (cleanProg) {
        const matchedMajor = majors.find(
            (m) => String(m.name || '').trim().toLowerCase() === cleanProg || String(m.id || '').toLowerCase() === progSlug
        );
        if (matchedMajor?.schoolId) resolvedSchoolId = matchedMajor.schoolId.toLowerCase();
    }

    // 3. Fallback via passed school name / code / id
    if (!resolvedSchoolId && schoolNameOrId) {
        const cleanSchool = String(schoolNameOrId).trim().toLowerCase();
        const matchedSchool = schools.find(
            (s) =>
                String(s.id || '').toLowerCase() === cleanSchool ||
                String(s.code || '').toLowerCase() === cleanSchool ||
                String(s.name || '').trim().toLowerCase() === cleanSchool
        );
        resolvedSchoolId = matchedSchool ? matchedSchool.id.toLowerCase() : slugifyProgram(cleanSchool);
    }

    if (resolvedSchoolId) {
        const schoolMatch = list.find(
            (fsItem) =>
                fsItem.scope === 'school' && (
                    String(fsItem.schoolId || '').toLowerCase() === resolvedSchoolId ||
                    String(fsItem.id || '').toLowerCase() === `school-${resolvedSchoolId}`
                )
        );
        if (schoolMatch) return schoolMatch;
    }

    // 4. Last fallback: compare school name text
    if (schoolNameOrId) {
        const cleanSchoolName = String(schoolNameOrId).trim().toLowerCase();
        return list.find(
            (fsItem) => fsItem.scope === 'school' && String(fsItem.school || '').trim().toLowerCase() === cleanSchoolName
        ) || null;
    }

    return null;
}

async function saveFeeStructure(data = {}, actor = 'finance') {
    const record = normalizeFeeStructure(data, data.id || '', actor);

    if (isAdminConfigured && db) {
        const ref = db.collection('fee_structures').doc(record.id);
        const snap = await ref.get();
        const finalDoc = {
            ...record,
            createdAt: snap.exists && snap.data().createdAt ? snap.data().createdAt : record.updatedAt
        };
        await ref.set(finalDoc);
        return finalDoc;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.feeStructures) ? [...local.feeStructures] : [];
    const idx = list.findIndex((item) => item.id === record.id);
    const finalDoc = {
        ...record,
        createdAt: idx !== -1 && list[idx].createdAt ? list[idx].createdAt : record.updatedAt
    };
    if (idx !== -1) list[idx] = finalDoc;
    else list.push(finalDoc);
    local.feeStructures = list;
    writeLocalDb(local);
    return finalDoc;
}

async function deleteFeeStructure(id) {
    const cleanId = String(id || '').trim();
    if (!cleanId) return false;

    if (isAdminConfigured && db) {
        await db.collection('fee_structures').doc(cleanId).delete();
        return true;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.feeStructures) ? local.feeStructures : [];
    const next = list.filter((item) => item.id !== cleanId);
    if (next.length === list.length) return false;
    local.feeStructures = next;
    writeLocalDb(local);
    return true;
}

/* ===========================
   FULL-YEAR TRIMESTER ACADEMIC CALENDAR (Sept – Aug)
   =========================== */

async function getAcademicCalendar() {
    if (isAdminConfigured && db) {
        const snap = await db.collection('academic_calendar').get();
        let events = [];
        if (snap.empty) {
            const batch = db.batch();
            for (const ev of SEED_ACADEMIC_CALENDAR.events) {
                batch.set(db.collection('academic_calendar').doc(ev.id), ev);
            }
            await batch.commit();
            events = SEED_ACADEMIC_CALENDAR.events.map((e) => ({ ...e }));
        } else {
            events = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        }
        events.sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));
        return {
            ...SEED_ACADEMIC_CALENDAR,
            events
        };
    }

    const local = readLocalDb();
    const cal = local.academicCalendar && Array.isArray(local.academicCalendar.events)
        ? local.academicCalendar
        : SEED_ACADEMIC_CALENDAR;
    const events = [...cal.events].sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));
    return {
        ...SEED_ACADEMIC_CALENDAR,
        ...cal,
        events
    };
}

async function saveAcademicCalendarEvent(eventData = {}, actor = 'registrar') {
    const title = String(eventData.title || '').trim();
    const trimester = String(eventData.trimester || 'Fall 2026').trim();
    const startDate = String(eventData.startDate || '').trim();
    const endDate = String(eventData.endDate || startDate).trim();
    const category = CALENDAR_CATEGORIES.includes(String(eventData.category || '').trim())
        ? String(eventData.category).trim()
        : 'Academic';
    if (!title) throw new Error('Calendar event title is required.');
    if (!startDate) throw new Error('Start date is required.');
    if (!trimester) throw new Error('Trimester is required.');

    const now = new Date().toISOString();
    const id = String(eventData.id || '').trim() || `cal-${crypto.randomBytes(4).toString('hex')}`;
    const record = {
        id,
        trimester,
        startDate,
        endDate: endDate >= startDate ? endDate : startDate,
        title,
        category,
        description: String(eventData.description || '').trim(),
        audience: String(eventData.audience || 'All Students').trim(),
        updatedBy: String(actor || 'registrar'),
        updatedAt: now
    };

    if (isAdminConfigured && db) {
        const ref = db.collection('academic_calendar').doc(id);
        const snap = await ref.get();
        const finalDoc = {
            ...record,
            createdAt: snap.exists && snap.data().createdAt ? snap.data().createdAt : now
        };
        await ref.set(finalDoc);
        return finalDoc;
    }

    const local = readLocalDb();
    const cal = local.academicCalendar && Array.isArray(local.academicCalendar.events)
        ? { ...local.academicCalendar, events: [...local.academicCalendar.events] }
        : { ...SEED_ACADEMIC_CALENDAR, events: SEED_ACADEMIC_CALENDAR.events.map((e) => ({ ...e })) };
    const idx = cal.events.findIndex((e) => e.id === id);
    const finalDoc = {
        ...record,
        createdAt: idx !== -1 && cal.events[idx].createdAt ? cal.events[idx].createdAt : now
    };
    if (idx !== -1) cal.events[idx] = finalDoc;
    else cal.events.push(finalDoc);
    cal.events.sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));
    local.academicCalendar = cal;
    writeLocalDb(local);
    return finalDoc;
}

async function deleteAcademicCalendarEvent(id) {
    const cleanId = String(id || '').trim();
    if (!cleanId) return false;

    if (isAdminConfigured && db) {
        const ref = db.collection('academic_calendar').doc(cleanId);
        const snap = await ref.get();
        if (!snap.exists) return false;
        await ref.delete();
        return true;
    }

    const local = readLocalDb();
    const cal = local.academicCalendar && Array.isArray(local.academicCalendar.events)
        ? { ...local.academicCalendar, events: [...local.academicCalendar.events] }
        : { ...SEED_ACADEMIC_CALENDAR, events: SEED_ACADEMIC_CALENDAR.events.map((e) => ({ ...e })) };
    const next = cal.events.filter((e) => e.id !== cleanId);
    if (next.length === cal.events.length) return false;
    cal.events = next;
    local.academicCalendar = cal;
    writeLocalDb(local);
    return true;
}

/* ===========================
   5-DAY ORIENTATION PROGRAM (Monday – Friday, Week Before Reporting)
   =========================== */

async function getOrientationProgram() {
    if (isAdminConfigured && db) {
        const ref = db.collection('orientation_programs').doc('default-orientation');
        const snap = await ref.get();
        if (!snap.exists) {
            await ref.set(SEED_ORIENTATION_PROGRAM);
            return JSON.parse(JSON.stringify(SEED_ORIENTATION_PROGRAM));
        }
        const data = snap.data() || {};
        return {
            ...SEED_ORIENTATION_PROGRAM,
            ...data,
            id: snap.id,
            days: Array.isArray(data.days) && data.days.length === 5 ? data.days : SEED_ORIENTATION_PROGRAM.days
        };
    }

    const local = readLocalDb();
    const ori = local.orientationProgram && Array.isArray(local.orientationProgram.days) && local.orientationProgram.days.length === 5
        ? local.orientationProgram
        : SEED_ORIENTATION_PROGRAM;
    return JSON.parse(JSON.stringify(ori));
}

async function saveOrientationProgram(programData = {}, actor = 'registrar') {
    const existing = await getOrientationProgram();
    const now = new Date().toISOString();

    const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const rawDays = Array.isArray(programData.days) && programData.days.length === 5
        ? programData.days
        : existing.days;

    const normalizedDays = rawDays.map((day, idx) => {
        const dayNumber = idx + 1;
        const sessions = Array.isArray(day.sessions)
            ? day.sessions
                .filter((s) => s && String(s.title || '').trim())
                .map((s, sIdx) => ({
                    id: String(s.id || `d${dayNumber}-s${sIdx + 1}-${crypto.randomBytes(2).toString('hex')}`),
                    startTime: String(s.startTime || '08:30').trim(),
                    endTime: String(s.endTime || '10:00').trim(),
                    title: String(s.title || '').trim(),
                    venue: String(s.venue || 'Main Quadrangle').trim(),
                    office: String(s.office || 'Office of the Registrar').trim(),
                    description: String(s.description || '').trim()
                }))
                .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime)))
            : [];

        return {
            dayNumber,
            dayLabel: `Day ${dayNumber}`,
            weekday: String(day.weekday || weekdays[idx]).trim(),
            theme: String(day.theme || existing.days[idx]?.theme || `Orientation Day ${dayNumber}`).trim(),
            accentColor: String(day.accentColor || existing.days[idx]?.accentColor || '#0f1b3d').trim(),
            summary: String(day.summary || '').trim(),
            sessions
        };
    });

    const checklist = Array.isArray(programData.reportingChecklist)
        ? programData.reportingChecklist.map((i) => String(i || '').trim()).filter(Boolean)
        : existing.reportingChecklist;

    const contacts = Array.isArray(programData.contacts)
        ? programData.contacts
            .filter((c) => c && String(c.office || '').trim())
            .map((c) => ({
                office: String(c.office || '').trim(),
                phone: String(c.phone || '').trim(),
                email: String(c.email || '').trim(),
                location: String(c.location || '').trim()
            }))
        : existing.contacts;

    const updated = {
        ...existing,
        id: 'default-orientation',
        academicYear: String(programData.academicYear || existing.academicYear || ACADEMIC_YEAR).trim(),
        title: String(programData.title || existing.title || SEED_ORIENTATION_PROGRAM.title).trim(),
        subtitle: String(programData.subtitle || existing.subtitle || SEED_ORIENTATION_PROGRAM.subtitle).trim(),
        issuedBy: String(programData.issuedBy || existing.issuedBy || SEED_ORIENTATION_PROGRAM.issuedBy).trim(),
        dressCode: String(programData.dressCode ?? existing.dressCode ?? '').trim(),
        welcomeMessage: String(programData.welcomeMessage ?? existing.welcomeMessage ?? '').trim(),
        reportingChecklist: checklist,
        contacts,
        days: normalizedDays,
        updatedBy: String(actor || 'registrar'),
        updatedAt: now
    };

    if (isAdminConfigured && db) {
        await db.collection('orientation_programs').doc('default-orientation').set(updated);
        return updated;
    }

    const local = readLocalDb();
    local.orientationProgram = updated;
    writeLocalDb(local);
    return updated;
}

/* ===========================
   CROSS-DEPARTMENT SERVICE REQUESTS & PERSONAL EMAIL RESOLUTION
   - Finance: Fee Balance PDF Email Requests
   - Registrar: Official Transcript PDF Email Requests
   - ICT: Password Reset / Account Recovery Requests
   =========================== */

async function resolvePersonalEmailForUser({ uid = '', schoolEmail = '', studentId = '', fallbackEmail = '' } = {}) {
    const cleanUid = String(uid || '').trim();
    const cleanSchool = String(schoolEmail || '').trim().toLowerCase();
    const cleanStudId = String(studentId || '').trim().toLowerCase();
    const allRegs = await listRegistrations({ status: 'all' });

    const match = allRegs.find((r) => {
        if (cleanUid && r.issuedUid === cleanUid) return true;
        if (cleanSchool && String(r.schoolEmail || '').trim().toLowerCase() === cleanSchool) return true;
        if (cleanStudId && String(r.studentId || '').trim().toLowerCase() === cleanStudId) return true;
        return false;
    });

    if (match && match.personalEmail) {
        return {
            recipientEmail: String(match.personalEmail).trim().toLowerCase(),
            source: 'registration',
            registration: match
        };
    }

    if (cleanUid) {
        const rec = await getStudentRecord(cleanUid);
        if (rec?.profile?.personalEmail) {
            return {
                recipientEmail: String(rec.profile.personalEmail).trim().toLowerCase(),
                source: 'profile',
                registration: match || null
            };
        }
    }

    const fb = String(fallbackEmail || '').trim().toLowerCase();
    if (fb) {
        return {
            recipientEmail: fb,
            source: 'fallback',
            registration: match || null
        };
    }

    return {
        recipientEmail: '',
        source: 'none',
        registration: match || null
    };
}

async function findRegistrationByIdentifier(identifier = '') {
    const clean = String(identifier || '').trim().toLowerCase();
    if (!clean) return null;
    const allRegs = await listRegistrations({ status: 'all' });
    return allRegs.find((r) =>
        String(r.schoolEmail || '').trim().toLowerCase() === clean ||
        String(r.personalEmail || '').trim().toLowerCase() === clean ||
        String(r.studentId || '').trim().toLowerCase() === clean ||
        String(r.referenceNo || '').trim().toLowerCase() === clean
    ) || null;
}

async function createServiceRequest(data = {}) {
    const type = String(data.type || '').trim();
    const departmentMap = {
        fee_statement: { department: 'finance', prefix: 'FIN' },
        official_transcript: { department: 'registrar', prefix: 'TR' },
        password_reset: { department: 'ict', prefix: 'ICT' }
    };
    const meta = departmentMap[type];
    if (!meta) throw new Error('Invalid service request type.');

    const now = new Date().toISOString();
    const id = `srq-${crypto.randomBytes(4).toString('hex')}`;
    const referenceNo = `SVU-${meta.prefix}-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const record = {
        id,
        referenceNo,
        type,
        department: meta.department,
        status: 'pending',
        uid: String(data.uid || '').trim(),
        studentId: String(data.studentId || '').trim(),
        fullName: String(data.fullName || 'Portal User').trim(),
        role: String(data.role || 'student').trim(),
        program: String(data.program || '').trim(),
        schoolEmail: String(data.schoolEmail || '').trim().toLowerCase(),
        personalEmail: String(data.personalEmail || '').trim().toLowerCase(),
        note: String(data.note || '').trim(),
        emailSentTo: '',
        emailStatus: 'pending',
        emailError: '',
        fulfilledBy: '',
        fulfilledAt: '',
        rejectReason: '',
        createdAt: now,
        updatedAt: now
    };

    if (isAdminConfigured && db) {
        await db.collection('service_requests').doc(id).set(record);
        return record;
    }

    const local = readLocalDb();
    local.serviceRequests = [record, ...(Array.isArray(local.serviceRequests) ? local.serviceRequests : [])];
    writeLocalDb(local);
    return record;
}

async function listServiceRequests({ department = 'all', type = 'all', uid = '', status = 'all' } = {}) {
    let list = [];
    if (isAdminConfigured && db) {
        const snap = await db.collection('service_requests').get();
        list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } else {
        const local = readLocalDb();
        list = Array.isArray(local.serviceRequests) ? [...local.serviceRequests] : [];
    }

    const depFilter = String(department || 'all').toLowerCase();
    const typeFilter = String(type || 'all').toLowerCase();
    const statusFilter = String(status || 'all').toLowerCase();
    const uidFilter = String(uid || '').trim();

    return list
        .filter((item) => {
            if (depFilter !== 'all' && String(item.department || '').toLowerCase() !== depFilter) return false;
            if (typeFilter !== 'all' && String(item.type || '').toLowerCase() !== typeFilter) return false;
            if (statusFilter !== 'all' && String(item.status || '').toLowerCase() !== statusFilter) return false;
            if (uidFilter && String(item.uid || '') !== uidFilter) return false;
            return true;
        })
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

async function getServiceRequestById(id) {
    const cleanId = String(id || '').trim();
    if (!cleanId) return null;

    if (isAdminConfigured && db) {
        const snap = await db.collection('service_requests').doc(cleanId).get();
        return snap.exists ? { id: snap.id, ...snap.data() } : null;
    }

    const local = readLocalDb();
    return (Array.isArray(local.serviceRequests) ? local.serviceRequests : []).find((r) => r.id === cleanId) || null;
}

async function updateServiceRequest(id, patch = {}) {
    const cleanId = String(id || '').trim();
    if (!cleanId) return null;
    const now = new Date().toISOString();
    const safePatch = { ...patch, updatedAt: now };

    if (isAdminConfigured && db) {
        const ref = db.collection('service_requests').doc(cleanId);
        const snap = await ref.get();
        if (!snap.exists) return null;
        const updated = { id: snap.id, ...snap.data(), ...safePatch };
        await ref.set(safePatch, { merge: true });
        return updated;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.serviceRequests) ? [...local.serviceRequests] : [];
    const idx = list.findIndex((r) => r.id === cleanId);
    if (idx === -1) return null;
    const updated = { ...list[idx], ...safePatch };
    list[idx] = updated;
    local.serviceRequests = list;
    writeLocalDb(local);
    return updated;
}

/* ===========================
   FACULTY-TO-STUDENT CLASS MESSAGES (Direct & Broadcast)
   =========================== */

async function createClassMessage(data = {}) {
    const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const record = {
        id,
        courseId: String(data.courseId || '').trim(),
        courseCode: String(data.courseCode || '').trim(),
        courseTitle: String(data.courseTitle || '').trim(),
        semester: String(data.semester || CURRENT_SEMESTER).trim(),
        targetType: data.targetType === 'direct' ? 'direct' : 'class',
        senderUid: String(data.senderUid || '').trim(),
        senderName: String(data.senderName || 'Faculty Member').trim(),
        senderEmail: String(data.senderEmail || '').trim().toLowerCase(),
        senderStaffNumber: String(data.senderStaffNumber || '').trim(),
        recipientUids: Array.isArray(data.recipientUids) ? [...new Set(data.recipientUids.filter(Boolean))] : [],
        recipientNames: Array.isArray(data.recipientNames) ? data.recipientNames : [],
        recipientCount: Number(data.recipientCount) || (Array.isArray(data.recipientUids) ? data.recipientUids.length : 0),
        subject: String(data.subject || '').trim(),
        body: String(data.body || '').trim(),
        emailedCount: Number(data.emailedCount) || 0,
        readBy: [],
        createdAt: new Date().toISOString()
    };

    if (isAdminConfigured && db) {
        await db.collection('class_messages').doc(id).set(record);
        return record;
    }

    const local = readLocalDb();
    const list = Array.isArray(local.classMessages) ? [...local.classMessages] : [];
    list.unshift(record);
    local.classMessages = list;
    writeLocalDb(local);
    return record;
}

async function listClassMessages({ courseId = '', senderUid = '', senderEmail = '', targetType = '' } = {}) {
    let list = [];
    if (isAdminConfigured && db) {
        const snap = await db.collection('class_messages').get();
        list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    } else {
        const local = readLocalDb();
        list = Array.isArray(local.classMessages) ? [...local.classMessages] : [];
    }

    return list
        .filter((m) => (!courseId || m.courseId === courseId))
        .filter((m) => (!targetType || targetType === 'all' || m.targetType === targetType))
        .filter((m) => {
            if (!senderUid && !senderEmail) return true;
            const matchUid = senderUid && m.senderUid === senderUid;
            const matchEmail = senderEmail && String(m.senderEmail || '').toLowerCase() === String(senderEmail).toLowerCase();
            return matchUid || matchEmail;
        })
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

async function markClassMessageRead(messageId, uid) {
    const cleanId = String(messageId || '').trim();
    const cleanUid = String(uid || '').trim();
    if (!cleanId || !cleanUid) return null;

    if (isAdminConfigured && db) {
        const ref = db.collection('class_messages').doc(cleanId);
        const snap = await ref.get();
        if (!snap.exists) return null;
        const data = snap.data();
        const readBy = [...new Set([...(Array.isArray(data.readBy) ? data.readBy : []), cleanUid])];
        await ref.set({ readBy }, { merge: true });
        return { id: snap.id, ...data, readBy };
    }

    const local = readLocalDb();
    const list = Array.isArray(local.classMessages) ? [...local.classMessages] : [];
    const idx = list.findIndex((m) => m.id === cleanId);
    if (idx === -1) return null;
    const readBy = [...new Set([...(Array.isArray(list[idx].readBy) ? list[idx].readBy : []), cleanUid])];
    list[idx] = { ...list[idx], readBy };
    local.classMessages = list;
    writeLocalDb(local);
    return list[idx];
}

module.exports = {
    CURRENT_SEMESTER,
    ACADEMIC_YEAR,
    CALENDAR_CATEGORIES,
    SEED_ACADEMIC_CALENDAR,
    SEED_ORIENTATION_PROGRAM,
    FEE_DUE_DATE,
    MAX_COURSES_PER_TERM,
    MAX_CREDITS_PER_TERM,
    MAX_CLASS_CAPACITY,
    COURSES_PER_SEMESTER,
    UNITS_PER_COURSE,
    TOTAL_COURSES_FOR_GRADUATION,
    TOTAL_UNITS_FOR_GRADUATION,
    TOTAL_SEMESTERS,
    SEED_COURSES,
    FINANCE_CONTACT_INFO,
    SEED_FEE_STRUCTURES,
    getCourses,
    addCourse,
    updateCourse,
    deleteCourse,
    adjustCourseEnrollmentCount,
    resolveStudentSchool,
    listSchools,
    saveSchool,
    deleteSchool,
    listMajors,
    getMajorById,
    saveMajor,
    deleteMajor,
    listLectureRooms,
    saveLectureRoom,
    deleteLectureRoom,
    listLecturers,
    saveLecturer,
    assignCoursesToLecturer,
    deleteLecturer,
    createClassMessage,
    listClassMessages,
    markClassMessageRead,
    checkCandidateAgainstSchedules,
    validateCourseSchedule,
    ensureStudentInitialized,
    getStudentRecord,
    listAllStudents,
    saveStudentRecord,
    updateStudentProfile,
    updateStudentClearance,
    recordStudentGrade,
    submitGradeToRegistrar,
    listGradeSubmissions,
    compileStudentGradesToTranscript,
    returnGradeSubmission,
    updatePaymentStatus,
    listTickets,
    createTicket,
    addTicketReply,
    updateTicket,
    listRegistrations,
    getRegistrationById,
    findActiveRegistrationByPersonalEmail,
    findRegistrationByUid,
    nextRegistrationNumber,
    createRegistration,
    updateRegistration,
    getMandatoryFees,
    listFeeStructures,
    getFeeStructureForProgram,
    saveFeeStructure,
    deleteFeeStructure,
    getAcademicCalendar,
    saveAcademicCalendarEvent,
    deleteAcademicCalendarEvent,
    getOrientationProgram,
    saveOrientationProgram,
    resolvePersonalEmailForUser,
    findRegistrationByIdentifier,
    createServiceRequest,
    listServiceRequests,
    getServiceRequestById,
    updateServiceRequest,
    isAdminConfigured,
    projectId
};
