/* ===========================
   SEED DATA: FULL-YEAR TRIMESTER ACADEMIC CALENDAR & 5-DAY ORIENTATION PROGRAM
   Savannah Valley University (SVU) — Office of the Registrar & Academic Affairs
   Modeled on Kenyan Trimester Universities (Fall Sept–Dec, Spring Jan–Apr, Summer May–Aug)
   =========================== */

const ACADEMIC_YEAR = '2026/2027';

const CALENDAR_CATEGORIES = [
    'Orientation',
    'Registration',
    'Academic',
    'Finance',
    'Examinations',
    'Grading',
    'Campus Event',
    'Public Holiday',
    'Recess / Break',
    'Graduation'
];

const SEED_ACADEMIC_CALENDAR = {
    id: 'default-calendar',
    academicYear: ACADEMIC_YEAR,
    title: '2026/2027 Full-Year Trimester Academic Calendar',
    subtitle: 'September 2026 – August 2027 · Fall, Spring & Summer Trimesters (14 Weeks Each)',
    issuedBy: 'Office of the Registrar & Academic Affairs',
    approvedBy: 'University Senate — Savannah Valley University',
    notes: [
        'Savannah Valley University operates a three-trimester academic year: Fall (September – December), Spring (January – April), and Summer (May – August), each spanning 14 weeks of instruction and examinations.',
        'All continuing and incoming students must clear at least 50% of the semester fees (or obtain an approved Finance Director payment plan) prior to course registration.',
        'Students must achieve 100% fee clearance before the Examination Card Deadline in order to download their official Examination Card and sit for End-of-Semester Final Examinations.',
        'Kenyan statutory public holidays falling on weekdays are observed as campus-closed days; affected lectures are rescheduled by respective Schools.',
        'Dates are subject to official revision by the University Senate. Any amendments will be published through the Office of the Registrar and the SVU Campus Portal.'
    ],
    events: [
        /* ---- TRIMESTER 1: FALL 2026 (SEPTEMBER – DECEMBER 2026) ---- */
        {
            id: 'cal-fall26-ori',
            trimester: 'Fall 2026',
            startDate: '2026-08-31',
            endDate: '2026-09-04',
            title: 'Fall 2026 New Students’ 5-Day Orientation Week',
            category: 'Orientation',
            description: 'Mandatory Monday–Friday pre-reporting induction covering document verification, VC welcome, school briefings, EduSphere portal onboarding, finance clearance clinic, advising, clubs expo, and matriculation prep.',
            audience: 'New Incoming Students'
        },
        {
            id: 'cal-fall26-reg',
            trimester: 'Fall 2026',
            startDate: '2026-09-01',
            endDate: '2026-09-04',
            title: 'Continuing Students 50% Financial Clearance & Course Registration',
            category: 'Registration',
            description: 'Online course registration opens on the SVU Campus Portal for continuing students who have achieved 50% verified fee clearance.',
            audience: 'Continuing Students'
        },
        {
            id: 'cal-fall26-start',
            trimester: 'Fall 2026',
            startDate: '2026-09-07',
            endDate: '2026-09-07',
            title: 'Official Reporting Day & Fall 2026 Instruction Begins',
            category: 'Academic',
            description: 'All undergraduate and postgraduate classes commence for the 14-week Fall 2026 trimester (5 courses / 15 units per student).',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-fall26-adddrop',
            trimester: 'Fall 2026',
            startDate: '2026-09-07',
            endDate: '2026-09-11',
            title: 'Add / Drop & Late Course Registration Closes',
            category: 'Registration',
            description: 'Final window to swap, add, or drop registered courses without academic penalty or late-registration surcharge.',
            audience: 'All Students'
        },
        {
            id: 'cal-fall26-fin50',
            trimester: 'Fall 2026',
            startDate: '2026-09-18',
            endDate: '2026-09-18',
            title: 'Final Registration & 50% Fee Clearance Deadline',
            category: 'Finance',
            description: 'Strict deadline for all Fall 2026 students to finalize course registration and verify at least 50% semester fee payment with Student Finance.',
            audience: 'All Students'
        },
        {
            id: 'cal-fall26-matric',
            trimester: 'Fall 2026',
            startDate: '2026-09-25',
            endDate: '2026-09-25',
            title: 'Annual Matriculation Ceremony (Fall Cohort)',
            category: 'Campus Event',
            description: 'Formal academic oath and Senate welcome induction of all newly admitted undergraduate and postgraduate scholars.',
            audience: 'New Students & Senate'
        },
        {
            id: 'cal-fall26-clubs',
            trimester: 'Fall 2026',
            startDate: '2026-10-02',
            endDate: '2026-10-02',
            title: 'Student Clubs, Societies & Leadership Expo',
            category: 'Campus Event',
            description: 'University Quadrangle showcase featuring 35+ student clubs, innovation societies, athletics teams, and community outreach chapters.',
            audience: 'All Students'
        },
        {
            id: 'cal-fall26-mid',
            trimester: 'Fall 2026',
            startDate: '2026-10-19',
            endDate: '2026-10-23',
            title: 'Fall 2026 Mid-Semester Examinations',
            category: 'Examinations',
            description: 'Continuous assessment and mid-trimester examinations administered across all five academic schools (no exams on Mashujaa Day).',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-fall26-mashujaa',
            trimester: 'Fall 2026',
            startDate: '2026-10-20',
            endDate: '2026-10-20',
            title: 'Mashujaa Day (National Public Holiday) — Campus Closed',
            category: 'Public Holiday',
            description: 'Kenyan national holiday honoring heroes and heroines. All administrative offices, libraries, and lecture halls remain closed.',
            audience: 'Entire University'
        },
        {
            id: 'cal-fall26-wd',
            trimester: 'Fall 2026',
            startDate: '2026-10-30',
            endDate: '2026-10-30',
            title: 'Last Day to Withdraw from a Course with Grade “W”',
            category: 'Academic',
            description: 'Final day to formally withdraw from a registered course without GPA penalty (course recorded as “W” on transcript).',
            audience: 'All Students'
        },
        {
            id: 'cal-fall26-innov',
            trimester: 'Fall 2026',
            startDate: '2026-11-06',
            endDate: '2026-11-06',
            title: 'Annual Research, Science & Innovation Symposium',
            category: 'Campus Event',
            description: 'Faculty keynote presentations, postgraduate research posters, hackathon finals, and industry innovation showcases.',
            audience: 'All Schools & Guests'
        },
        {
            id: 'cal-fall26-fin100',
            trimester: 'Fall 2026',
            startDate: '2026-11-13',
            endDate: '2026-11-13',
            title: '100% Fee Clearance & Examination Card Deadline',
            category: 'Finance',
            description: 'All outstanding Fall 2026 tuition and statutory fee balances must be verified in full to unlock End-of-Semester Exam Cards.',
            audience: 'All Students'
        },
        {
            id: 'cal-fall26-rev',
            trimester: 'Fall 2026',
            startDate: '2026-11-23',
            endDate: '2026-11-27',
            title: 'Fall 2026 Reading & Revision Week',
            category: 'Academic',
            description: 'Dedicated independent study, lab sign-offs, faculty revision clinics, and examination room allocation publication.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-fall26-finals',
            trimester: 'Fall 2026',
            startDate: '2026-11-30',
            endDate: '2026-12-11',
            title: 'Fall 2026 End-of-Semester Final Examinations',
            category: 'Examinations',
            description: 'Two-week official university final examination period across all undergraduate and postgraduate programmes.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-fall26-jamhuri',
            trimester: 'Fall 2026',
            startDate: '2026-12-12',
            endDate: '2026-12-12',
            title: 'Jamhuri Day (Independence Holiday) — Campus Closed',
            category: 'Public Holiday',
            description: 'Kenyan national Independence Day public holiday. University offices and academic facilities closed.',
            audience: 'Entire University'
        },
        {
            id: 'cal-fall26-end',
            trimester: 'Fall 2026',
            startDate: '2026-12-14',
            endDate: '2026-12-14',
            title: 'Fall 2026 Semester Ends & Student Hostels Close',
            category: 'Academic',
            description: 'Official conclusion of Fall 2026. Residential students check out of campus hostels for the End-of-Year Recess.',
            audience: 'All Students'
        },
        {
            id: 'cal-fall26-grades',
            trimester: 'Fall 2026',
            startDate: '2026-12-18',
            endDate: '2026-12-18',
            title: 'Lecturer Final Grade Submission Deadline (Fall 2026)',
            category: 'Grading',
            description: 'All full-time and adjunct lecturers submit moderated Fall 2026 final course grades to the Office of the Registrar.',
            audience: 'Faculty & Adjunct Staff'
        },
        {
            id: 'cal-fall26-recess',
            trimester: 'Fall 2026',
            startDate: '2026-12-21',
            endDate: '2027-01-03',
            title: 'Christmas, New Year & Inter-Trimester Recess (Break)',
            category: 'Recess / Break',
            description: 'University-wide festive break and inter-trimester recess between Fall 2026 and Spring 2027. Essential campus security remains active.',
            audience: 'Entire University'
        },
        {
            id: 'cal-fall26-trans',
            trimester: 'Fall 2026',
            startDate: '2026-12-23',
            endDate: '2026-12-23',
            title: 'Registrar GPA Compilation & Official Transcript Release',
            category: 'Grading',
            description: 'Fall 2026 cumulative GPA calculated on the 4.0 scale; official and unofficial transcripts published on the SVU Campus Portal.',
            audience: 'All Students & Registrar'
        },

        /* ---- TRIMESTER 2: SPRING 2027 (JANUARY – APRIL 2027) ---- */
        {
            id: 'cal-spr27-ori',
            trimester: 'Spring 2027',
            startDate: '2027-01-04',
            endDate: '2027-01-08',
            title: 'Spring 2027 New Students’ 5-Day Orientation Week',
            category: 'Orientation',
            description: 'Mandatory Monday–Friday pre-reporting induction week for all newly admitted Spring 2027 intake scholars.',
            audience: 'New Incoming Students'
        },
        {
            id: 'cal-spr27-reg',
            trimester: 'Spring 2027',
            startDate: '2027-01-05',
            endDate: '2027-01-08',
            title: 'Spring 50% Financial Clearance & Course Registration',
            category: 'Registration',
            description: 'Portal registration opens for Spring 2027 courses upon 50% verified semester fee clearance with Student Finance.',
            audience: 'Continuing Students'
        },
        {
            id: 'cal-spr27-start',
            trimester: 'Spring 2027',
            startDate: '2027-01-11',
            endDate: '2027-01-11',
            title: 'Official Reporting Day & Spring 2027 Instruction Begins',
            category: 'Academic',
            description: 'Full commencement of Spring 2027 lectures, studio classes, clinical rotations, and engineering labs.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-spr27-adddrop',
            trimester: 'Spring 2027',
            startDate: '2027-01-11',
            endDate: '2027-01-15',
            title: 'Add / Drop & Late Course Registration Closes',
            category: 'Registration',
            description: 'Final week to add, drop, or adjust Spring 2027 course registrations without penalty.',
            audience: 'All Students'
        },
        {
            id: 'cal-spr27-fin50',
            trimester: 'Spring 2027',
            startDate: '2027-01-22',
            endDate: '2027-01-22',
            title: 'Official Spring Registration & 50% Fee Clearance Deadline',
            category: 'Finance',
            description: 'Final deadline to confirm Spring 2027 enrollment and complete at least 50% fee payment verification.',
            audience: 'All Students'
        },
        {
            id: 'cal-spr27-supp',
            trimester: 'Spring 2027',
            startDate: '2027-02-01',
            endDate: '2027-02-05',
            title: 'Fall 2026 Special & Supplementary Examinations',
            category: 'Examinations',
            description: 'Scheduled special (deferred) and supplementary examinations for eligible Fall 2026 candidates cleared by the Registrar.',
            audience: 'Eligible Candidates'
        },
        {
            id: 'cal-spr27-mid',
            trimester: 'Spring 2027',
            startDate: '2027-02-22',
            endDate: '2027-02-26',
            title: 'Spring 2027 Mid-Semester Examinations',
            category: 'Examinations',
            description: 'Mid-trimester assessments across all academic schools and departments.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-spr27-wd',
            trimester: 'Spring 2027',
            startDate: '2027-03-05',
            endDate: '2027-03-05',
            title: 'Last Day to Withdraw from a Course with Grade “W”',
            category: 'Academic',
            description: 'Final date to submit an approved course withdrawal form without GPA impact.',
            audience: 'All Students'
        },
        {
            id: 'cal-spr27-career',
            trimester: 'Spring 2027',
            startDate: '2027-03-12',
            endDate: '2027-03-12',
            title: 'Annual Career Fair, Attachment & Internship Expo',
            category: 'Campus Event',
            description: 'Employers, graduate recruiters, and alumni mentors meet SVU students for attachments, internships, and graduate roles.',
            audience: 'All Students & Alumni'
        },
        {
            id: 'cal-spr27-fin100',
            trimester: 'Spring 2027',
            startDate: '2027-03-19',
            endDate: '2027-03-19',
            title: '100% Fee Clearance & Examination Card Deadline',
            category: 'Finance',
            description: 'Full semester fee settlement required to download Spring 2027 Final Examination Cards.',
            audience: 'All Students'
        },
        {
            id: 'cal-spr27-easter',
            trimester: 'Spring 2027',
            startDate: '2027-03-26',
            endDate: '2027-03-29',
            title: 'Good Friday & Easter Weekend Recess — Campus Closed',
            category: 'Public Holiday',
            description: 'National Easter public holiday weekend break (Good Friday through Easter Monday). Classes resume Tuesday, March 30.',
            audience: 'Entire University'
        },
        {
            id: 'cal-spr27-rev',
            trimester: 'Spring 2027',
            startDate: '2027-04-05',
            endDate: '2027-04-09',
            title: 'Spring 2027 Reading & Revision Week',
            category: 'Academic',
            description: 'Study preparation week, continuous assessment confirmation, and revision tutorials.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-spr27-finals',
            trimester: 'Spring 2027',
            startDate: '2027-04-12',
            endDate: '2027-04-23',
            title: 'Spring 2027 End-of-Semester Final Examinations',
            category: 'Examinations',
            description: 'Official two-week final examination diet for Spring 2027 programmes.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-spr27-end',
            trimester: 'Spring 2027',
            startDate: '2027-04-23',
            endDate: '2027-04-23',
            title: 'Spring 2027 Semester Ends',
            category: 'Academic',
            description: 'Official close of the Spring 2027 trimester.',
            audience: 'All Students'
        },
        {
            id: 'cal-spr27-recess',
            trimester: 'Spring 2027',
            startDate: '2027-04-24',
            endDate: '2027-05-02',
            title: 'Spring–Summer Inter-Trimester Recess (Break)',
            category: 'Recess / Break',
            description: 'One-week academic break between Spring 2027 and Summer 2027 trimesters (includes Labour Day observance).',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-spr27-grades',
            trimester: 'Spring 2027',
            startDate: '2027-04-28',
            endDate: '2027-04-28',
            title: 'Lecturer Final Grade Submission Deadline (Spring 2027)',
            category: 'Grading',
            description: 'Lecturers submit final Spring 2027 grades to the Office of the Registrar for moderation and GPA computation.',
            audience: 'Faculty & Adjunct Staff'
        },
        {
            id: 'cal-spr27-trans',
            trimester: 'Spring 2027',
            startDate: '2027-04-30',
            endDate: '2027-04-30',
            title: 'Registrar GPA Compilation & Official Transcript Release',
            category: 'Grading',
            description: 'Official Spring 2027 grades and updated cumulative 4.0 GPA transcripts published online.',
            audience: 'All Students & Registrar'
        },

        /* ---- TRIMESTER 3: SUMMER 2027 (MAY – AUGUST 2027) ---- */
        {
            id: 'cal-sum27-labour',
            trimester: 'Summer 2027',
            startDate: '2027-05-01',
            endDate: '2027-05-01',
            title: 'Labour Day (National Public Holiday) — Campus Closed',
            category: 'Public Holiday',
            description: 'International Workers’ Day public holiday observed nationwide in Kenya.',
            audience: 'Entire University'
        },
        {
            id: 'cal-sum27-ori',
            trimester: 'Summer 2027',
            startDate: '2027-05-03',
            endDate: '2027-05-07',
            title: 'Summer 2027 New Students’ 5-Day Orientation Week',
            category: 'Orientation',
            description: 'Mandatory Monday–Friday pre-reporting induction week for newly admitted Summer 2027 cohort students.',
            audience: 'New Incoming Students'
        },
        {
            id: 'cal-sum27-reg',
            trimester: 'Summer 2027',
            startDate: '2027-05-04',
            endDate: '2027-05-07',
            title: 'Summer 50% Financial Clearance & Course Registration',
            category: 'Registration',
            description: 'Portal registration opens for Summer 2027 continuing students cleared by Student Finance (minimum 50% fees).',
            audience: 'Continuing Students'
        },
        {
            id: 'cal-sum27-start',
            trimester: 'Summer 2027',
            startDate: '2027-05-10',
            endDate: '2027-05-10',
            title: 'Official Reporting Day & Summer 2027 Instruction Begins',
            category: 'Academic',
            description: 'Summer 2027 trimester instruction commences across all five SVU schools.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-sum27-adddrop',
            trimester: 'Summer 2027',
            startDate: '2027-05-10',
            endDate: '2027-05-14',
            title: 'Add / Drop & Late Course Registration Closes',
            category: 'Registration',
            description: 'Final period to adjust registered Summer 2027 units without penalty.',
            audience: 'All Students'
        },
        {
            id: 'cal-sum27-fin50',
            trimester: 'Summer 2027',
            startDate: '2027-05-21',
            endDate: '2027-05-21',
            title: 'Official Summer Registration & 50% Fee Clearance Deadline',
            category: 'Finance',
            description: 'Strict deadline for Summer 2027 course enrollment and 50% verified semester fee settlement.',
            audience: 'All Students'
        },
        {
            id: 'cal-sum27-madaraka',
            trimester: 'Summer 2027',
            startDate: '2027-06-01',
            endDate: '2027-06-01',
            title: 'Madaraka Day (National Public Holiday) — Campus Closed',
            category: 'Public Holiday',
            description: 'Kenyan national self-governance day public holiday. All academic and administrative offices closed.',
            audience: 'Entire University'
        },
        {
            id: 'cal-sum27-supp',
            trimester: 'Summer 2027',
            startDate: '2027-06-07',
            endDate: '2027-06-11',
            title: 'Spring 2027 Special & Supplementary Examinations',
            category: 'Examinations',
            description: 'Official sitting for approved Spring 2027 special and supplementary examination candidates.',
            audience: 'Eligible Candidates'
        },
        {
            id: 'cal-sum27-mid',
            trimester: 'Summer 2027',
            startDate: '2027-06-21',
            endDate: '2027-06-25',
            title: 'Summer 2027 Mid-Semester Examinations',
            category: 'Examinations',
            description: 'Continuous assessment and mid-trimester examinations across all programmes.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-sum27-wd',
            trimester: 'Summer 2027',
            startDate: '2027-07-02',
            endDate: '2027-07-02',
            title: 'Withdrawal (“W”) & Graduation Clearance Application Deadline',
            category: 'Academic',
            description: 'Last day to withdraw with grade “W” and final deadline for Class of 2027 graduands to submit intent-to-graduate clearance.',
            audience: 'All Students & Graduands'
        },
        {
            id: 'cal-sum27-culture',
            trimester: 'Summer 2027',
            startDate: '2027-07-09',
            endDate: '2027-07-09',
            title: 'Annual Cultural Week & Inter-School Sports Festival',
            category: 'Campus Event',
            description: 'Celebration of cultural heritage, music, creative arts, athletics finals, and Inter-School Dean’s Cup tournaments.',
            audience: 'Entire University'
        },
        {
            id: 'cal-sum27-fin100',
            trimester: 'Summer 2027',
            startDate: '2027-07-16',
            endDate: '2027-07-16',
            title: '100% Fee Clearance & Examination Card Deadline',
            category: 'Finance',
            description: 'Full fee settlement deadline to unlock Summer 2027 End-of-Semester Exam Cards and graduation clearance.',
            audience: 'All Students'
        },
        {
            id: 'cal-sum27-rev',
            trimester: 'Summer 2027',
            startDate: '2027-07-26',
            endDate: '2027-07-30',
            title: 'Reading Week & Final-Year Capstone Project Defenses',
            category: 'Academic',
            description: 'Independent exam revision alongside oral capstone project defenses before external and school panels.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-sum27-finals',
            trimester: 'Summer 2027',
            startDate: '2027-08-02',
            endDate: '2027-08-13',
            title: 'Summer 2027 End-of-Semester Final Examinations',
            category: 'Examinations',
            description: 'Official two-week final examination period closing the 2026/2027 academic year.',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-sum27-end',
            trimester: 'Summer 2027',
            startDate: '2027-08-13',
            endDate: '2027-08-13',
            title: 'Summer 2027 Semester Ends & Academic Year Closes',
            category: 'Academic',
            description: 'Conclusion of the 2026/2027 full academic year (Fall, Spring & Summer trimesters).',
            audience: 'Entire University'
        },
        {
            id: 'cal-sum27-recess',
            trimester: 'Summer 2027',
            startDate: '2027-08-14',
            endDate: '2027-08-29',
            title: 'Long Inter-Year Academic Recess & Campus Break',
            category: 'Recess / Break',
            description: 'Two-week inter-year break prior to Fall 2027 Orientation Week (commencing Monday, August 30, 2027).',
            audience: 'All Students & Faculty'
        },
        {
            id: 'cal-sum27-grades',
            trimester: 'Summer 2027',
            startDate: '2027-08-17',
            endDate: '2027-08-17',
            title: 'Lecturer Final Grade Submission Deadline (Summer 2027)',
            category: 'Grading',
            description: 'Expedited grade submission to finalize University Senate graduation approval list.',
            audience: 'Faculty & Adjunct Staff'
        },
        {
            id: 'cal-sum27-senate',
            trimester: 'Summer 2027',
            startDate: '2027-08-19',
            endDate: '2027-08-19',
            title: 'University Senate Approval & Official Transcripts Published',
            category: 'Grading',
            description: 'Final confirmation of academic progression, honors standing, official 4.0 GPA transcripts, and approved Class of 2027 graduation list.',
            audience: 'All Students & Senate'
        },
        {
            id: 'cal-sum27-grad',
            trimester: 'Summer 2027',
            startDate: '2027-08-21',
            endDate: '2027-08-21',
            title: 'Annual Commencement & Graduation Ceremony (Class of 2027)',
            category: 'Graduation',
            description: 'Conferment of degrees and diplomas at the Savannah Valley University Ceremonial Amphitheater.',
            audience: 'Graduands, Families & Public'
        }
    ]
};

const SEED_ORIENTATION_PROGRAM = {
    id: 'default-orientation',
    academicYear: ACADEMIC_YEAR,
    title: 'New Students’ 5-Day Orientation Program',
    subtitle: 'Mandatory Pre-Reporting Induction Week · Monday to Friday (Week Before Classes Begin)',
    issuedBy: 'Office of the Registrar & Dean of Students',
    dressCode: 'Smart Casual (Complimentary SVU Welcome Polo issued during Day 1 Check-In)',
    welcomeMessage: 'Congratulations on your admission to Savannah Valley University! This five-day induction programme is scheduled during the week immediately preceding official reporting. Attendance at all sessions is mandatory so you can complete verification, activate your EduSphere digital services, clear with Student Finance, meet your School Dean and Academic Advisor, register for your 5 semester courses (15 units), and connect with the SVU community.',
    reportingChecklist: [
        'Printed Official Offer of Provisional Admission Letter (with Reg. No.)',
        'Printed Official School Fee Structure (issued by the Office of the Finance Director)',
        'Original National ID / Passport (or Birth Certificate for minors) + 2 copies',
        'Original Academic Certificates & Transcripts (KCSE / A-Level / IB / Diploma / Degree) + 2 copies',
        'Two (2) recent passport-size coloured photographs (white background)',
        'Proof of Fee Payment — M-Pesa confirmation SMS or stamped KCB Bank Deposit Slip (minimum 50% required for registration)',
        'Medical Cover / NHIF or SHIF card & completed University Medical Examination Form',
        'Laptop or tablet (recommended for Day 2 EduSphere Portal & Day 4 Course Registration)'
    ],
    contacts: [
        { office: 'Office of the Registrar & Admissions', phone: '+254 700 100 300', email: 'registrar@svu.ac.ke', location: 'Administration Block, Floor 1' },
        { office: 'Office of the Finance Director', phone: '+254 700 100 320', email: 'finance@svu.ac.ke', location: 'Administration Block, Ground Floor' },
        { office: 'Dean of Students & Student Affairs', phone: '+254 700 100 340', email: 'studentaffairs@svu.ac.ke', location: 'Student Centre, Wing B' },
        { office: 'ICT & EduSphere Digital Helpdesk', phone: '+254 700 100 360', email: 'icthelp@svu.ac.ke', location: 'Innovation Hub, Room 102' },
        { office: 'University Health & Wellness Clinic', phone: '+254 700 100 399', email: 'health@svu.ac.ke', location: 'Wellness Centre (24/7 Emergency)' }
    ],
    days: [
        {
            dayNumber: 1,
            dayLabel: 'Day 1',
            weekday: 'Monday',
            theme: 'Arrival, Check-In, Verification & Vice-Chancellor’s Welcome',
            accentColor: '#0f1b3d',
            summary: 'Complete physical arrival, submit original credentials for verification, collect your Welcome Kit and temporary pass, and hear from University leadership.',
            sessions: [
                { id: 'd1-s1', startTime: '08:00', endTime: '09:30', title: 'Campus Arrival, Registration Check-In & Welcome Kit Collection', venue: 'Main Quadrangle Pavilion', office: 'Admissions & Student Affairs', description: 'Check in with your Registration Number, receive your orientation badge, handbook, and SVU Welcome Polo shirt.' },
                { id: 'd1-s2', startTime: '09:30', endTime: '11:00', title: 'Original Academic Document Verification & Bio-Data Capture', venue: 'Registrar Verification Hall A', office: 'Office of the Registrar', description: 'Verification of original KCSE/Diploma/Degree certificates, National ID/Passport, and next-of-kin records.' },
                { id: 'd1-s3', startTime: '11:00', endTime: '11:30', title: 'Mid-Morning Refreshments & Peer Mentor Meet-Up', venue: 'Atrium Courtyard Terrace', office: 'SVU Peer Mentors', description: 'Complimentary tea/coffee and introduction to your assigned senior student mentor group.' },
                { id: 'd1-s4', startTime: '11:30', endTime: '13:00', title: 'Vice-Chancellor’s Convocation & Official University Welcome', venue: 'Savannah Ceremonial Auditorium', office: 'Office of the Vice-Chancellor', description: 'Keynote welcome address by the Vice-Chancellor, Deputy VCs, and University Registrar introducing SVU values and academic excellence.' },
                { id: 'd1-s5', startTime: '13:00', endTime: '14:00', title: 'Hosted Welcome Luncheon', venue: 'University Dining Hall', office: 'Catering & Hospitality', description: 'Complimentary lunch hosted by the University for all incoming students and accompanying guardians.' },
                { id: 'd1-s6', startTime: '14:00', endTime: '16:00', title: 'Guided Campus Tour & Student Life Facilities Showcase', venue: 'Departing Main Quadrangle', office: 'Campus Ambassadors', description: 'Walking tour of lecture blocks, laboratories, library, innovation hub, sports complex, dining hall, and health clinic.' }
            ]
        },
        {
            dayNumber: 2,
            dayLabel: 'Day 2',
            weekday: 'Tuesday',
            theme: 'Academic Orientation, Schools & EduSphere Library Induction',
            accentColor: '#1e3a8a',
            summary: 'Meet your School Dean and faculty, learn the 50-course / 150-unit degree roadmap, standard 4.0 GPA system, academic integrity policy, and research resources.',
            sessions: [
                { id: 'd2-s1', startTime: '08:30', endTime: '09:30', title: 'Academic Policies, Trimester System & 4.0 GPA Grading Workshop', venue: 'Savannah Ceremonial Auditorium', office: 'Academic Affairs & Registrar', description: 'Understand Fall/Spring/Summer trimesters, 5 courses (15 units) per semester, attendance requirements, and official transcript standards.' },
                { id: 'd2-s2', startTime: '09:30', endTime: '11:00', title: 'School Dean Briefings & Faculty Introductions (All 5 Schools)', venue: 'Assigned School Amphitheatres', office: 'School Deans (SST, SBE, SHSS, SNHS, SEAS)', description: 'Breakout sessions by school covering programme outcomes, 10-semester curricula, lab safety, and faculty expectations.' },
                { id: 'd2-s3', startTime: '11:00', endTime: '11:30', title: 'Health Break & Networking', venue: 'School Atrium Lounges', office: 'Student Affairs', description: 'Coffee break and informal Q&A with heads of departments and adjunct practitioners.' },
                { id: 'd2-s4', startTime: '11:30', endTime: '13:00', title: 'University Library, E-Resources & Citation Skills Tour', venue: 'Main Library — Digital Commons', office: 'Chief University Librarian', description: 'Hands-on training on academic databases, e-books, study room bookings, plagiarism prevention, and APA/IEEE referencing.' },
                { id: 'd2-s5', startTime: '14:00', endTime: '15:30', title: 'Academic Integrity, Examinations Code & Senate Regulations', venue: 'Savannah Ceremonial Auditorium', office: 'Registrar & Quality Assurance', description: 'Official briefing on examination rules, special/supplementary exams, coursework ethics, and disciplinary policies.' },
                { id: 'd2-s6', startTime: '15:30', endTime: '16:30', title: 'Student Success, Writing Centre & Peer Tutoring Clinic', venue: 'Academic Support Centre 204', office: 'Centre for Teaching & Learning', description: 'Learn how to access free tutoring, academic writing coaches, and time-management mentorship from Week 1.' }
            ]
        },
        {
            dayNumber: 3,
            dayLabel: 'Day 3',
            weekday: 'Wednesday',
            theme: 'Student Finance Clearance, ICT Readiness & Campus Wellness',
            accentColor: '#b45309',
            summary: 'Activate your @svu.ac.ke email and EduSphere portal, verify fee payments for 50% financial clearance, and complete campus health & safety onboarding.',
            sessions: [
                { id: 'd3-s1', startTime: '08:30', endTime: '10:00', title: 'ICT Activation: @svu.ac.ke Email, Wi-Fi & EduSphere Portal Lab', venue: 'Innovation Hub Computer Labs 1–3', office: 'ICT & Digital Services', description: 'Activate your university email, update passwords, connect devices to Eduroam/SVU Wi-Fi, and tour the Student Portal modules.' },
                { id: 'd3-s2', startTime: '10:00', endTime: '11:30', title: 'Fee Structures, 50% Clearance Gate & M-Pesa / Bank Payment Clinic', venue: 'Finance Hall & Student Finance Desks', office: 'Office of the Finance Director', description: 'Review tuition by school/unit, verify M-Pesa Paybill 400222 or KCB receipts, discuss HELB/scholarships, and obtain registration clearance.' },
                { id: 'd3-s3', startTime: '11:30', endTime: '12:00', title: 'Mid-Morning Break', venue: 'Student Centre Plaza', office: 'Student Affairs', description: 'Short break and live helpdesk pop-up booth for digital ID photo inquiries.' },
                { id: 'd3-s4', startTime: '12:00', endTime: '13:15', title: 'Health, Mental Wellness, Medical Insurance & Counseling Briefing', venue: 'Wellness Centre Seminar Room', office: 'University Health Services', description: 'Meet campus doctors, counselors, and insurance desk officers; finalize student health cover verification.' },
                { id: 'd3-s5', startTime: '14:15', endTime: '15:30', title: 'Campus Safety, Emergency Response & Security Orientation', venue: 'Savannah Ceremonial Auditorium', office: 'Directorate of Campus Security', description: '24/7 emergency protocols, campus shuttle routes, fire safety drills, and digital lost-and-found reporting.' },
                { id: 'd3-s6', startTime: '15:30', endTime: '16:30', title: 'Diversity, Equity, Inclusion & Anti-Harassment Charter', venue: 'Savannah Ceremonial Auditorium', office: 'Dean of Students & Legal', description: 'Fostering a respectful, safe, and inclusive Savannah Valley University campus community for every scholar.' }
            ]
        },
        {
            dayNumber: 4,
            dayLabel: 'Day 4',
            weekday: 'Thursday',
            theme: 'Academic Advising, Course Registration & Student Life Expo',
            accentColor: '#1e3a8a',
            summary: 'Meet your faculty advisor, register for your 5 Semester-1 courses (15 units) with clash-free rooms, download your Course & Fee Datasheet, and explore campus clubs.',
            sessions: [
                { id: 'd4-s1', startTime: '08:30', endTime: '10:30', title: 'One-on-One Faculty Academic Advising & Study Plan Review', venue: 'Assigned Department Offices', office: 'Faculty Advisors & HoDs', description: 'Review your Semester 1 courses, prerequisites, laboratory sessions, and long-term major specialization options.' },
                { id: 'd4-s2', startTime: '10:30', endTime: '12:30', title: 'Live Portal Course Registration (5 Courses / 15 Units) & Datasheet', venue: 'Computing Labs & Library Commons', office: 'Registrar & ICT Support', description: 'Register into clash-free classes (max 45 students/room) for financially cleared students and download your PDF Course & Fee Datasheet.' },
                { id: 'd4-s3', startTime: '12:30', endTime: '13:30', title: 'Lunch Break', venue: 'University Dining Hall', office: 'Catering & Hospitality', description: 'Lunch recess before the afternoon Student Life & Leadership showcase.' },
                { id: 'd4-s4', startTime: '13:30', endTime: '15:00', title: 'Career Services, Entrepreneurship Hub & International Exchange', venue: 'Innovation Hall Auditorium', office: 'Career & Industry Linkages', description: 'Overview of internships, global exchange partnerships, startup incubation, and professional certification tracks.' },
                { id: 'd4-s5', startTime: '15:00', endTime: '17:00', title: 'Freshers’ Clubs, Societies, Athletics & Volunteer Fair', venue: 'University Quadrangle & Sports Deck', office: 'Student Council & Clubs Office', description: 'Explore and sign up for 35+ student clubs, coding collectives, debate teams, music ensembles, and varsity sports.' }
            ]
        },
        {
            dayNumber: 5,
            dayLabel: 'Day 5',
            weekday: 'Friday',
            theme: 'ID Cards, Final Clearance, Cultural Showcase & Readiness',
            accentColor: '#0f1b3d',
            summary: 'Collect your official SVU Student ID Card, close any pending clearance items, join your cohort photo and cultural celebration, and prepare for Monday classes.',
            sessions: [
                { id: 'd5-s1', startTime: '08:30', endTime: '10:30', title: 'Official Digital & Physical Student ID Card Issuance', venue: 'ICT Hub & Student Centre Counters', office: 'ICT & Registrar Services', description: 'Final biometric check, printing of smart Student ID cards, and confirmation of active QR ID inside the Campus Portal.' },
                { id: 'd5-s2', startTime: '10:30', endTime: '11:30', title: 'Final Registration, Hostel & Fee Clearance Sweep Clinic', venue: 'Administration Block — Help Pavilion', office: 'Registrar, Finance & Housing', description: 'One-stop resolution desk for late arrivals, payment-plan requests, room swaps, or timetable adjustments.' },
                { id: 'd5-s3', startTime: '11:30', endTime: '12:45', title: 'Cohort Welcome Address, Student Oath & Official Group Photo', venue: 'Main Quadrangle Steps', office: 'Vice-Chancellor & Student Council', description: 'Pledge to the SVU Honor Code followed by the official Class Cohort group photograph.' },
                { id: 'd5-s4', startTime: '12:45', endTime: '14:00', title: 'Orientation Wrap-Up Luncheon & Mentor Reflection Circles', venue: 'Atrium Lawn & Dining Pavilion', office: 'Dean of Students & Peer Mentors', description: 'Informal lunch, Q&A for Monday’s first lectures, and sharing of orientation completion certificates.' },
                { id: 'd5-s5', startTime: '14:00', endTime: '16:30', title: 'Freshers’ Akwaaba Cultural Showcase, Music & Team Games', venue: 'Ceremonial Amphitheater', office: 'Student Council & Performing Arts', description: 'Live music, cultural dance showcases, inter-school trivia challenge, and closing welcome celebrations.' },
                { id: 'd5-s6', startTime: '16:30', endTime: '17:00', title: 'First-Day Lecture Readiness Check & Orientation Closing', venue: 'Ceremonial Amphitheater', office: 'Office of the Registrar', description: 'Final reminders for Monday morning classes, lecture hall maps, timetable verification, and weekend campus hours.' }
            ]
        }
    ]
};

module.exports = {
    ACADEMIC_YEAR,
    CALENDAR_CATEGORIES,
    SEED_ACADEMIC_CALENDAR,
    SEED_ORIENTATION_PROGRAM
};
