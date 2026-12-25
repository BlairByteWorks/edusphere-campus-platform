/* ===========================
   SEGREGATED OFFICE DASHBOARDS (#admin)
   - Office of the Registrar (registrar): Admissions, Offer Letters, Courses, Transcripts
   - Office of the Finance Director (finance): KES Payment Verification, Financial Clearance
   - ICT & Digital Services (ict):        Account Provisioning, Users & Passwords, SMTP
   - Super Admin (admin):                 Full Oversight Across All Offices
   Savannah Valley University — Powered by EduSphere
   =========================== */

import adminService from '../services/admin-service.js';
import catalogService from '../services/catalog-service.js';
import helpdeskService from '../services/helpdesk-service.js';
import requestsService from '../services/requests-service.js';
import authService from '../services/auth-service.js';
import { STAFF_EMAIL_DOMAIN, ROLE_NAMES } from '../config/roles.js';
import { escapeHtml, showToast, themeManager, getTimeOfDayGreeting } from '../utils/ui-utils.js';
import { printAdmissionLetter, printFeeStructure, printAllSchoolsFeeStructure, printMajorCurriculum, printFullProspectus, printFullCoursesSheet, printFacultyDirectory, printOfficialTranscript, printOrientationProgram, printAcademicCalendar, getUpcomingSemesters } from '../utils/document-printer.js';
import { icon } from '../utils/icons.js';

const GRADE_SCALE = [
    { min: 90, letter: 'A', points: 4.0 },
    { min: 85, letter: 'A-', points: 3.7 },
    { min: 80, letter: 'B+', points: 3.3 },
    { min: 75, letter: 'B', points: 3.0 },
    { min: 70, letter: 'B-', points: 2.7 },
    { min: 65, letter: 'C+', points: 2.3 },
    { min: 60, letter: 'C', points: 2.0 },
    { min: 55, letter: 'C-', points: 1.7 },
    { min: 50, letter: 'D+', points: 1.3 },
    { min: 45, letter: 'D', points: 1.0 },
    { min: 0, letter: 'F', points: 0.0 }
];

function previewGrade(score) {
    const num = Math.max(0, Math.min(100, Number(score) || 0));
    return GRADE_SCALE.find((g) => num >= g.min) || GRADE_SCALE[GRADE_SCALE.length - 1];
}

function calcQualityPts(gradePoints, credits = 3) {
    return Number(((Number(gradePoints) || 0) * (Number(credits) || 0)).toFixed(2));
}

function formatKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

function formatStatusLabel(status) {
    return String(status || 'open').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getInitials(name) {
    return String(name || 'AD')
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

const OFFICE_BRAND = {
    registrar: {
        sub: 'Office of the University Registrar',
        welcome: 'Manage student admissions, issue stamped A4 offer letters, oversee the curriculum, and maintain official 4.0 GPA academic records.'
    },
    finance: {
        sub: 'Office of the Finance Director',
        welcome: 'Verify incoming KES tuition payments, monitor student fee balances, and issue official financial clearance.'
    },
    ict: {
        sub: 'ICT & Digital Services',
        welcome: 'Provision @svu.ac.ke accounts and passwords for Registrar-admitted applicants, manage system email (SMTP), and support campus access.'
    },
    staff: {
        sub: 'Staff Operations',
        welcome: 'Review campus support requests and assist with payment verification.'
    },
    admin: {
        sub: 'Administration Console',
        welcome: 'Full institutional oversight across the Registrar, Student Finance, and ICT & Digital Services offices.'
    }
};

const PROGRAM_CATALOG = [
    { school: 'School of Computing & Technology', program: 'BSc. Applied Computer Technology' },
    { school: 'School of Computing & Technology', program: 'BSc. Software Engineering' },
    { school: 'School of Computing & Technology', program: 'BSc. Computer Science' },
    { school: 'School of Computing & Technology', program: 'BSc. Data Science & Analytics' },
    { school: 'School of Computing & Technology', program: 'BSc. Cybersecurity & Networks' },
    { school: 'School of Computing & Technology', program: 'BSc. Information Systems & Technology' },
    { school: 'School of Business & Economics', program: 'Bachelor of Commerce (BCom)' },
    { school: 'School of Business & Economics', program: 'BSc. International Business Administration' },
    { school: 'School of Business & Economics', program: 'BSc. Finance & Accounting' },
    { school: 'School of Business & Economics', program: 'BSc. Entrepreneurship & Innovation' },
    { school: 'School of Engineering & Sciences', program: 'BSc. Electrical & Electronic Engineering' },
    { school: 'School of Engineering & Sciences', program: 'BSc. Applied Statistics & Mathematics' },
    { school: 'School of Engineering & Sciences', program: 'BSc. Environmental Science' },
    { school: 'School of Humanities & Social Sciences', program: 'BA. International Relations' },
    { school: 'School of Humanities & Social Sciences', program: 'BA. Journalism & Digital Media' },
    { school: 'School of Humanities & Social Sciences', program: 'BA. Psychology' },
    { school: 'Postgraduate Studies', program: 'MSc. Information Systems' },
    { school: 'Postgraduate Studies', program: 'Master of Business Administration (MBA)' }
];

const DEFAULT_STATUTORY_FEES = [
    { id: 'reg', label: 'Semester Registration & Examination Fee', amount: 6000 },
    { id: 'lib', label: 'University Library & Digital E-Resources Fee', amount: 4500 },
    { id: 'lab', label: 'ICT Infrastructure, Wi-Fi & Laboratory Levy', amount: 8500 },
    { id: 'activity', label: 'Student Union & Co-Curricular Activity Fee', amount: 3000 },
    { id: 'med', label: 'Student Medical & Emergency Health Cover', amount: 4000 },
    { id: 'welfare', label: 'Caution & Student Welfare Maintenance Levy', amount: 2500 }
];

const SECTION_META = {
    overview: { kicker: 'Office Dashboard · Academic Portal', title: 'Overview' },
    admissions: { kicker: 'Office of the Registrar', title: 'Admissions & Offer Letters' },
    majors: { kicker: 'Office of the Registrar', title: 'Schools & 50-Course Majors' },
    facultyRoster: { kicker: 'Office of the Registrar · Academic Staff', title: 'Faculty & Adjunct Lecturers' },
    resources: { kicker: 'Office of the Registrar · Scheduling', title: 'Classrooms & Timetable' },
    courses: { kicker: 'Office of the Registrar', title: 'Courses Catalog' },
    calendarOrientation: { kicker: 'Office of the Registrar · Academic Year 2026/2027', title: 'Academic Calendar & Orientation' },
    grades: { kicker: 'Office of the Registrar · 4.0 GPA', title: 'Grades & GPA Compilation' },
    payments: { kicker: 'Student Finance · KES', title: 'Fee Verification' },
    clearance: { kicker: 'Office of the Finance Director', title: 'Student Clearance' },
    feeStructures: { kicker: 'Student Finance · KES', title: 'School Fee Structures' },
    provisioning: { kicker: 'ICT & Digital Services', title: 'Account Provisioning' },
    users: { kicker: 'ICT & Digital Services', title: 'Users & Access' },
    tickets: { kicker: 'Campus Operations', title: 'Support Queue' }
};

class AdminView {
    constructor() {
        this.role = authService.getRole();
        this.activeTab = 'overview';
        this.status = null;
        this.courses = [];
        this.students = [];
        this.payments = [];
        this.tickets = [];
        this.users = [];
        this.registrations = [];
        this.smtpConfigured = false;
        this.admFilter = 'all';
        this.admSearch = '';
        this.provFilter = 'all';
        this.provSearch = '';
        this.revealedRegIds = new Set();
        this.usersError = '';
        this.userSearch = '';
        this.userRoleFilter = 'all';
        this.courseSearch = '';
        this.paymentFilter = 'all';
        this.clearanceFilter = 'all';
        this.feeStructures = [];
        this.feeStructSearch = '';
        this.schools = [];
        this.majors = [];
        this.majorSchoolFilter = 'all';
        this.majorSearch = '';
        this.lectureRooms = [];
        this.lecturers = [];
        this.resourcesSubTab = 'rooms'; // 'rooms' | 'lecturers' | 'timetable'
        this.roomSchoolFilter = 'all';
        this.lecSchoolFilter = 'all';
        this.lecTypeFilter = 'all';
        this.lecSearch = '';
        this.gradeSubmissions = [];
        this.gradesSubTab = 'submissions'; // 'submissions' | 'transcripts'
        this.subLogFilter = 'all';
        this.ttSchoolFilter = 'all';
        this.ttSemesterFilter = 'all';
        this.academicCalendar = null;
        this.calendarCategories = ['Orientation', 'Registration', 'Academic', 'Finance', 'Examinations', 'Grading', 'Campus Event', 'Public Holiday', 'Recess / Break', 'Graduation'];
        this.orientationProgram = null;
        this.calOriSubTab = 'calendar';
        this.calTrimesterFilter = 'all';
        this.calCategoryFilter = 'all';
        this.calSearch = '';
        this.oriDayFilter = 'all';
        this.serviceRequests = [];
        this.ticketFilter = 'all';
        this.selectedStudentUid = '';
        this.editingCourseId = null;
        this.isDestroyed = false;
    }

    can(...roles) {
        return roles.includes(this.role);
    }

    allowedTabs() {
        const map = {
            overview: ['admin', 'registrar', 'finance', 'ict', 'staff'],
            admissions: ['admin', 'registrar'],
            majors: ['admin', 'registrar'],
            facultyRoster: ['admin', 'registrar'],
            resources: ['admin', 'registrar'],
            courses: ['admin', 'registrar'],
            calendarOrientation: ['admin', 'registrar'],
            grades: ['admin', 'registrar'],
            payments: ['admin', 'finance', 'staff'],
            clearance: ['admin', 'finance'],
            feeStructures: ['admin', 'finance'],
            provisioning: ['admin', 'ict'],
            users: ['admin', 'ict'],
            tickets: ['admin', 'registrar', 'finance', 'ict', 'staff']
        };
        return Object.keys(map).filter((t) => map[t].includes(this.role));
    }

    navItem(tab, iconName, label, badgeId = '') {
        if (!this.allowedTabs().includes(tab)) return '';
        const badge = badgeId ? `<span class="ws-nav-badge" id="${badgeId}" style="display:none;">0</span>` : '';
        return `<button type="button" class="ws-nav-item ${this.activeTab === tab ? 'active' : ''}" data-tab="${tab}">${icon(iconName, 18)} <span>${label}</span>${badge}</button>`;
    }

    renderSidebarNav() {
        const regGroup = this.can('admin', 'registrar') ? `
            <span class="ws-nav-section-label">Registrar Office</span>
            ${this.navItem('admissions', 'clipboardList', 'Admissions', 'adminPendingAdmBadge')}
            ${this.navItem('majors', 'layers', 'Schools &amp; Majors')}
            ${this.navItem('facultyRoster', 'users', 'Faculty &amp; Adjunct')}
            ${this.navItem('resources', 'building', 'Classrooms &amp; Timetable')}
            ${this.navItem('courses', 'bookOpen', 'Courses Catalog')}
            ${this.navItem('calendarOrientation', 'calendar', 'Calendar &amp; Orientation')}
            ${this.navItem('grades', 'graduationCap', 'Grades &amp; Transcripts', 'adminPendingGradesBadge')}
        ` : '';

        const finGroup = this.can('admin', 'finance', 'staff') ? `
            <span class="ws-nav-section-label">Finance Office</span>
            ${this.navItem('payments', 'wallet', 'Fee Verification (KES)', 'adminPendingPayBadge')}
            ${this.navItem('clearance', 'check', 'Student Clearance', 'adminPendingFeeReqBadge')}
            ${this.navItem('feeStructures', 'fileText', 'Fee Structures')}
        ` : '';

        const ictGroup = this.can('admin', 'ict') ? `
            <span class="ws-nav-section-label">ICT Services</span>
            ${this.navItem('provisioning', 'idCard', 'Account Provisioning', 'adminAwaitingIctBadge')}
            ${this.navItem('users', 'shield', 'Users &amp; Access')}
        ` : '';

        return `
            <span class="ws-nav-section-label">Workspace</span>
            ${this.navItem('overview', 'layoutDashboard', 'Overview')}
            ${regGroup}
            ${finGroup}
            ${ictGroup}
            <span class="ws-nav-section-label">Support</span>
            ${this.navItem('tickets', 'messageCircle', 'Support Queue', 'adminOpenTktBadge')}
        `;
    }

    render() {
        const user = authService.getCurrentUser();
        const name = user?.displayName || 'Administrator';
        const email = user?.email || '';
        const roleLabel = ROLE_NAMES[this.role] || 'Administrator';
        const brand = OFFICE_BRAND[this.role] || OFFICE_BRAND.admin;
        const theme = themeManager.getTheme();

        return `
            <div class="ws-shell ws-shell-admin" id="adminShell">
                <div class="ws-backdrop" id="adminBackdrop"></div>

                <aside class="ws-sidebar" aria-label="Office Console navigation">
                    <div class="ws-sidebar-brand">
                        <img src="assets/images/svu-seal.svg" alt="Savannah Valley University Seal" class="ws-sidebar-seal">
                        <div class="ws-brand-text">
                            <div class="ws-brand-name">Savannah Valley University</div>
                            <div class="ws-brand-sub">${escapeHtml(brand.sub)}</div>
                        </div>
                    </div>

                    <div class="ws-role-chip">
                        <span class="ws-role-dot" aria-hidden="true"></span>
                        ${escapeHtml(roleLabel)}
                    </div>

                    <nav class="ws-nav" id="adminNav" aria-label="Office sections">
                        ${this.renderSidebarNav()}
                    </nav>

                    <div class="ws-sidebar-footer">
                        <div class="ws-user-card">
                            <div class="ws-user-avatar">${escapeHtml(getInitials(name))}</div>
                            <div class="ws-user-meta">
                                <div class="ws-user-name">${escapeHtml(name)}</div>
                                <div class="ws-user-email">${escapeHtml(email)}</div>
                            </div>
                        </div>

                        <div class="ws-footer-actions">
                            <button type="button" class="ws-footer-btn" id="adminThemeBtn" title="Switch theme">
                                ${theme === 'dark' ? icon('sun', 15) : icon('moon', 15)} <span>${theme === 'dark' ? 'Light' : 'Dark'}</span>
                            </button>
                            <button type="button" class="ws-footer-btn ws-footer-btn-logout" id="adminLogoutBtn">
                                ${icon('logOut', 15)} <span>Sign Out</span>
                            </button>
                        </div>

                        <div class="ws-sidebar-credit">Powered by <strong>EduSphere</strong></div>
                    </div>
                </aside>

                <div class="ws-main">
                    <header class="ws-topbar">
                        <div class="ws-topbar-left">
                            <button type="button" class="ws-mobile-toggle" id="adminMenuBtn" aria-label="Toggle menu">
                                ${icon('menu', 20)}
                            </button>
                            <div>
                                <span class="ws-topbar-kicker" id="adminTopKicker">${SECTION_META.overview.kicker}</span>
                                <h1 class="ws-topbar-title" id="adminTopTitle">${SECTION_META.overview.title}</h1>
                            </div>
                        </div>
                        <div class="ws-topbar-right" id="adminTopbarActions"></div>
                    </header>

                    <main class="ws-content">
                        <div id="adminTabBody">
                            <div class="portal-card">
                                <p class="portal-subtitle">Loading ${escapeHtml(brand.sub)}...</p>
                            </div>
                        </div>
                    </main>
                </div>

                <div id="courseModalRoot"></div>
                <div id="userModalRoot"></div>
            </div>
        `;
    }

    async init() {
        this.isDestroyed = false;
        await this.refreshAll();
    }

    async refreshAll() {
        try {
            const emptyRes = { success: false };
            const [statusRes, coursesRes, studentsRes, paymentsRes, ticketsRes, usersRes, regsRes, feeStructRes, majorsRes, roomsRes, lecturersRes, gradeSubsRes, calRes, oriRes, srqRes] = await Promise.all([
                adminService.getStatus().catch(() => emptyRes),
                this.can('admin', 'registrar') ? adminService.getCourses().catch(() => emptyRes) : Promise.resolve(emptyRes),
                this.can('admin', 'registrar', 'finance') ? adminService.getStudents().catch(() => emptyRes) : Promise.resolve(emptyRes),
                this.can('admin', 'finance', 'staff') ? adminService.getPayments('all').catch(() => emptyRes) : Promise.resolve(emptyRes),
                helpdeskService.getTickets('all').catch(() => emptyRes),
                this.can('admin', 'ict')
                    ? adminService.getUsers().then((r) => r).catch((e) => ({ success: false, error: e.message }))
                    : Promise.resolve(emptyRes),
                this.can('admin', 'registrar', 'ict')
                    ? adminService.getRegistrations('all').catch(() => emptyRes)
                    : Promise.resolve(emptyRes),
                this.can('admin', 'finance', 'registrar')
                    ? adminService.getFeeStructures().catch(() => emptyRes)
                    : Promise.resolve(emptyRes),
                this.can('admin', 'registrar', 'finance')
                    ? adminService.getMajors('all').catch(() => emptyRes)
                    : Promise.resolve(emptyRes),
                this.can('admin', 'registrar')
                    ? adminService.getLectureRooms('all').catch(() => emptyRes)
                    : Promise.resolve(emptyRes),
                this.can('admin', 'registrar')
                    ? adminService.getLecturers().catch(() => emptyRes)
                    : Promise.resolve(emptyRes),
                this.can('admin', 'registrar')
                    ? adminService.getGradeSubmissions({ status: 'all' }).catch(() => emptyRes)
                    : Promise.resolve(emptyRes),
                this.can('admin', 'registrar')
                    ? adminService.getAcademicCalendar().catch(() => emptyRes)
                    : Promise.resolve(emptyRes),
                this.can('admin', 'registrar')
                    ? adminService.getOrientationProgram().catch(() => emptyRes)
                    : Promise.resolve(emptyRes),
                this.can('admin', 'finance', 'registrar', 'ict')
                    ? requestsService.getDepartmentRequests(this.role === 'admin' ? 'all' : this.role, 'all').catch(() => emptyRes)
                    : Promise.resolve(emptyRes)
            ]);

            if (this.isDestroyed) return;

            this.status = statusRes;
            this.courses = coursesRes.courses || [];
            this.students = studentsRes.students || [];
            this.payments = paymentsRes.payments || [];
            this.tickets = ticketsRes.tickets || [];
            this.users = usersRes.users || [];
            this.registrations = regsRes.registrations || [];
            this.feeStructures = feeStructRes.feeStructures || [];
            this.schools = majorsRes.schools || [];
            this.majors = majorsRes.majors || [];
            this.lectureRooms = roomsRes.rooms || [];
            this.lecturers = lecturersRes.lecturers || [];
            this.gradeSubmissions = gradeSubsRes.submissions || [];
            this.serviceRequests = srqRes?.requests || [];
            if (calRes?.success) {
                this.academicCalendar = calRes.calendar || null;
                if (Array.isArray(calRes.categories)) this.calendarCategories = calRes.categories;
            }
            if (oriRes?.success) {
                this.orientationProgram = oriRes.orientation || null;
            }
            this.smtpConfigured = Boolean(regsRes.smtpConfigured || srqRes?.smtpConfigured || statusRes?.smtpConfigured);
            this.usersError = this.can('admin', 'ict') && usersRes.success === false ? (usersRes.error || '') : '';

            if (!this.selectedStudentUid && this.students.length > 0) {
                this.selectedStudentUid = this.students[0].uid;
            }

            this.updateBadgesAndTopbar();
            this.renderActiveTab();
        } catch (error) {
            if (this.isDestroyed) return;
            const body = document.getElementById('adminTabBody');
            if (body) {
                body.innerHTML = `
                    <div class="portal-card">
                        <h3>Could not load dashboard</h3>
                        <p class="portal-subtitle">${escapeHtml(error.message || 'Check that the Express backend is running.')}</p>
                    </div>
                `;
            }
        }
    }

    setBadge(id, count) {
        const el = document.getElementById(id);
        if (!el) return;
        el.textContent = String(count);
        el.style.display = count > 0 ? 'inline-block' : 'none';
    }

    updateBadgesAndTopbar() {
        const pendingAdm = this.registrations.filter((r) => r.status === 'pending').length;
        const pendingPwdReq = this.serviceRequests.filter((r) => r.type === 'password_reset' && r.status === 'pending').length;
        const awaitingIct = this.registrations.filter((r) => r.status === 'admitted').length + pendingPwdReq;
        const pendingPay = this.payments.filter((p) => p.status === 'pending').length;
        const pendingFeeReq = this.serviceRequests.filter((r) => r.type === 'fee_statement' && r.status === 'pending').length;
        const pendingTrReq = this.serviceRequests.filter((r) => r.type === 'official_transcript' && r.status === 'pending').length;
        const pendingGrades = this.gradeSubmissions.filter((g) => g.status === 'submitted').length + pendingTrReq;
        const openTkt = this.tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length;

        this.setBadge('adminPendingAdmBadge', pendingAdm);
        this.setBadge('adminAwaitingIctBadge', awaitingIct);
        this.setBadge('adminPendingPayBadge', pendingPay);
        this.setBadge('adminPendingFeeReqBadge', pendingFeeReq);
        this.setBadge('adminPendingGradesBadge', pendingGrades);
        this.setBadge('adminOpenTktBadge', openTkt);

        const isFirestore = this.status?.storage === 'firebase-firestore';
        const actions = document.getElementById('adminTopbarActions');
        if (actions) {
            actions.innerHTML = `
                <span class="ws-live-pill ${isFirestore ? '' : 'is-local'}">
                    <span class="ws-live-dot" aria-hidden="true"></span>
                    ${isFirestore ? `Firestore · ${escapeHtml(this.status?.projectId || 'edusphere-93086')}` : 'Local JSON Store'}
                </span>
                ${this.can('admin', 'ict') ? `<button type="button" class="btn btn-secondary btn-sm" id="topbarNewUserBtn">${icon('shield', 15)} New User</button>` : ''}
                ${this.can('admin', 'registrar') ? `<button type="button" class="btn btn-primary btn-sm" id="topbarAddCourseBtn">${icon('plus', 15)} Add Course</button>` : ''}
            `;
            document.getElementById('topbarNewUserBtn')?.addEventListener('click', () => this.openCreateUserModal());
            document.getElementById('topbarAddCourseBtn')?.addEventListener('click', () => this.openCourseModal(null));
        }
    }

    setTab(tab) {
        if (!this.allowedTabs().includes(tab)) return;
        this.activeTab = tab;
        document.getElementById('adminShell')?.classList.remove('is-sidebar-open');
        this.renderActiveTab();
    }

    renderActiveTab() {
        if (!this.allowedTabs().includes(this.activeTab)) {
            this.activeTab = this.allowedTabs()[0];
        }

        document.querySelectorAll('#adminNav .ws-nav-item').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
        });

        const meta = SECTION_META[this.activeTab] || SECTION_META.overview;
        const kicker = document.getElementById('adminTopKicker');
        const title = document.getElementById('adminTopTitle');
        if (kicker) kicker.textContent = meta.kicker;
        if (title) title.textContent = meta.title;

        const body = document.getElementById('adminTabBody');
        if (!body) return;

        switch (this.activeTab) {
            case 'overview': this.renderOverviewTab(body); break;
            case 'admissions': this.renderAdmissionsTab(body); break;
            case 'majors': this.renderMajorsTab(body); break;
            case 'facultyRoster': this.renderFacultyRosterTab(body); break;
            case 'resources': this.renderResourcesTab(body); break;
            case 'provisioning': this.renderProvisioningTab(body); break;
            case 'users': this.renderUsersTab(body); break;
            case 'courses': this.renderCoursesTab(body); break;
            case 'calendarOrientation': this.renderCalendarOrientationTab(body); break;
            case 'grades': this.renderGradesTab(body); break;
            case 'payments': this.renderPaymentsTab(body); break;
            case 'clearance': this.renderClearanceTab(body); break;
            case 'feeStructures': this.renderFeeStructuresTab(body); break;
            case 'tickets': this.renderTicketsTab(body); break;
            default: this.renderOverviewTab(body);
        }
    }

    /* ---- OVERVIEW (Tailored per Office) ---- */
    renderOverviewTab(container) {
        const user = authService.getCurrentUser();
        const brand = OFFICE_BRAND[this.role] || OFFICE_BRAND.admin;
        const pendingAdm = this.registrations.filter((r) => r.status === 'pending');
        const awaitingIct = this.registrations.filter((r) => r.status === 'admitted');
        const pendingPay = this.payments.filter((p) => p.status === 'pending');
        const openTickets = this.tickets.filter((t) => t.status === 'open' || t.status === 'in_progress');
        const verifiedKES = this.payments
            .filter((p) => p.status === 'verified')
            .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
        const clearedCount = this.students.filter((s) => s.clearance?.status === 'cleared').length;

        const kpiCards = [];
        if (this.can('admin', 'registrar')) {
            const pendingGrades = this.gradeSubmissions.filter((g) => g.status === 'submitted').length;
            kpiCards.push(`<div class="kpi-card"><span class="kpi-label">Pending Admissions</span><strong class="kpi-value">${pendingAdm.length}</strong><span class="kpi-meta">Awaiting Registrar decision</span></div>`);
            kpiCards.push(`<div class="kpi-card"><span class="kpi-label">Pending Grade Submissions</span><strong class="kpi-value">${pendingGrades}</strong><span class="kpi-meta">Awaiting GPA compilation</span></div>`);
            kpiCards.push(`<div class="kpi-card"><span class="kpi-label">Faculty &amp; Adjunct</span><strong class="kpi-value">${this.lecturers.length}</strong><span class="kpi-meta">Across ${this.schools.length} schools</span></div>`);
        }
        if (this.can('admin', 'ict')) {
            kpiCards.push(`<div class="kpi-card"><span class="kpi-label">Awaiting ICT Account</span><strong class="kpi-value">${awaitingIct.length}</strong><span class="kpi-meta">Admitted by Registrar</span></div>`);
            kpiCards.push(`<div class="kpi-card"><span class="kpi-label">Total Accounts</span><strong class="kpi-value">${this.users.length}</strong><span class="kpi-meta">${this.smtpConfigured ? 'SMTP Email Active' : 'SMTP Not Connected'}</span></div>`);
        }
        if (this.can('admin', 'finance', 'staff')) {
            kpiCards.push(`<div class="kpi-card"><span class="kpi-label">Pending Payments</span><strong class="kpi-value">${pendingPay.length}</strong><span class="kpi-meta">Verified: ${escapeHtml(formatKES(verifiedKES))}</span></div>`);
        }
        if (this.can('admin', 'finance')) {
            kpiCards.push(`<div class="kpi-card"><span class="kpi-label">Cleared Students</span><strong class="kpi-value">${clearedCount} / ${this.students.length}</strong><span class="kpi-meta">Financial clearance</span></div>`);
        }
        kpiCards.push(`<div class="kpi-card"><span class="kpi-label">Open Tickets</span><strong class="kpi-value">${openTickets.length}</strong><span class="kpi-meta">${this.tickets.length} total threads</span></div>`);

        const actionTiles = [];
        if (this.can('admin', 'registrar')) {
            const pendingGrades = this.gradeSubmissions.filter((g) => g.status === 'submitted').length;
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="admissions"><span class="ws-action-icon">${icon('clipboardList', 20)}</span><div><strong>Admissions (${pendingAdm.length})</strong><span>Admit &amp; send signed A4 letters</span></div></button>`);
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="facultyRoster"><span class="ws-action-icon">${icon('users', 20)}</span><div><strong>Faculty &amp; Adjunct (${this.lecturers.length})</strong><span>Full directory &amp; A4 print</span></div></button>`);
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="majors"><span class="ws-action-icon">${icon('layers', 20)}</span><div><strong>Schools &amp; Majors (${this.majors.length})</strong><span>5 schools · 50-course curricula</span></div></button>`);
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="calendarOrientation"><span class="ws-action-icon">${icon('calendar', 20)}</span><div><strong>Calendar &amp; Orientation</strong><span>Sept–Aug year &amp; 5-day induction</span></div></button>`);
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="grades"><span class="ws-action-icon">${icon('graduationCap', 20)}</span><div><strong>Grades &amp; GPA (${pendingGrades})</strong><span>Combine lecturer grades &amp; publish</span></div></button>`);
        }
        if (this.can('admin', 'ict')) {
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="provisioning"><span class="ws-action-icon">${icon('idCard', 20)}</span><div><strong>Issue Accounts (${awaitingIct.length})</strong><span>Generate @${escapeHtml(STAFF_EMAIL_DOMAIN)} &amp; passwords</span></div></button>`);
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="users"><span class="ws-action-icon">${icon('shield', 20)}</span><div><strong>Users &amp; Passwords</strong><span>Manage roles &amp; resets</span></div></button>`);
        }
        if (this.can('admin', 'finance', 'staff')) {
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="payments"><span class="ws-action-icon">${icon('wallet', 20)}</span><div><strong>Verify Payments (${pendingPay.length})</strong><span>Approve or reject KES receipts</span></div></button>`);
        }
        if (this.can('admin', 'finance')) {
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="clearance"><span class="ws-action-icon">${icon('check', 20)}</span><div><strong>Student Clearance</strong><span>Clear or place financial holds</span></div></button>`);
            actionTiles.push(`<button type="button" class="ws-action-tile" data-jump="feeStructures"><span class="ws-action-icon">${icon('fileText', 20)}</span><div><strong>Fee Structures (${this.feeStructures.length})</strong><span>Set programme tuition &amp; levies</span></div></button>`);
        }

        container.innerHTML = `
            <div class="ws-welcome-banner">
                <div class="ws-welcome-copy">
                    <h2>${getTimeOfDayGreeting()}, ${escapeHtml(user?.displayName || brand.sub)}</h2>
                    <p>${escapeHtml(brand.welcome)}</p>
                </div>
                <div class="ws-quick-actions">
                    ${this.can('admin', 'registrar') ? `<button type="button" class="btn ws-btn-gold" data-jump="admissions">${icon('clipboardList', 16)} Review Admissions</button>` : ''}
                    ${this.can('admin', 'ict') ? `<button type="button" class="btn ws-btn-gold" data-jump="provisioning">${icon('idCard', 16)} Issue Accounts</button>` : ''}
                    ${this.can('admin', 'finance') ? `<button type="button" class="btn ws-btn-gold" data-jump="clearance">${icon('check', 16)} Clear Students</button>` : ''}
                </div>
            </div>

            <div class="kpi-grid">${kpiCards.join('')}</div>
            <div class="ws-action-grid">${actionTiles.join('')}</div>
        `;

        container.querySelectorAll('[data-jump]').forEach((btn) => {
            btn.addEventListener('click', () => this.setTab(btn.dataset.jump));
        });
    }

    /* ---- REGISTRAR: ADMISSIONS & OFFER LETTERS ---- */
    renderAdmissionsTab(container) {
        const q = this.admSearch.toLowerCase();
        const pending = this.registrations.filter((r) => r.status === 'pending').length;
        const admitted = this.registrations.filter((r) => r.status === 'admitted').length;
        const provisioned = this.registrations.filter((r) => r.status === 'provisioned' || r.status === 'approved').length;

        const filtered = this.registrations.filter((r) => {
            const st = r.status === 'approved' ? 'provisioned' : r.status;
            const statusOk = this.admFilter === 'all' || st === this.admFilter;
            const textOk = `${r.referenceNo} ${r.studentId} ${r.fullName} ${r.personalEmail} ${r.program} ${r.department}`.toLowerCase().includes(q);
            return statusOk && textOk;
        });

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card"><span class="kpi-label">Pending Review</span><strong class="kpi-value">${pending}</strong><span class="kpi-meta">New applications</span></div>
                <div class="kpi-card"><span class="kpi-label">Admitted (Awaiting ICT)</span><strong class="kpi-value">${admitted}</strong><span class="kpi-meta">Offer letter issued</span></div>
                <div class="kpi-card"><span class="kpi-label">Fully Enrolled</span><strong class="kpi-value">${provisioned}</strong><span class="kpi-meta">ICT account active</span></div>
            </div>

            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-search-wrap">
                        ${icon('search', 16)}
                        <input type="text" id="admSearch" class="form-input" placeholder="Search applicant, ref, reg no..." value="${escapeHtml(this.admSearch)}">
                    </div>
                    <div class="admin-filter-pills">
                        ${['all', 'pending', 'admitted', 'provisioned', 'rejected'].map((st) => `
                            <button type="button" class="filter-pill ${this.admFilter === st ? 'active' : ''}" data-adm-filter="${st}">${formatStatusLabel(st)}</button>
                        `).join('')}
                    </div>
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Ref / Reg No.</th>
                                <th>Applicant &amp; Criteria</th>
                                <th>Role</th>
                                <th>Offer Status</th>
                                <th class="col-actions">Registrar Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtered.map((r) => {
                                const isPending = r.status === 'pending';
                                const isAdmitted = ['admitted', 'provisioned', 'approved'].includes(r.status);
                                const roleLabel = ROLE_NAMES[r.role] || formatStatusLabel(r.role);
                                const statusBadge = r.status === 'pending'
                                    ? '<span class="status-pill-pending">Pending Review</span>'
                                    : r.status === 'admitted'
                                        ? '<span class="status-pill-verified">Admitted · Awaiting ICT</span>'
                                        : (r.status === 'provisioned' || r.status === 'approved')
                                            ? '<span class="status-pill-verified">Admitted · Enrolled</span>'
                                            : '<span class="status-pill-rejected">Rejected</span>';

                                return `
                                    <tr>
                                        <td>
                                            <div class="td-stack">
                                                <span class="td-primary">${escapeHtml(r.studentId || r.referenceNo)}</span>
                                                <span class="td-meta">${escapeHtml(r.studentId ? (r.role === 'student' ? 'Reg. No.' : 'Staff ID') : 'App Ref')} &middot; ${escapeHtml((r.createdAt || '').slice(0, 10))}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <div style="display:flex;align-items:center;gap:0.65rem;">
                                                ${r.passportPhoto ? `<img src="${escapeHtml(r.passportPhoto)}" alt="Passport photo" style="width:40px;height:51px;object-fit:cover;border-radius:6px;border:1.5px solid #0f1b3d;flex-shrink:0;background:#fff;">` : ''}
                                                <div class="td-stack">
                                                    <span class="td-primary">${escapeHtml(r.fullName)}</span>
                                                    <span class="td-sub">${escapeHtml(r.personalEmail)}${r.phone ? ` &middot; ${escapeHtml(r.phone)}` : ''}</span>
                                                    ${r.program ? `<span class="td-meta">${escapeHtml(r.program)}</span>` : ''}
                                                    ${r.department ? `<span class="td-meta">${escapeHtml(r.department)}</span>` : ''}
                                                ${r.role === 'student' && r.qualification ? `
                                                    <span class="td-meta">${escapeHtml(r.qualification)} ${escapeHtml(r.entryGrade || '')} &middot;
                                                        <strong style="color:${r.eligibility?.eligible ? '#059669' : '#d97706'};">${r.eligibility?.eligible ? 'Meets Criteria' : 'Review Criteria'}</strong>
                                                    </span>
                                                ` : ''}
                                                </div>
                                            </div>
                                        </td>
                                        <td><span class="ticket-cat">${escapeHtml(roleLabel)}</span></td>
                                        <td>
                                            <div class="td-stack">
                                                ${statusBadge}
                                                ${r.admissionEmailStatus === 'sent' ? '<span class="td-meta">Offer letter emailed</span>' : ''}
                                            </div>
                                        </td>
                                        <td class="col-actions">
                                            <div class="admin-row-actions">
                                                ${isPending ? `
                                                    <button type="button" class="btn btn-primary btn-sm" data-adm-admit="${escapeHtml(r.id)}">Admit &amp; Send Letter</button>
                                                    <button type="button" class="btn btn-danger-ghost btn-sm" data-adm-reject="${escapeHtml(r.id)}">Reject</button>
                                                ` : ''}
                                                ${isAdmitted ? `
                                                    ${r.role === 'student' ? `<button type="button" class="btn btn-secondary btn-sm" data-adm-letter="${escapeHtml(r.id)}">${icon('printer', 14)} Letter</button>` : ''}
                                                    ${r.role === 'student' && r.feeStructure ? `<span class="status-pill-verified" style="font-size:0.7rem;" title="Issued by the Office of the Finance Director and attached automatically">Finance Fee Attached</span>` : ''}
                                                    ${r.role === 'student' && r.feeStructure && this.can('admin', 'finance') ? `<button type="button" class="btn btn-secondary btn-sm" data-adm-fee="${escapeHtml(r.id)}">${icon('wallet', 14)} Fee PDF</button>` : ''}
                                                    ${r.role === 'student' && this.orientationProgram ? `<button type="button" class="btn btn-secondary btn-sm" data-adm-ori="${escapeHtml(r.id)}">${icon('clipboardList', 14)} Orientation</button>` : ''}
                                                    ${r.role === 'student' && this.academicCalendar ? `<button type="button" class="btn btn-secondary btn-sm" data-adm-cal="${escapeHtml(r.id)}">${icon('calendar', 14)} Calendar</button>` : ''}
                                                    <button type="button" class="btn btn-secondary btn-sm" data-adm-resend="${escapeHtml(r.id)}">${icon('mail', 14)} Resend Pack</button>
                                                ` : ''}
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('') || '<tr><td colspan="5">No applications match this filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('admSearch')?.addEventListener('input', (e) => {
            this.admSearch = e.target.value;
            this.renderAdmissionsTab(container);
            const f = document.getElementById('admSearch');
            f?.focus();
            f?.setSelectionRange(f.value.length, f.value.length);
        });

        container.querySelectorAll('[data-adm-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.admFilter = btn.dataset.admFilter;
                this.renderAdmissionsTab(container);
            });
        });

        container.querySelectorAll('[data-adm-admit]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const reg = this.registrations.find((r) => r.id === btn.dataset.admAdmit);
                if (!reg) return;
                if (!confirm(`Admit ${reg.fullName} and send the official Offer of Admission Letter from the Registrar?`)) return;
                btn.disabled = true;
                try {
                    const res = await adminService.admitRegistration(reg.id);
                    showToast(res.message || 'Applicant admitted!', res.emailResult?.sent ? 'success' : 'info', 4500);
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not admit applicant', 'error');
                    btn.disabled = false;
                }
            });
        });

        container.querySelectorAll('[data-adm-reject]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const reg = this.registrations.find((r) => r.id === btn.dataset.admReject);
                if (!reg) return;
                const reason = prompt(`Optional reason for rejecting ${reg.fullName}:`) ?? null;
                if (reason === null) return;
                try {
                    await adminService.rejectRegistration(reg.id, reason);
                    showToast('Application rejected', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not reject application', 'error');
                }
            });
        });

        container.querySelectorAll('[data-adm-letter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const reg = this.registrations.find((r) => r.id === btn.dataset.admLetter);
                if (reg) printAdmissionLetter(reg);
            });
        });

        container.querySelectorAll('[data-adm-fee]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const reg = this.registrations.find((r) => r.id === btn.dataset.admFee);
                if (reg && reg.feeStructure) printFeeStructure(reg.feeStructure, reg, this.feeStructures);
            });
        });

        container.querySelectorAll('[data-adm-ori]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const reg = this.registrations.find((r) => r.id === btn.dataset.admOri);
                if (reg && this.orientationProgram) printOrientationProgram(this.orientationProgram, reg);
            });
        });

        container.querySelectorAll('[data-adm-cal]').forEach((btn) => {
            btn.addEventListener('click', () => {
                if (this.academicCalendar) printAcademicCalendar(this.academicCalendar);
            });
        });

        container.querySelectorAll('[data-adm-resend]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                btn.disabled = true;
                try {
                    const res = await adminService.resendAdmissionEmail(btn.dataset.admResend);
                    showToast(res.message || 'Processed', res.emailResult?.sent ? 'success' : 'error', 4000);
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not resend offer email', 'error');
                    btn.disabled = false;
                }
            });
        });
    }

    /* ---- ICT: ACCOUNT PROVISIONING (ONLY FOR REGISTRAR-ADMITTED APPLICANTS) ---- */
    renderProvisioningTab(container) {
        const eligibleList = this.registrations.filter((r) => ['admitted', 'provisioned', 'approved'].includes(r.status));
        const q = this.provSearch.toLowerCase();
        const awaitingCount = eligibleList.filter((r) => r.status === 'admitted').length;
        const issuedCount = eligibleList.filter((r) => r.status === 'provisioned' || r.status === 'approved').length;

        const filtered = eligibleList.filter((r) => {
            const norm = r.status === 'approved' ? 'provisioned' : r.status;
            const statusOk = this.provFilter === 'all' || norm === this.provFilter;
            const textOk = `${r.studentId} ${r.fullName} ${r.personalEmail} ${r.schoolEmail} ${r.role}`.toLowerCase().includes(q);
            return statusOk && textOk;
        });

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card"><span class="kpi-label">Awaiting Provisioning</span><strong class="kpi-value">${awaitingCount}</strong><span class="kpi-meta">Admitted by Registrar</span></div>
                <div class="kpi-card"><span class="kpi-label">Accounts Issued</span><strong class="kpi-value">${issuedCount}</strong><span class="kpi-meta">Active @${escapeHtml(STAFF_EMAIL_DOMAIN)} logins</span></div>
            </div>

            <div class="admin-storage-banner ${this.smtpConfigured ? 'is-firestore' : 'is-local'}">
                <div class="admin-storage-main">
                    <span class="admin-storage-dot" aria-hidden="true"></span>
                    <div>
                        <strong>${this.smtpConfigured
                            ? 'Email Delivery Active'
                            : 'Email Not Connected'}</strong>
                        <span>${this.smtpConfigured
                            ? 'Automated university email delivery is enabled.'
                            : 'Configure sender email settings to enable direct delivery.'}</span>
                    </div>
                </div>
                <button type="button" class="btn ${this.smtpConfigured ? 'btn-secondary' : 'btn-primary'} btn-sm" id="configureSmtpBtn">
                    ${icon('mail', 14)} ${this.smtpConfigured ? 'Email Settings' : 'Configure System Email'}
                </button>
            </div>

            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-search-wrap">
                        ${icon('search', 16)}
                        <input type="text" id="provSearch" class="form-input" placeholder="Search reg no, name, email..." value="${escapeHtml(this.provSearch)}">
                    </div>
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${this.provFilter === 'all' ? 'active' : ''}" data-prov-filter="all">All</button>
                        <button type="button" class="filter-pill ${this.provFilter === 'admitted' ? 'active' : ''}" data-prov-filter="admitted">Awaiting ICT</button>
                        <button type="button" class="filter-pill ${this.provFilter === 'provisioned' ? 'active' : ''}" data-prov-filter="provisioned">Issued</button>
                    </div>
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Reg / Staff ID</th>
                                <th>Admitted Person</th>
                                <th>Role</th>
                                <th>Issued Credentials (Saved)</th>
                                <th>Email Status</th>
                                <th class="col-actions">ICT Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtered.map((r) => {
                                const isIssued = r.status === 'provisioned' || r.status === 'approved';
                                const revealed = this.revealedRegIds.has(r.id);
                                return `
                                    <tr>
                                        <td>
                                            <div class="td-stack">
                                                <span class="td-primary">${escapeHtml(r.studentId || r.referenceNo)}</span>
                                                <span class="td-meta">Admitted ${escapeHtml((r.admittedAt || r.approvedAt || r.createdAt || '').slice(0, 10))}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <div class="td-stack">
                                                <span class="td-primary">${escapeHtml(r.fullName)}</span>
                                                <span class="td-sub">${escapeHtml(r.personalEmail)}</span>
                                            </div>
                                        </td>
                                        <td><span class="ticket-cat">${escapeHtml(ROLE_NAMES[r.role] || formatStatusLabel(r.role))}</span></td>
                                        <td>
                                            ${isIssued ? `
                                                <div class="td-stack">
                                                    <span class="td-primary">${escapeHtml(r.schoolEmail)}</span>
                                                    <div class="cred-inline-secret">
                                                        <code>${revealed ? escapeHtml(r.issuedPassword || '') : '••••••••••'}</code>
                                                        <button type="button" class="cred-eye-btn" data-toggle-reg-pw="${escapeHtml(r.id)}" aria-label="Toggle password">
                                                            ${revealed ? icon('eyeOff', 14) : icon('eye', 14)}
                                                        </button>
                                                    </div>
                                                </div>
                                            ` : `<span class="td-meta">Issued on click</span>`}
                                        </td>
                                        <td>
                                            ${!isIssued
                                                ? '<span class="status-pill-pending">Awaiting Account</span>'
                                                : r.emailDeliveryStatus === 'sent'
                                                    ? '<span class="status-pill-verified">Email Sent</span>'
                                                    : '<span class="status-pill-pending">Not Sent</span>'}
                                        </td>
                                        <td class="col-actions">
                                            <div class="admin-row-actions">
                                                ${!isIssued ? `<button type="button" class="btn btn-primary btn-sm" data-prov-issue="${escapeHtml(r.id)}">Issue Account &amp; Email</button>` : ''}
                                                ${isIssued ? `<button type="button" class="btn btn-secondary btn-sm" data-prov-modal="${escapeHtml(r.id)}">${icon('mail', 14)} ${r.emailDeliveryStatus === 'sent' ? 'View / Resend' : 'Send Email'}</button>` : ''}
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('') || '<tr><td colspan="6">No admitted applicants waiting for ICT provisioning right now.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            ${this.renderIctPasswordResetCard()}
        `;

        this.bindIctPasswordResetCard(container);
        document.getElementById('configureSmtpBtn')?.addEventListener('click', () => this.openEmailSettingsModal());
        document.getElementById('provSearch')?.addEventListener('input', (e) => {
            this.provSearch = e.target.value;
            this.renderProvisioningTab(container);
            const f = document.getElementById('provSearch');
            f?.focus();
            f?.setSelectionRange(f.value.length, f.value.length);
        });
        container.querySelectorAll('[data-prov-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.provFilter = btn.dataset.provFilter;
                this.renderProvisioningTab(container);
            });
        });
        container.querySelectorAll('[data-toggle-reg-pw]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.toggleRegPw;
                if (this.revealedRegIds.has(id)) this.revealedRegIds.delete(id);
                else this.revealedRegIds.add(id);
                this.renderProvisioningTab(container);
            });
        });
        container.querySelectorAll('[data-prov-issue]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const reg = this.registrations.find((r) => r.id === btn.dataset.provIssue);
                if (!reg) return;
                if (!confirm(`Issue @${STAFF_EMAIL_DOMAIN} username & password for ${reg.fullName} (Reg No: ${reg.studentId || reg.referenceNo})?`)) return;
                btn.disabled = true;
                try {
                    const res = await adminService.provisionRegistration(reg.id);
                    showToast(res.message || 'Account issued!', res.emailResult?.sent ? 'success' : 'info', 4500);
                    await this.refreshAll();
                    if (res.registration) this.openShareCredentialsModal(res.registration);
                } catch (err) {
                    showToast(err.message || 'Could not issue account', 'error');
                    btn.disabled = false;
                }
            });
        });
        container.querySelectorAll('[data-prov-modal]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const reg = this.registrations.find((r) => r.id === btn.dataset.provModal);
                if (reg) this.openShareCredentialsModal(reg);
            });
        });
    }

    /* ---- REGISTRAR: SCHOOLS & 50-COURSE MAJORS ---- */
    renderMajorsTab(container) {
        const q = this.majorSearch.toLowerCase();
        const completeCount = this.majors.filter((m) => (m.courseCount ?? (m.courses || []).length) >= 50).length;
        const filtered = this.majors.filter((m) => {
            const schoolOk = this.majorSchoolFilter === 'all' || m.schoolId === this.majorSchoolFilter;
            const textOk = `${m.code} ${m.name} ${m.schoolName} ${m.degreeLevel}`.toLowerCase().includes(q);
            return schoolOk && textOk;
        });

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card"><span class="kpi-label">Academic Schools</span><strong class="kpi-value">${this.schools.length}</strong><span class="kpi-meta">Shared on public #programs portal</span></div>
                <div class="kpi-card"><span class="kpi-label">Total Majors</span><strong class="kpi-value">${this.majors.length}</strong><span class="kpi-meta">${completeCount} complete (50 courses)</span></div>
                <div class="kpi-card"><span class="kpi-label">Graduation Standard</span><strong class="kpi-value">50 Courses</strong><span class="kpi-meta">150 total units (3 units / course)</span></div>
                <div class="kpi-card"><span class="kpi-label">Semester Load</span><strong class="kpi-value">5 Courses</strong><span class="kpi-meta">15 units / sem &middot; 10 semesters</span></div>
            </div>

            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-search-wrap">
                        ${icon('search', 16)}
                        <input type="text" id="majorSearch" class="form-input" placeholder="Search major name, code, or school..." value="${escapeHtml(this.majorSearch)}">
                    </div>
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${this.majorSchoolFilter === 'all' ? 'active' : ''}" data-maj-school="all">All</button>
                        ${this.schools.map((s) => `
                            <button type="button" class="filter-pill ${this.majorSchoolFilter === s.id ? 'active' : ''}" data-maj-school="${escapeHtml(s.id)}">${escapeHtml(s.code)}</button>
                        `).join('')}
                    </div>
                    <div class="admin-row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" id="printAllCoursesSheetMajBtn">${icon('printer', 14)} Courses Sheet (PDF)</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="exportAllCoursesCsvMajBtn">${icon('download', 14)} Courses Excel (.xlsx)</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="printProspectusAdminBtn">${icon('printer', 14)} Prospectus (A4)</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="addSchoolBtn">${icon('plus', 14)} Add School</button>
                        <button type="button" class="btn btn-primary btn-sm" id="addMajorBtn">${icon('plus', 14)} Create Major</button>
                    </div>
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Major</th>
                                <th>School</th>
                                <th>50-Course Progress</th>
                                <th>Portal Status</th>
                                <th class="col-actions">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtered.map((m) => {
                                const count = m.courseCount ?? (m.courses || []).length;
                                const units = m.totalUnits ?? (count * 3);
                                const isDone = count >= 50;
                                return `
                                    <tr>
                                        <td>
                                            <div class="td-stack">
                                                <span class="td-primary">${escapeHtml(m.name)}</span>
                                                <span class="td-meta"><code>${escapeHtml(m.code)}</code> &middot; ${escapeHtml(m.degreeLevel || 'Undergraduate')}</span>
                                            </div>
                                        </td>
                                        <td>${escapeHtml(m.schoolName || m.schoolId)}</td>
                                        <td>
                                            <span class="${isDone ? 'status-pill-verified' : 'status-pill-pending'}">${count} / 50 courses &middot; ${units} units</span>
                                        </td>
                                        <td>
                                            <span class="${m.published !== false ? 'status-pill-verified' : 'status-pill-pending'}">${m.published !== false ? 'Published' : 'Draft'}</span>
                                        </td>
                                        <td class="col-actions">
                                            <div class="admin-row-actions">
                                                <button type="button" class="btn btn-primary btn-sm" data-maj-courses="${escapeHtml(m.id)}">Manage Courses</button>
                                                <button type="button" class="btn btn-secondary btn-sm" data-maj-edit="${escapeHtml(m.id)}">Edit</button>
                                                <button type="button" class="btn btn-secondary btn-sm" data-maj-print="${escapeHtml(m.id)}">${icon('printer', 14)} A4</button>
                                                <button type="button" class="btn btn-danger-ghost btn-sm" data-maj-del="${escapeHtml(m.id)}">${icon('trash', 14)}</button>
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('') || '<tr><td colspan="5">No majors match this filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('majorSearch')?.addEventListener('input', (e) => {
            this.majorSearch = e.target.value;
            this.renderMajorsTab(container);
            const f = document.getElementById('majorSearch');
            f?.focus();
            f?.setSelectionRange(f.value.length, f.value.length);
        });
        container.querySelectorAll('[data-maj-school]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.majorSchoolFilter = btn.dataset.majSchool;
                this.renderMajorsTab(container);
            });
        });
        document.getElementById('printAllCoursesSheetMajBtn')?.addEventListener('click', () => this.handlePrintAllCoursesSheet());
        document.getElementById('exportAllCoursesCsvMajBtn')?.addEventListener('click', () => this.handleExportAllCoursesCsv());
        document.getElementById('printProspectusAdminBtn')?.addEventListener('click', () => {
            printFullProspectus({ schools: this.schools, majors: this.majors, feeStructures: this.feeStructures });
        });
        document.getElementById('addSchoolBtn')?.addEventListener('click', () => this.openSchoolModal(null));
        document.getElementById('addMajorBtn')?.addEventListener('click', () => this.openMajorModal(null));

        container.querySelectorAll('[data-maj-courses]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const m = this.majors.find((item) => item.id === btn.dataset.majCourses);
                if (m) this.openManageCoursesModal(m);
            });
        });
        container.querySelectorAll('[data-maj-edit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const m = this.majors.find((item) => item.id === btn.dataset.majEdit);
                if (m) this.openMajorModal(m);
            });
        });
        container.querySelectorAll('[data-maj-print]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const m = this.majors.find((item) => item.id === btn.dataset.majPrint);
                if (!m) return;
                const school = this.schools.find((s) => s.id === m.schoolId);
                const fee = this.feeStructures.find((f) => f.scope === 'school' && f.schoolId === m.schoolId) || null;
                printMajorCurriculum(m, school, fee);
            });
        });
        container.querySelectorAll('[data-maj-del]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const m = this.majors.find((item) => item.id === btn.dataset.majDel);
                if (!m) return;
                if (!confirm(`Delete major "${m.name}" and its curriculum?`)) return;
                try {
                    await adminService.deleteMajor(m.id);
                    showToast('Major deleted', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not delete major', 'error');
                }
            });
        });
    }

    openSchoolModal(existing = null) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        const s = existing || { id: '', code: '', name: '', dean: '', email: '', description: '' };

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:560px;">
                    <div class="admin-modal-head">
                        <h3>${existing ? 'Edit School' : 'Add Academic School'}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <form id="schoolForm" class="admin-form-grid">
                        <div class="form-group">
                            <label class="form-label" for="schCode">School Code</label>
                            <input id="schCode" class="form-input" required placeholder="e.g. SST" value="${escapeHtml(s.code)}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="schEmail">School Email</label>
                            <input id="schEmail" class="form-input" type="email" value="${escapeHtml(s.email || '')}">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="schName">School Name</label>
                            <input id="schName" class="form-input" required placeholder="e.g. School of Law" value="${escapeHtml(s.name)}">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="schDean">Dean</label>
                            <input id="schDean" class="form-input" value="${escapeHtml(s.dean || '')}">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="schDesc">Description</label>
                            <textarea id="schDesc" class="form-input" rows="2">${escapeHtml(s.description || '')}</textarea>
                        </div>
                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelSchoolBtn">Cancel</button>
                            <button type="submit" class="btn btn-primary">${icon('check', 16)} Save School</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('cancelSchoolBtn')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => {
            if (e.target.id === 'userModalBackdrop') close();
        });
        document.getElementById('schoolForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const res = await adminService.saveSchool({
                    id: existing?.id || '',
                    code: document.getElementById('schCode').value.trim(),
                    name: document.getElementById('schName').value.trim(),
                    dean: document.getElementById('schDean').value.trim(),
                    email: document.getElementById('schEmail').value.trim(),
                    description: document.getElementById('schDesc').value.trim()
                });
                showToast(res.message || 'School saved!', 'success');
                close();
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not save school', 'error');
            }
        });
    }

    openMajorModal(existing = null) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        const m = existing || {
            id: '',
            code: '',
            name: '',
            schoolId: this.schools[0]?.id || 'sst',
            degreeLevel: 'Undergraduate',
            description: '',
            published: true
        };

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:600px;">
                    <div class="admin-modal-head">
                        <h3>${existing ? 'Edit Major' : 'Create New Major (50 Courses)'}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <form id="majorForm" class="admin-form-grid">
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="majSchool">School / Faculty</label>
                            <select id="majSchool" class="form-input" required>
                                ${this.schools.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === m.schoolId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.code)})</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="majName">Major / Degree Name</label>
                            <input id="majName" class="form-input" required placeholder="e.g. BSc. Data Science & Analytics" value="${escapeHtml(m.name)}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="majCode">Course Prefix / Code</label>
                            <input id="majCode" class="form-input" required placeholder="e.g. DSA" maxlength="6" value="${escapeHtml(m.code)}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="majLevel">Degree Level</label>
                            <select id="majLevel" class="form-input">
                                ${['Undergraduate', 'Postgraduate', 'Diploma'].map((lvl) => `<option value="${lvl}" ${m.degreeLevel === lvl ? 'selected' : ''}>${lvl}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="majDesc">Programme Overview</label>
                            <textarea id="majDesc" class="form-input" rows="2" placeholder="Short summary displayed on the #programs prospectus...">${escapeHtml(m.description || '')}</textarea>
                        </div>
                        ${!existing ? `
                        <div class="form-group admin-col-span-2">
                            <label class="checkbox-label">
                                <input type="checkbox" id="majAutoGen" checked>
                                <span>Auto-generate starter <strong>50-course (10-semester)</strong> curriculum template (editable anytime)</span>
                            </label>
                        </div>` : ''}
                        <div class="form-group admin-col-span-2">
                            <label class="checkbox-label">
                                <input type="checkbox" id="majPublished" ${m.published !== false ? 'checked' : ''}>
                                <span>Publish immediately on the main student portal (<strong>#programs</strong>)</span>
                            </label>
                        </div>
                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelMajorBtn">Cancel</button>
                            <button type="submit" class="btn btn-primary">${icon('check', 16)} ${existing ? 'Save Changes' : 'Create Major'}</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('cancelMajorBtn')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => {
            if (e.target.id === 'userModalBackdrop') close();
        });
        document.getElementById('majorForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const payload = {
                    id: existing?.id || '',
                    schoolId: document.getElementById('majSchool').value,
                    name: document.getElementById('majName').value.trim(),
                    code: document.getElementById('majCode').value.trim().toUpperCase(),
                    degreeLevel: document.getElementById('majLevel').value,
                    description: document.getElementById('majDesc').value.trim(),
                    published: Boolean(document.getElementById('majPublished')?.checked),
                    autoGenerateCourses: existing ? false : Boolean(document.getElementById('majAutoGen')?.checked)
                };
                const res = await adminService.saveMajor(payload);
                showToast(res.message || 'Major saved!', 'success');
                close();
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not save major', 'error');
            }
        });
    }

    openManageCoursesModal(major) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        let working = (major.courses || []).map((c) => ({ ...c }));
        let activeSem = '1';

        const renderModal = () => {
            const semTabs = [
                `<button type="button" class="filter-pill ${activeSem === 'all' ? 'active' : ''}" data-mc-sem="all">All (${working.length}/50)</button>`,
                ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => {
                    const cnt = working.filter((c) => Number(c.semesterNumber) === n).length;
                    return `<button type="button" class="filter-pill ${activeSem === String(n) ? 'active' : ''}" data-mc-sem="${n}">S${n} (${cnt}/5)</button>`;
                })
            ].join('');

            const visible = activeSem === 'all'
                ? working
                : working.filter((c) => Number(c.semesterNumber) === Number(activeSem));

            root.innerHTML = `
                <div class="admin-modal-backdrop" id="userModalBackdrop">
                    <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:860px;max-height:90vh;overflow:auto;">
                        <div class="admin-modal-head">
                            <div>
                                <h3>Manage 50-Course Curriculum &mdash; ${escapeHtml(major.name)}</h3>
                                <small class="muted-cell">${working.length} / 50 courses &middot; ${working.length * 3} / 150 units (3 units per course &middot; 5 per semester)</small>
                            </div>
                            <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                        </div>

                        <div class="admin-filter-pills" style="flex-wrap:wrap;margin-bottom:0.85rem;">${semTabs}</div>

                        <div style="display:grid;grid-template-columns:110px 1fr 110px 125px auto;gap:8px;align-items:end;background:var(--color-bg-secondary);padding:10px;border-radius:10px;margin-bottom:1rem;">
                            <div>
                                <label class="form-label" style="font-size:0.72rem;">Code</label>
                                <input id="mcAddCode" class="form-input" placeholder="${escapeHtml(major.code)} 101">
                            </div>
                            <div>
                                <label class="form-label" style="font-size:0.72rem;">Course Title</label>
                                <input id="mcAddTitle" class="form-input" placeholder="Course title">
                            </div>
                            <div>
                                <label class="form-label" style="font-size:0.72rem;">Semester</label>
                                <select id="mcAddSem" class="form-input">
                                    ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<option value="${n}" ${(activeSem === String(n) || (activeSem === 'all' && n === 1)) ? 'selected' : ''}>Sem ${n}</option>`).join('')}
                                </select>
                            </div>
                            <div>
                                <label class="form-label" style="font-size:0.72rem;">Category</label>
                                <select id="mcAddCat" class="form-input">
                                    <option value="Core">Core</option>
                                    <option value="Major" selected>Major</option>
                                    <option value="Lab/Practicum">Lab/Practicum</option>
                                    <option value="Capstone">Capstone</option>
                                </select>
                            </div>
                            <button type="button" class="btn btn-primary btn-sm" id="mcAddBtn">${icon('plus', 14)} Add</button>
                        </div>

                        <div class="data-table-wrap">
                            <table class="data-table">
                                <thead><tr><th style="width:95px;">Code</th><th>Course Title</th><th style="width:80px;">Sem</th><th style="width:120px;">Type</th><th style="width:60px;">Units</th><th class="col-actions">Remove</th></tr></thead>
                                <tbody>
                                    ${visible.map((c) => {
                                        const realIdx = working.indexOf(c);
                                        return `
                                            <tr>
                                                <td><input class="form-input" style="padding:4px 6px;font-size:0.8rem;" data-mc-code="${realIdx}" value="${escapeHtml(c.code)}"></td>
                                                <td><input class="form-input" style="padding:4px 6px;font-size:0.8rem;" data-mc-title="${realIdx}" value="${escapeHtml(c.title)}"></td>
                                                <td>Sem ${escapeHtml(String(c.semesterNumber))}</td>
                                                <td><span class="ticket-cat">${escapeHtml(c.category || 'Major')}</span></td>
                                                <td><strong>3</strong></td>
                                                <td class="col-actions"><button type="button" class="btn btn-danger-ghost btn-sm" data-mc-del="${realIdx}">${icon('trash', 14)}</button></td>
                                            </tr>
                                        `;
                                    }).join('') || '<tr><td colspan="6">No courses in this semester yet.</td></tr>'}
                                </tbody>
                            </table>
                        </div>

                        <div class="admin-form-actions" style="margin-top:1rem;">
                            <button type="button" class="btn btn-secondary" id="mcFillBtn">Auto-Fill to 50</button>
                            <button type="button" class="btn btn-secondary" id="cancelMcBtn">Cancel</button>
                            <button type="button" class="btn btn-primary" id="saveMcBtn">${icon('check', 16)} Save Curriculum (${working.length}/50)</button>
                        </div>
                    </div>
                </div>
            `;

            const close = () => { root.innerHTML = ''; };
            document.getElementById('closeUserModal')?.addEventListener('click', close);
            document.getElementById('cancelMcBtn')?.addEventListener('click', close);
            root.querySelectorAll('[data-mc-sem]').forEach((btn) => {
                btn.addEventListener('click', () => { activeSem = btn.dataset.mcSem; renderModal(); });
            });
            root.querySelectorAll('[data-mc-code]').forEach((inp) => {
                inp.addEventListener('input', () => { working[Number(inp.dataset.mcCode)].code = inp.value.toUpperCase(); });
            });
            root.querySelectorAll('[data-mc-title]').forEach((inp) => {
                inp.addEventListener('input', () => { working[Number(inp.dataset.mcTitle)].title = inp.value; });
            });
            root.querySelectorAll('[data-mc-del]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    working.splice(Number(btn.dataset.mcDel), 1);
                    renderModal();
                });
            });
            document.getElementById('mcAddBtn')?.addEventListener('click', () => {
                const code = document.getElementById('mcAddCode').value.trim().toUpperCase();
                const title = document.getElementById('mcAddTitle').value.trim();
                const semesterNumber = Number(document.getElementById('mcAddSem').value) || 1;
                const category = document.getElementById('mcAddCat').value;
                if (!code || !title) return showToast('Enter both course code and title.', 'error');
                working.push({ id: `${major.code}-${Date.now()}`, code, title, semesterNumber, units: 3, category });
                renderModal();
            });
            document.getElementById('mcFillBtn')?.addEventListener('click', async () => {
                try {
                    const res = await adminService.saveMajor({ ...major, courses: working, autoGenerateCourses: true });
                    showToast(res.message || 'Auto-filled to 50 courses!', 'success');
                    working = (res.major?.courses || working).map((c) => ({ ...c }));
                    await this.refreshAll();
                    renderModal();
                } catch (err) {
                    showToast(err.message || 'Could not auto-fill curriculum', 'error');
                }
            });
            document.getElementById('saveMcBtn')?.addEventListener('click', async () => {
                try {
                    const res = await adminService.saveMajor({ ...major, courses: working, autoGenerateCourses: false });
                    showToast(res.message || 'Curriculum saved!', 'success');
                    close();
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not save curriculum', 'error');
                }
            });
        };

        renderModal();
    }

    /* ---- FINANCE: SCHOOL & PROGRAMME FEE STRUCTURES (UNIT-BASED KES) ---- */
    renderFeeStructuresTab(container) {
        const q = this.feeStructSearch.toLowerCase();
        const filtered = this.feeStructures.filter((fs) =>
            `${fs.program} ${fs.school} ${fs.academicYear} ${fs.scope}`.toLowerCase().includes(q)
        );
        const configuredSchools = this.schools.filter((s) =>
            this.feeStructures.some((f) => f.scope === 'school' && (f.schoolId === s.id || f.school === s.name))
        ).length;

        const schoolCardsHtml = this.schools.map((s) => {
            const sMajors = this.majors.filter((m) => m.schoolId === s.id);
            const completeMajors = sMajors.filter((m) => (m.courseCount ?? (m.courses || []).length) >= 50).length;
            const sFee = this.feeStructures.find((f) => f.scope === 'school' && (f.schoolId === s.id || f.school === s.name)) || null;
            return `
                <article class="school-fee-card ${sFee ? 'is-configured' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <span class="prog-school-code" style="margin:0;">${escapeHtml(s.code)}</span>
                        <span class="${sFee ? 'status-pill-verified' : 'status-pill-pending'}">${sFee ? 'Published' : 'Not Set'}</span>
                    </div>
                    <h4>${escapeHtml(s.name)}</h4>
                    <small class="muted-cell">${completeMajors} / ${sMajors.length} majors complete (50 courses &middot; 150 units)</small>
                    ${sFee ? `
                        <div class="fee-big">${escapeHtml(formatKES(sFee.totalPerSemester))} <small style="font-size:0.74rem;font-weight:600;color:var(--color-text-secondary);">/ sem</small></div>
                        <small class="muted-cell">${sFee.ratePerUnit ? `${escapeHtml(formatKES(sFee.ratePerUnit))} / unit &middot; 15 units/sem` : 'Custom tuition'} + ${escapeHtml(formatKES(sFee.statutoryTotal))} statutory</small>
                    ` : `
                        <small class="muted-cell">Suggested: <strong>${escapeHtml(formatKES(s.suggestedRatePerUnit || 18000))} / unit</strong> (KES ${Math.round((s.suggestedRatePerUnit || 18000) * 15).toLocaleString('en-KE')} tuition/sem)</small>
                    `}
                    <div class="admin-row-actions" style="margin-top:0.35rem;">
                        <button type="button" class="btn ${sFee ? 'btn-secondary' : 'btn-primary'} btn-sm" data-set-school-fee="${escapeHtml(s.id)}">${sFee ? 'Edit School Fees' : 'Set School Fees'}</button>
                        ${sFee ? `<button type="button" class="btn btn-secondary btn-sm" data-fs-print="${escapeHtml(sFee.id)}">${icon('printer', 14)} A4</button>` : ''}
                    </div>
                </article>
            `;
        }).join('');

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card"><span class="kpi-label">Schools Priced</span><strong class="kpi-value">${configuredSchools} / ${this.schools.length}</strong><span class="kpi-meta">Shared on #programs &amp; Admission Letters</span></div>
                <div class="kpi-card"><span class="kpi-label">Billing Formula</span><strong class="kpi-value">5 &times; 3 Units</strong><span class="kpi-meta">15 units / semester &middot; 150 units / major</span></div>
                <div class="kpi-card"><span class="kpi-label">Saved Schedules</span><strong class="kpi-value">${this.feeStructures.length}</strong><span class="kpi-meta">School &amp; programme fee sheets</span></div>
            </div>

            <div class="school-fee-grid">${schoolCardsHtml}</div>

            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-search-wrap">
                        ${icon('search', 16)}
                        <input type="text" id="feeStructSearch" class="form-input" placeholder="Search school or programme fee schedule..." value="${escapeHtml(this.feeStructSearch)}">
                    </div>
                    <div class="admin-row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" id="printAllSchoolsFeesAdminBtn">${icon('printer', 14)} All-Schools Fee Structure (PDF)</button>
                        <button type="button" class="btn btn-primary btn-sm" id="addFeeStructBtn">${icon('plus', 15)} Create School Fee Structure</button>
                    </div>
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Scope &amp; Name</th>
                                <th>Rate / Unit</th>
                                <th>Tuition (15 units)</th>
                                <th>Statutory</th>
                                <th>Total / Semester</th>
                                <th>Full 10 Sem.</th>
                                <th class="col-actions">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtered.map((fs) => `
                                <tr>
                                    <td>
                                        <div class="td-stack">
                                            <span class="td-primary">${escapeHtml(fs.scope === 'school' ? fs.school : fs.program)}</span>
                                            <span class="td-meta">${fs.scope === 'school' ? 'School-wide' : 'Major Override'} &middot; ${escapeHtml(fs.academicYear || '—')}</span>
                                        </div>
                                    </td>
                                    <td>${fs.ratePerUnit ? `${escapeHtml(formatKES(fs.ratePerUnit))} / ${fs.billingBasis === 'per_course' ? 'course' : 'unit'}` : 'Flat'}</td>
                                    <td>${escapeHtml(formatKES(fs.tuitionPerSemester))}</td>
                                    <td>${escapeHtml(formatKES(fs.statutoryTotal))}</td>
                                    <td><strong>${escapeHtml(formatKES(fs.totalPerSemester))}</strong></td>
                                    <td>${escapeHtml(formatKES(fs.fullProgramTotal || (fs.totalPerSemester * 10)))}</td>
                                    <td class="col-actions">
                                        <div class="admin-row-actions">
                                            <button type="button" class="btn btn-secondary btn-sm" data-fs-edit="${escapeHtml(fs.id)}">Edit</button>
                                            <button type="button" class="btn btn-secondary btn-sm" data-fs-print="${escapeHtml(fs.id)}">${icon('printer', 14)} Print A4</button>
                                            <button type="button" class="btn btn-danger-ghost btn-sm" data-fs-del="${escapeHtml(fs.id)}">${icon('trash', 14)}</button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="7">No school fee structures saved yet. Click <strong>Set School Fees</strong> on any school card above.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('feeStructSearch')?.addEventListener('input', (e) => {
            this.feeStructSearch = e.target.value;
            this.renderFeeStructuresTab(container);
            const f = document.getElementById('feeStructSearch');
            f?.focus();
            f?.setSelectionRange(f.value.length, f.value.length);
        });

        document.getElementById('printAllSchoolsFeesAdminBtn')?.addEventListener('click', () => {
            printAllSchoolsFeeStructure({ feeStructures: this.feeStructures, schools: this.schools });
        });

        document.getElementById('addFeeStructBtn')?.addEventListener('click', () => this.openFeeStructureModal(null, null));

        container.querySelectorAll('[data-set-school-fee]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const school = this.schools.find((s) => s.id === btn.dataset.setSchoolFee);
                if (!school) return;
                const existing = this.feeStructures.find((f) => f.scope === 'school' && (f.schoolId === school.id || f.school === school.name)) || null;
                this.openFeeStructureModal(existing, school);
            });
        });

        container.querySelectorAll('[data-fs-edit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const item = this.feeStructures.find((f) => f.id === btn.dataset.fsEdit);
                const school = item?.schoolId ? this.schools.find((s) => s.id === item.schoolId) : null;
                if (item) this.openFeeStructureModal(item, school);
            });
        });

        container.querySelectorAll('[data-fs-print]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const item = this.feeStructures.find((f) => f.id === btn.dataset.fsPrint);
                if (item) printFeeStructure(item, null, this.feeStructures);
            });
        });

        container.querySelectorAll('[data-fs-del]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const item = this.feeStructures.find((f) => f.id === btn.dataset.fsDel);
                if (!item) return;
                if (!confirm(`Delete fee structure for ${item.scope === 'school' ? item.school : item.program}?`)) return;
                try {
                    await adminService.deleteFeeStructure(item.id);
                    showToast('Fee structure deleted', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not delete fee structure', 'error');
                }
            });
        });
    }

    openFeeStructureModal(existing = null, preselectedSchool = null) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;

        const year = new Date().getFullYear();
        const defaultAcadYear = `${year}/${year + 1}`;
        const defaultSchool = preselectedSchool || this.schools[0] || { id: 'sst', name: 'School of Science & Technology', suggestedRatePerUnit: 19500 };

        const fs = existing || {
            id: '',
            scope: 'school',
            schoolId: defaultSchool.id,
            school: defaultSchool.name,
            academicYear: defaultAcadYear,
            billingBasis: 'per_unit',
            ratePerUnit: defaultSchool.suggestedRatePerUnit || 19500,
            coursesPerSemester: 5,
            unitsPerCourse: 3,
            totalSemesters: 10,
            statutoryFees: DEFAULT_STATUTORY_FEES.map((i) => ({ ...i })),
            published: true,
            notes: ''
        };

        let rows = (fs.statutoryFees && fs.statutoryFees.length ? fs.statutoryFees : DEFAULT_STATUTORY_FEES).map((r, idx) => ({
            id: r.id || `levy-${idx + 1}`,
            label: r.label || '',
            amount: Number(r.amount) || 0
        }));

        const renderLevyRows = () => rows.map((r, idx) => `
            <div style="display:grid;grid-template-columns:1fr 130px auto;gap:8px;align-items:center;margin-bottom:8px;">
                <input type="text" class="form-input" data-levy-label="${idx}" placeholder="e.g. Library Fee" value="${escapeHtml(r.label)}" required>
                <input type="number" class="form-input" data-levy-amount="${idx}" min="0" step="100" value="${escapeHtml(String(r.amount))}" required>
                <button type="button" class="btn btn-danger-ghost btn-sm" data-levy-remove="${idx}" aria-label="Remove item">${icon('trash', 14)}</button>
            </div>
        `).join('');

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:700px;max-height:92vh;overflow:auto;">
                    <div class="admin-modal-head">
                        <h3>${existing ? 'Edit School Fee Structure' : 'Create School Fee Structure'}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <form id="feeStructForm" class="admin-form-grid">
                        <div class="form-group">
                            <label class="form-label" for="fsSchoolSelect">School</label>
                            <select id="fsSchoolSelect" class="form-input" ${existing && existing.scope === 'school' ? 'disabled' : ''}>
                                ${this.schools.map((s) => `
                                    <option value="${escapeHtml(s.id)}" data-name="${escapeHtml(s.name)}" data-rate="${escapeHtml(String(s.suggestedRatePerUnit || 18000))}" ${s.id === fs.schoolId ? 'selected' : ''}>${escapeHtml(s.name)}</option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="fsAcadYear">Academic Year</label>
                            <input id="fsAcadYear" class="form-input" required placeholder="e.g. 2026/2027" value="${escapeHtml(fs.academicYear || defaultAcadYear)}">
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="fsBillingBasis">Billing Basis</label>
                            <select id="fsBillingBasis" class="form-input">
                                <option value="per_unit" ${(fs.billingBasis || 'per_unit') === 'per_unit' ? 'selected' : ''}>Per Credit Unit (15 units / sem)</option>
                                <option value="per_course" ${fs.billingBasis === 'per_course' ? 'selected' : ''}>Per Course (5 courses / sem)</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="fsRate" id="fsRateLabel">Rate per Unit (KES)</label>
                            <input id="fsRate" class="form-input" type="number" min="0" step="500" required value="${escapeHtml(String(fs.ratePerUnit || defaultSchool.suggestedRatePerUnit || 19500))}">
                        </div>

                        <div class="form-group admin-col-span-2">
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                                <label class="form-label" style="margin:0;">Statutory &amp; Mandatory Levies (KES / Semester)</label>
                                <button type="button" class="btn btn-secondary btn-sm" id="addLevyRowBtn">${icon('plus', 14)} Add Item</button>
                            </div>
                            <div id="levyRowsWrap">${renderLevyRows()}</div>
                        </div>

                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="fsNotes">Optional Payment / Policy Notes</label>
                            <input id="fsNotes" class="form-input" placeholder="e.g. Installment plan available through the Finance Director" value="${escapeHtml(fs.notes || '')}">
                        </div>

                        <div class="form-group admin-col-span-2">
                            <label class="checkbox-label">
                                <input type="checkbox" id="fsPublished" ${fs.published !== false ? 'checked' : ''}>
                                <span>Publish immediately on <strong>#programs</strong> and attach to Admission Letters</span>
                            </label>
                        </div>

                        <div class="admin-col-span-2" style="background:rgba(30,58,138,0.06);border:1px solid rgba(30,58,138,0.18);border-radius:10px;padding:12px 14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;">
                            <div>
                                <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75;font-weight:700;">1 Course (3 units)</div>
                                <strong id="fsPreviewCourse" style="font-size:14px;">KES 0</strong>
                            </div>
                            <div>
                                <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75;font-weight:700;">Tuition (5 courses / 15u)</div>
                                <strong id="fsPreviewTuition" style="font-size:14px;">KES 0</strong>
                            </div>
                            <div>
                                <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75;font-weight:700;">Statutory Levies</div>
                                <strong id="fsPreviewStatutory" style="font-size:14px;">KES 0</strong>
                            </div>
                            <div>
                                <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75;font-weight:700;">Total / Semester</div>
                                <strong id="fsPreviewTotal" style="font-size:17px;color:#1e3a8a;">KES 0</strong>
                            </div>
                            <div>
                                <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.06em;opacity:0.75;font-weight:700;">Full 10 Sem. (50 courses)</div>
                                <strong id="fsPreviewFull" style="font-size:14px;">KES 0</strong>
                            </div>
                        </div>

                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelFsBtn">Cancel</button>
                            <button type="submit" class="btn btn-primary" id="saveFsBtn">${icon('check', 16)} Save School Fee Structure</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const syncTotals = () => {
            const basis = document.getElementById('fsBillingBasis')?.value || 'per_unit';
            const rate = Math.max(0, Number(document.getElementById('fsRate')?.value) || 0);
            const rateLabel = document.getElementById('fsRateLabel');
            if (rateLabel) rateLabel.textContent = basis === 'per_course' ? 'Rate per 3-Unit Course (KES)' : 'Rate per Unit (KES)';
            const costPerCourse = basis === 'per_course' ? rate : rate * 3;
            const tuition = basis === 'per_course' ? rate * 5 : rate * 15;
            const leviesSum = rows.reduce((sum, r) => sum + Math.max(0, Number(r.amount) || 0), 0);
            const total = tuition + leviesSum;
            const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = formatKES(val); };
            setTxt('fsPreviewCourse', costPerCourse);
            setTxt('fsPreviewTuition', tuition);
            setTxt('fsPreviewStatutory', leviesSum);
            setTxt('fsPreviewTotal', total);
            setTxt('fsPreviewFull', total * 10);
        };

        const bindLevyHandlers = () => {
            root.querySelectorAll('[data-levy-label]').forEach((input) => {
                input.addEventListener('input', () => { rows[Number(input.dataset.levyLabel)].label = input.value; });
            });
            root.querySelectorAll('[data-levy-amount]').forEach((input) => {
                input.addEventListener('input', () => {
                    rows[Number(input.dataset.levyAmount)].amount = Number(input.value) || 0;
                    syncTotals();
                });
            });
            root.querySelectorAll('[data-levy-remove]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    rows.splice(Number(btn.dataset.levyRemove), 1);
                    const wrap = document.getElementById('levyRowsWrap');
                    if (wrap) wrap.innerHTML = renderLevyRows();
                    bindLevyHandlers();
                    syncTotals();
                });
            });
        };

        bindLevyHandlers();
        syncTotals();

        document.getElementById('fsRate')?.addEventListener('input', syncTotals);
        document.getElementById('fsBillingBasis')?.addEventListener('change', syncTotals);
        document.getElementById('fsSchoolSelect')?.addEventListener('change', (e) => {
            const opt = e.target.selectedOptions?.[0];
            const suggested = Number(opt?.dataset?.rate) || 0;
            const rateInput = document.getElementById('fsRate');
            if (!existing && suggested > 0 && rateInput) {
                rateInput.value = String(suggested);
                syncTotals();
            }
        });
        document.getElementById('addLevyRowBtn')?.addEventListener('click', () => {
            rows.push({ id: `levy-${Date.now()}`, label: '', amount: 0 });
            const wrap = document.getElementById('levyRowsWrap');
            if (wrap) wrap.innerHTML = renderLevyRows();
            bindLevyHandlers();
            syncTotals();
        });

        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('cancelFsBtn')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => {
            if (e.target.id === 'userModalBackdrop') close();
        });

        document.getElementById('feeStructForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const sel = document.getElementById('fsSchoolSelect');
            const selectedOpt = sel?.selectedOptions?.[0];
            const schoolId = existing?.schoolId || sel?.value || '';
            const schoolName = existing?.school || selectedOpt?.dataset?.name || '';
            const basis = document.getElementById('fsBillingBasis').value;
            const ratePerUnit = Math.max(0, Number(document.getElementById('fsRate').value) || 0);

            const cleanStatutory = rows
                .map((r, idx) => ({
                    id: r.id || `levy-${idx + 1}`,
                    label: String(r.label || '').trim(),
                    amount: Math.max(0, Number(r.amount) || 0)
                }))
                .filter((r) => r.label.length > 0);

            const btn = document.getElementById('saveFsBtn');
            if (btn) btn.disabled = true;

            try {
                const res = await adminService.saveFeeStructure({
                    id: existing?.id || '',
                    scope: existing?.scope || 'school',
                    schoolId,
                    school: schoolName,
                    program: existing?.scope === 'program' ? existing.program : `All ${schoolName} Majors`,
                    academicYear: document.getElementById('fsAcadYear').value.trim(),
                    billingBasis: basis,
                    ratePerUnit,
                    coursesPerSemester: 5,
                    unitsPerCourse: 3,
                    totalSemesters: 10,
                    statutoryFees: cleanStatutory,
                    published: Boolean(document.getElementById('fsPublished')?.checked),
                    notes: document.getElementById('fsNotes').value.trim()
                });
                showToast(res.message || 'School fee structure saved!', 'success');
                close();
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not save fee structure', 'error');
                if (btn) btn.disabled = false;
            }
        });
    }

    /* ---- FINANCE: STUDENT CLEARANCE (50% RULE + FINANCE OVERRIDE) ---- */
    renderClearanceTab(container) {
        const filtered = this.students.filter((s) => {
            const st = s.clearance?.status || 'pending';
            return this.clearanceFilter === 'all' || st === this.clearanceFilter;
        });

        const feeRequests = this.serviceRequests.filter((r) => r.type === 'fee_statement');
        const pendingFeeReqs = feeRequests.filter((r) => r.status === 'pending');

        container.innerHTML = `
            <div class="portal-card" style="margin-bottom:1rem;">
                <div class="card-head" style="margin-bottom:0.75rem;">
                    <div>
                        <h3 class="card-title" style="margin:0;">Fee Balance Requests (${pendingFeeReqs.length} Pending)</h3>
                        <p class="card-subtitle" style="margin:0.15rem 0 0;">Student fee statements</p>
                    </div>
                    <span class="${this.smtpConfigured ? 'status-pill-verified' : 'status-pill-pending'}">${this.smtpConfigured ? 'Email Active' : 'Email Offline'}</span>
                </div>
                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Ref &amp; Date</th><th>Student</th><th>Personal Email</th><th>Status</th><th class="col-actions">Action</th></tr></thead>
                        <tbody>
                            ${feeRequests.map((rq) => `
                                <tr>
                                    <td><div class="td-stack"><strong>${escapeHtml(rq.referenceNo)}</strong><span class="td-meta">${escapeHtml((rq.createdAt || '').slice(0, 10))}</span></div></td>
                                    <td><div class="td-stack"><span class="td-primary">${escapeHtml(rq.fullName)}</span><span class="td-meta">${escapeHtml(rq.studentId || '')}</span></div></td>
                                    <td><code>${escapeHtml(rq.emailSentTo || rq.personalEmail || '—')}</code></td>
                                    <td>
                                        <span class="${rq.status === 'fulfilled' ? 'status-pill-verified' : (rq.status === 'rejected' ? 'status-pill-rejected' : 'status-pill-pending')}">
                                            ${rq.status === 'fulfilled' ? 'PDF Emailed ✓' : (rq.status === 'rejected' ? 'Rejected' : 'Pending Finance')}
                                        </span>
                                        ${rq.emailError ? `<div class="td-meta" style="color:#dc2626;">${escapeHtml(rq.emailError)}</div>` : ''}
                                    </td>
                                    <td class="col-actions">
                                        <div class="admin-row-actions">
                                            ${rq.status === 'pending' ? `
                                                <button type="button" class="btn btn-primary btn-sm" data-srq-send-fee="${escapeHtml(rq.id)}">${icon('mail', 14)} Send Fee Balance PDF</button>
                                                <button type="button" class="btn btn-danger-ghost btn-sm" data-srq-reject="${escapeHtml(rq.id)}">Reject</button>
                                            ` : `<button type="button" class="btn btn-secondary btn-sm" data-srq-send-fee="${escapeHtml(rq.id)}">${icon('mail', 14)} Resend PDF</button>`}
                                        </div>
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="5">No fee balance PDF requests yet. You can also send a Fee Balance PDF directly from the table below.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-filter-pills">
                        ${['all', 'cleared', 'pending', 'hold'].map((st) => `
                            <button type="button" class="filter-pill ${this.clearanceFilter === st ? 'active' : ''}" data-clr-filter="${st}">${formatStatusLabel(st)}</button>
                        `).join('')}
                    </div>
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Reg. No.</th>
                                <th>Student</th>
                                <th>Incoming Sem. Fee</th>
                                <th>Verified Paid (% / 50% Min)</th>
                                <th>Balance (KES)</th>
                                <th>Clearance Status</th>
                                <th class="col-actions">Finance Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtered.map((s) => {
                                const clr = s.clearance || {};
                                const st = clr.status || 'pending';
                                const pct = Number(clr.verifiedPercent || 0);
                                const min50 = Number(clr.requiredMinimum50 || Math.ceil((clr.semesterFeeTarget || s.fees?.totalBilled || 0) * 0.5));
                                const badgeClass = st === 'cleared' ? 'status-pill-verified' : (st === 'hold' ? 'status-pill-rejected' : 'status-pill-pending');
                                const badgeLabel = st === 'cleared'
                                    ? (clr.meets50Percent ? `Cleared (${pct}%)` : 'Cleared (Override)')
                                    : (st === 'hold' ? 'Financial Hold' : `Pending (${pct}% < 50%)`);
                                return `
                                    <tr>
                                        <td><code>${escapeHtml(s.profile?.studentId || s.uid.slice(0, 8))}</code></td>
                                        <td>
                                            <div class="td-stack">
                                                <span class="td-primary">${escapeHtml(s.profile?.name || 'Student')}</span>
                                                <span class="td-meta">${escapeHtml(s.profile?.program || '')}</span>
                                            </div>
                                        </td>
                                        <td>${escapeHtml(formatKES(clr.semesterFeeTarget || s.fees?.totalBilled || 0))}</td>
                                        <td>
                                            <div class="td-stack">
                                                <strong>${escapeHtml(formatKES(s.fees?.totalPaid || 0))} (${pct}%)</strong>
                                                <span class="td-meta">50% min: ${escapeHtml(formatKES(min50))}${Number(s.fees?.pendingTotal) > 0 ? ` · ${escapeHtml(formatKES(s.fees.pendingTotal))} pending` : ''}</span>
                                            </div>
                                        </td>
                                        <td><strong>${escapeHtml(formatKES(s.fees?.balance || 0))}</strong></td>
                                        <td>
                                            <div class="td-stack">
                                                <span class="${badgeClass}">${escapeHtml(badgeLabel)}</span>
                                                ${clr.note ? `<span class="td-meta">${escapeHtml(clr.note)}</span>` : ''}
                                            </div>
                                        </td>
                                        <td class="col-actions">
                                            <div class="admin-row-actions">
                                                <button type="button" class="btn btn-secondary btn-sm" data-direct-fee-pdf="${escapeHtml(s.uid)}" title="Email Fee Balance Breakdown PDF to student's registered email">${icon('mail', 14)} Balance PDF</button>
                                                ${st !== 'cleared' ? `<button type="button" class="btn btn-primary btn-sm" data-clr-set="cleared" data-uid="${escapeHtml(s.uid)}">Clear Student</button>` : ''}
                                                ${st === 'cleared' && !clr.meets50Percent ? `<button type="button" class="btn btn-secondary btn-sm" data-clr-set="pending" data-uid="${escapeHtml(s.uid)}">Revoke</button>` : ''}
                                                ${st !== 'hold' ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-clr-set="hold" data-uid="${escapeHtml(s.uid)}">Place Hold</button>` : ''}
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('') || '<tr><td colspan="7">No students match this filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        container.querySelectorAll('[data-clr-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.clearanceFilter = btn.dataset.clrFilter;
                this.renderClearanceTab(container);
            });
        });

        container.querySelectorAll('[data-srq-send-fee]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const note = prompt('Optional message to include in the Fee Balance email:', '') ?? null;
                if (note === null) return;
                btn.disabled = true;
                try {
                    const res = await requestsService.sendFeeStatementForRequest(btn.dataset.srqSendFee, { note });
                    showToast(res.message || 'Fee Balance PDF processed!', res.emailResult?.sent ? 'success' : 'info', 4500);
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not send fee balance PDF', 'error');
                    btn.disabled = false;
                }
            });
        });

        container.querySelectorAll('[data-direct-fee-pdf]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const note = prompt('Optional message to include in the Fee Balance email:', '') ?? null;
                if (note === null) return;
                btn.disabled = true;
                try {
                    const res = await requestsService.sendDirectFeeStatement(btn.dataset.directFeePdf, { note });
                    showToast(res.message || 'Fee Balance PDF sent!', res.emailResult?.sent ? 'success' : 'info', 4500);
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not send fee balance PDF', 'error');
                    btn.disabled = false;
                }
            });
        });

        container.querySelectorAll('[data-srq-reject]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const reason = prompt('Optional reason for rejecting this request:');
                if (reason === null) return;
                try {
                    await requestsService.rejectRequest(btn.dataset.srqReject, reason);
                    showToast('Request rejected', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not reject request', 'error');
                }
            });
        });

        container.querySelectorAll('[data-clr-set]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const { uid, clrSet } = btn.dataset;
                const promptMsg = clrSet === 'hold'
                    ? 'Reason for placing Financial Hold:'
                    : (clrSet === 'cleared' ? 'Clearance note (e.g. Approved 3-installment payment plan):' : 'Reason for resetting clearance:');
                const note = prompt(promptMsg, clrSet === 'cleared' ? 'Special clearance approved by Student Finance' : '');
                if (note === null) return;
                try {
                    await adminService.updateStudentClearance(uid, { status: clrSet, note });
                    showToast(`Clearance updated to ${formatStatusLabel(clrSet)}`, 'success');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not update clearance', 'error');
                }
            });
        });
    }

    openShareCredentialsModal(reg) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;

        const emailData = reg.shareableEmail || {
            to: reg.personalEmail,
            subject: `Your Savannah Valley University Portal Login Credentials (${reg.schoolEmail})`,
            text: `Dear ${reg.fullName},\n\nUniversity Email: ${reg.schoolEmail}\nTemporary Password: ${reg.issuedPassword}\nPortal: ${window.location.origin}/#login`
        };
        const isSent = reg.emailDeliveryStatus === 'sent';

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true">
                    <div class="admin-modal-head">
                        <h3>ICT Portal Credentials</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <p class="portal-subtitle" style="margin-bottom:0.75rem;">
                        Recipient personal email: <strong>${escapeHtml(reg.personalEmail)}</strong> (${escapeHtml(ROLE_NAMES[reg.role] || formatStatusLabel(reg.role))})
                    </p>
                    <div class="secret-rows">
                        <div class="secret-row">
                            <span class="secret-label">Issued School Email</span>
                            <code class="secret-value">${escapeHtml(reg.schoolEmail)}</code>
                            <button type="button" class="btn btn-secondary btn-sm" data-copy="${escapeHtml(reg.schoolEmail)}">Copy</button>
                        </div>
                        <div class="secret-row">
                            <span class="secret-label">Temporary Password</span>
                            <code class="secret-value">${escapeHtml(reg.issuedPassword)}</code>
                            <button type="button" class="btn btn-secondary btn-sm" data-copy="${escapeHtml(reg.issuedPassword)}">Copy</button>
                        </div>
                    </div>
                    <textarea class="cred-share-preview" rows="6" readonly>${escapeHtml(emailData.text)}</textarea>
                    <div class="cred-share-actions">
                        <button type="button" class="btn btn-secondary btn-sm" id="copyWelcomeMsgBtn">Copy Message</button>
                        ${this.smtpConfigured
                            ? `<button type="button" class="btn btn-primary btn-sm" id="sendDirectEmailBtn">${icon('mail', 15)} ${isSent ? 'Resend Credentials Email' : 'Send Email Now'}</button>`
                            : `<button type="button" class="btn btn-primary btn-sm" id="openSmtpFromShareBtn">${icon('mail', 15)} Configure System Email to Send</button>`}
                    </div>
                </div>
            </div>
        `;

        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => {
            if (e.target.id === 'userModalBackdrop') close();
        });
        root.querySelectorAll('[data-copy]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(btn.dataset.copy);
                    showToast('Copied', 'success', 1500);
                } catch {
                    showToast('Copy failed — select manually', 'error');
                }
            });
        });
        document.getElementById('copyWelcomeMsgBtn')?.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(emailData.text);
                showToast('Message copied', 'success', 1600);
            } catch {
                showToast('Copy failed', 'error');
            }
        });
        document.getElementById('openSmtpFromShareBtn')?.addEventListener('click', () => this.openEmailSettingsModal(reg));
        document.getElementById('sendDirectEmailBtn')?.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            btn.disabled = true;
            btn.textContent = 'Sending...';
            try {
                const res = await adminService.resendRegistrationEmail(reg.id);
                const ok = Boolean(res.emailResult?.sent);
                showToast(res.message || (ok ? 'Email sent!' : 'Failed'), ok ? 'success' : 'error', 4000);
                await this.refreshAll();
                if (res.registration) this.openShareCredentialsModal(res.registration);
            } catch (err) {
                showToast(err.message || 'Could not send email', 'error');
                btn.disabled = false;
            }
        });
    }

    async openEmailSettingsModal(returnToReg = null) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;

        let current = {
            configured: this.smtpConfigured,
            host: 'smtp.gmail.com',
            port: 587,
            user: '',
            from: 'Savannah Valley University <admissions@svu.ac.ke>'
        };
        try {
            const res = await adminService.getEmailSettings();
            if (res.settings) current = { ...current, ...res.settings };
        } catch {
            // keep defaults
        }

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true">
                    <div class="admin-modal-head">
                        <h3>Configure System Email (SMTP)</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <p class="portal-subtitle" style="margin-bottom:0.9rem;">
                        Connect your Gmail or school sender account once. Registrar Admission Letters and ICT Login Emails will both send directly from the system.
                    </p>
                    <form id="smtpSettingsForm" class="admin-form-grid">
                        <div class="form-group">
                            <label class="form-label" for="smtpHost">SMTP Host</label>
                            <input id="smtpHost" class="form-input" required value="${escapeHtml(current.host || 'smtp.gmail.com')}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="smtpPort">SMTP Port</label>
                            <input id="smtpPort" class="form-input" type="number" required value="${escapeHtml(String(current.port || 587))}">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="smtpUser">Sender Email Account</label>
                            <input id="smtpUser" class="form-input" type="email" required placeholder="your-account@gmail.com" value="${escapeHtml(current.user || '')}">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="smtpPass">${current.configured ? 'App Password (leave blank to keep current)' : 'SMTP / Gmail App Password'}</label>
                            <div class="password-input-wrap">
                                <input id="smtpPass" class="form-input" type="password" ${current.configured ? '' : 'required'} placeholder="16-character App Password" autocomplete="new-password">
                                <button type="button" class="password-toggle-btn" id="toggleSmtpPass" aria-label="Show password">${icon('eye', 18)}</button>
                            </div>
                            <small class="form-hint">Create a 16-character Google App Password at <code>myaccount.google.com/apppasswords</code>.</small>
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="smtpFrom">Default Sender Label</label>
                            <input id="smtpFrom" class="form-input" value="${escapeHtml(current.from || '')}">
                        </div>
                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelSmtpBtn">Cancel</button>
                            <button type="submit" class="btn btn-primary" id="saveSmtpBtn">${icon('check', 16)} Save &amp; Verify Connection</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('cancelSmtpBtn')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => {
            if (e.target.id === 'userModalBackdrop') close();
        });
        document.getElementById('toggleSmtpPass')?.addEventListener('click', (e) => {
            const input = document.getElementById('smtpPass');
            if (!input) return;
            const show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            e.currentTarget.innerHTML = show ? icon('eyeOff', 18) : icon('eye', 18);
        });
        document.getElementById('smtpSettingsForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('saveSmtpBtn');
            if (btn) {
                btn.disabled = true;
                btn.textContent = 'Verifying...';
            }
            try {
                const res = await adminService.saveEmailSettings({
                    host: document.getElementById('smtpHost').value.trim(),
                    port: Number(document.getElementById('smtpPort').value) || 587,
                    user: document.getElementById('smtpUser').value.trim(),
                    pass: document.getElementById('smtpPass').value.trim(),
                    from: document.getElementById('smtpFrom').value.trim()
                });
                this.smtpConfigured = true;
                showToast(res.message || 'System email connected!', 'success', 4000);
                await this.refreshAll();
                if (returnToReg) {
                    const updatedReg = this.registrations.find((r) => r.id === returnToReg.id) || returnToReg;
                    this.openShareCredentialsModal(updatedReg);
                } else {
                    close();
                }
            } catch (err) {
                showToast(err.message || 'Could not verify SMTP', 'error', 5000);
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = `${icon('check', 16)} Save &amp; Verify Connection`;
                }
            }
        });
    }

    /* ---- ICT & SUPER ADMIN: USERS & ACCESS ---- */
    renderUsersTab(container) {
        if (this.usersError) {
            container.innerHTML = `<div class="portal-card"><p class="portal-subtitle">${escapeHtml(this.usersError)}</p></div>`;
            return;
        }
        const me = authService.getCurrentUser()?.uid;
        const q = this.userSearch.toLowerCase();
        const roleChoices = this.role === 'admin'
            ? ['student', 'faculty', 'staff', 'registrar', 'finance', 'ict', 'admin']
            : ['student', 'faculty', 'staff', 'registrar', 'finance', 'ict'];

        const filtered = this.users.filter((u) => {
            const roleOk = this.userRoleFilter === 'all' || u.role === this.userRoleFilter;
            const textOk = `${u.displayName} ${u.email} ${u.role}`.toLowerCase().includes(q);
            return roleOk && textOk;
        });

        container.innerHTML = `
            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-search-wrap">
                        ${icon('search', 16)}
                        <input type="text" id="adminUserSearch" class="form-input" placeholder="Search name, email or role..." value="${escapeHtml(this.userSearch)}">
                    </div>
                    <div class="admin-filter-pills">
                        ${['all', 'admin', 'registrar', 'finance', 'ict', 'faculty', 'staff', 'student'].map((r) => `
                            <button type="button" class="filter-pill ${this.userRoleFilter === r ? 'active' : ''}" data-user-filter="${r}">
                                ${r === 'all' ? 'All' : ROLE_NAMES[r]}
                            </button>
                        `).join('')}
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" id="createUserBtn">${icon('plus', 15)} Create Account</button>
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr><th>Account</th><th>Role</th><th>Status</th><th>Last sign-in</th><th class="col-actions">Actions</th></tr>
                        </thead>
                        <tbody>
                            ${filtered.map((u) => {
                                const protectedAdmin = u.role === 'admin' && this.role !== 'admin';
                                return `
                                    <tr>
                                        <td>
                                            <div class="td-stack">
                                                <span class="td-primary">${escapeHtml(u.displayName || '(no name)')}</span>
                                                <span class="td-meta">${escapeHtml(u.email)}</span>
                                            </div>
                                        </td>
                                        <td>
                                            <select class="form-input ticket-status-select" data-user-role="${escapeHtml(u.uid)}" ${u.uid === me || protectedAdmin ? 'disabled' : ''} aria-label="Role">
                                                ${(u.role === 'admin' ? ['admin'] : roleChoices).map((r) => `<option value="${r}" ${u.role === r ? 'selected' : ''}>${ROLE_NAMES[r]}</option>`).join('')}
                                            </select>
                                        </td>
                                        <td><span class="${u.disabled ? 'status-pill-rejected' : 'status-pill-verified'}">${u.disabled ? 'Disabled' : 'Active'}</span></td>
                                        <td>${escapeHtml(u.lastSignIn ? u.lastSignIn.slice(0, 22) : 'Never')}</td>
                                        <td class="col-actions">
                                            <div class="admin-row-actions">
                                                ${protectedAdmin ? '<span class="td-meta">Protected</span>' : `
                                                    <button type="button" class="btn btn-secondary btn-sm" data-user-action="password" data-uid="${escapeHtml(u.uid)}">Issue password</button>
                                                    <button type="button" class="btn btn-secondary btn-sm" data-user-action="link" data-uid="${escapeHtml(u.uid)}">Reset link</button>
                                                    ${u.uid === me ? '' : `
                                                        <button type="button" class="btn btn-secondary btn-sm" data-user-action="toggle" data-uid="${escapeHtml(u.uid)}">${u.disabled ? 'Enable' : 'Disable'}</button>
                                                        <button type="button" class="btn btn-danger-ghost btn-sm" data-user-action="delete" data-uid="${escapeHtml(u.uid)}">${icon('trash', 14)}</button>
                                                    `}
                                                `}
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join('') || '<tr><td colspan="5">No accounts match your filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('adminUserSearch')?.addEventListener('input', (e) => {
            this.userSearch = e.target.value;
            this.renderUsersTab(container);
            const field = document.getElementById('adminUserSearch');
            field?.focus();
            field?.setSelectionRange(field.value.length, field.value.length);
        });
        container.querySelectorAll('[data-user-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.userRoleFilter = btn.dataset.userFilter;
                this.renderUsersTab(container);
            });
        });
        document.getElementById('createUserBtn')?.addEventListener('click', () => this.openCreateUserModal());
        container.querySelectorAll('[data-user-role]').forEach((sel) => {
            sel.addEventListener('change', async () => {
                const user = this.users.find((u) => u.uid === sel.dataset.userRole);
                if (!user) return;
                if (!confirm(`Change ${user.email} to ${ROLE_NAMES[sel.value]}?`)) {
                    sel.value = user.role;
                    return;
                }
                try {
                    await adminService.updateUser(user.uid, { role: sel.value });
                    showToast(`${user.email} is now ${ROLE_NAMES[sel.value]}`, 'success');
                } catch (err) {
                    showToast(err.message || 'Could not change role', 'error');
                }
                await this.refreshAll();
            });
        });
        container.querySelectorAll('[data-user-action]').forEach((btn) => {
            btn.addEventListener('click', () => this.handleUserAction(btn.dataset.userAction, btn.dataset.uid));
        });
    }

    async handleUserAction(action, uid) {
        const user = this.users.find((u) => u.uid === uid);
        if (!user) return;
        try {
            if (action === 'password') {
                this.openPasswordModal(user);
            } else if (action === 'link') {
                const res = await adminService.createResetLink(uid);
                this.showSecretModal('Password reset link', [{ label: 'Reset link (single use)', value: res.link }], `Share only with ${user.email}.`);
            } else if (action === 'toggle') {
                await adminService.updateUser(uid, { disabled: !user.disabled });
                showToast(`${user.email} ${user.disabled ? 'enabled' : 'disabled'}`, 'success');
                await this.refreshAll();
            } else if (action === 'delete') {
                if (!confirm(`Permanently delete ${user.email}?`)) return;
                await adminService.deleteUser(uid);
                showToast('Account deleted', 'info');
                await this.refreshAll();
            }
        } catch (err) {
            showToast(err.message || 'Action failed', 'error');
        }
    }

    openCreateUserModal() {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        const roleOptions = this.role === 'admin'
            ? ['registrar', 'finance', 'ict', 'faculty', 'staff', 'student', 'admin']
            : ['registrar', 'finance', 'ict', 'faculty', 'staff', 'student'];

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true">
                    <div class="admin-modal-head">
                        <h3>Create Account</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <form id="createUserForm" class="admin-form-grid">
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="cuName">Full name</label>
                            <input id="cuName" class="form-input" required minlength="2">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="cuRole">Role / Office</label>
                            <select id="cuRole" class="form-input">
                                ${roleOptions.map((r) => `<option value="${r}">${ROLE_NAMES[r]}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="cuDept">Department (optional)</label>
                            <input id="cuDept" class="form-input">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="cuEmail">University Email</label>
                            <input id="cuEmail" class="form-input" type="email" required placeholder="registrar@${escapeHtml(STAFF_EMAIL_DOMAIN)}">
                            <small class="form-hint">Staff, faculty, registrar, finance, ICT &amp; admin accounts must end in @${escapeHtml(STAFF_EMAIL_DOMAIN)}.</small>
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="cuPassword">Password (optional)</label>
                            <input id="cuPassword" class="form-input" type="text" minlength="8" placeholder="Leave blank to generate one" autocomplete="off">
                        </div>
                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelUserModal">Cancel</button>
                            <button type="submit" class="btn btn-primary">${icon('check', 16)} Create Account</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('cancelUserModal')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => {
            if (e.target.id === 'userModalBackdrop') close();
        });
        document.getElementById('createUserForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const res = await adminService.createUser({
                    displayName: document.getElementById('cuName').value.trim(),
                    role: document.getElementById('cuRole').value,
                    department: document.getElementById('cuDept').value.trim(),
                    email: document.getElementById('cuEmail').value.trim(),
                    password: document.getElementById('cuPassword').value.trim()
                });
                close();
                this.showSecretModal('Account created', [
                    { label: 'Email', value: res.user.email },
                    { label: 'Temporary password', value: res.temporaryPassword }
                ], 'Share securely. Shown only once.');
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not create account', 'error');
            }
        });
    }

    openPasswordModal(user) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true">
                    <div class="admin-modal-head">
                        <h3>Issue new password</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <p class="portal-subtitle" style="margin-bottom:1rem;">For <strong>${escapeHtml(user.email)}</strong>. Active sessions will be signed out.</p>
                    <form id="issuePasswordForm" class="admin-form-grid">
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="ipPassword">New password (optional)</label>
                            <input id="ipPassword" class="form-input" type="text" minlength="8" placeholder="Leave blank to generate one" autocomplete="off">
                        </div>
                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelUserModal">Cancel</button>
                            <button type="submit" class="btn btn-primary">${icon('check', 16)} Issue password</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('cancelUserModal')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => {
            if (e.target.id === 'userModalBackdrop') close();
        });
        document.getElementById('issuePasswordForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const res = await adminService.issuePassword(user.uid, document.getElementById('ipPassword').value.trim());
                close();
                const emailNote = res.emailResult?.sent
                    ? `Emailed automatically to ${res.emailSentTo}.`
                    : (res.emailSentTo ? `Password updated. (Email not sent: ${res.emailResult?.reason || 'SMTP unavailable'})` : 'Shown only once.');
                this.showSecretModal('New password issued', [
                    { label: 'Email', value: user.email },
                    { label: 'New password', value: res.temporaryPassword },
                    ...(res.emailSentTo ? [{ label: 'Personal Email Delivery', value: res.emailResult?.sent ? `Sent to ${res.emailSentTo}` : `Not sent (${res.emailSentTo})` }] : [])
                ], emailNote);
            } catch (err) {
                showToast(err.message || 'Could not issue password', 'error');
            }
        });
    }

    showSecretModal(title, rows, note) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true">
                    <div class="admin-modal-head">
                        <h3>${escapeHtml(title)}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <div class="secret-rows">
                        ${rows.map((r) => `
                            <div class="secret-row">
                                <span class="secret-label">${escapeHtml(r.label)}</span>
                                <code class="secret-value">${escapeHtml(r.value)}</code>
                                <button type="button" class="btn btn-secondary btn-sm" data-copy="${escapeHtml(r.value)}">Copy</button>
                            </div>
                        `).join('')}
                    </div>
                    <p class="portal-subtitle" style="margin-top:1rem;">${escapeHtml(note)}</p>
                    <div class="admin-form-actions"><button type="button" class="btn btn-primary" id="doneUserModal">Done</button></div>
                </div>
            </div>
        `;
        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('doneUserModal')?.addEventListener('click', close);
        root.querySelectorAll('[data-copy]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(btn.dataset.copy);
                    showToast('Copied', 'success', 1500);
                } catch {
                    showToast('Copy failed', 'error');
                }
            });
        });
    }

    async handlePrintAllCoursesSheet() {
        try {
            const res = await catalogService.getAllCourses({});
            printFullCoursesSheet({
                courses: res.courses || [],
                schools: res.schools || this.schools,
                filterLabel: `All ${res.totalSchools || this.schools.length} Schools & ${res.totalMajors || this.majors.length} Majors`
            });
        } catch (err) {
            showToast(err.message || 'Could not load master courses sheet.', 'error');
        }
    }

    async handleExportAllCoursesCsv() {
        try {
            await catalogService.downloadCoursesExcel({});
            showToast('Branded master courses Excel workbook (.xlsx) downloaded.', 'success');
        } catch (err) {
            showToast(err.message || 'Could not export courses Excel workbook.', 'error');
        }
    }

    /* ---- SCHEDULE & CLASH HELPERS ---- */
    parseMins(timeStr) {
        if (!timeStr || !String(timeStr).includes(':')) return 0;
        const [h, m] = String(timeStr).split(':').map(Number);
        return (h || 0) * 60 + (m || 0);
    }

    findTimeOverlapDays(a, b) {
        const dA = Array.isArray(a.days) ? a.days : [];
        const dB = Array.isArray(b.days) ? b.days : [];
        const shared = dA.filter((d) => dB.includes(d));
        if (!shared.length) return null;
        return this.parseMins(a.startTime) < this.parseMins(b.endTime) && this.parseMins(b.startTime) < this.parseMins(a.endTime)
            ? shared
            : null;
    }

    detectAllClashes(coursesList = this.courses) {
        const clashes = [];
        for (let i = 0; i < coursesList.length; i += 1) {
            for (let j = i + 1; j < coursesList.length; j += 1) {
                const a = coursesList[i];
                const b = coursesList[j];
                if (String(a.semester || '').toLowerCase() !== String(b.semester || '').toLowerCase()) continue;
                const overlap = this.findTimeOverlapDays(a, b);
                if (!overlap) continue;
                const sameRoom = (a.roomId && b.roomId && a.roomId === b.roomId) ||
                    (a.room && b.room && a.room.trim().toLowerCase() === b.room.trim().toLowerCase());
                if (sameRoom) clashes.push({ type: 'Room', a, b, days: overlap, detail: a.room || b.room });
                const sameLec = (a.lecturerId && b.lecturerId && a.lecturerId === b.lecturerId) ||
                    (a.lecturer && b.lecturer && a.lecturer.trim().toLowerCase() === b.lecturer.trim().toLowerCase());
                if (sameLec) clashes.push({ type: 'Lecturer', a, b, days: overlap, detail: a.lecturer || b.lecturer });
            }
        }
        return clashes;
    }

    /* ---- REGISTRAR: CLASSROOMS, FACULTY/ADJUNCT ROSTER & TIMETABLE MATRIX ---- */
    renderResourcesTab(container) {
        const totalSeats = this.lectureRooms.reduce((sum, r) => sum + (Number(r.capacity) || 0), 0);
        const facultyCount = this.lecturers.filter((l) => l.employmentType !== 'adjunct').length;
        const adjunctCount = this.lecturers.filter((l) => l.employmentType === 'adjunct').length;
        const allClashes = this.detectAllClashes(this.courses);

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card">
                    <span class="kpi-label">Classrooms &amp; Labs</span>
                    <strong class="kpi-value">${this.lectureRooms.length}</strong>
                    <span class="kpi-meta">${totalSeats} seats &middot; Max 45 students / class</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Full-Time Faculty</span>
                    <strong class="kpi-value">${facultyCount}</strong>
                    <span class="kpi-meta">Max 4 courses / term default</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Adjunct Lecturers</span>
                    <strong class="kpi-value">${adjunctCount}</strong>
                    <span class="kpi-meta">Visiting / part-time (max 2 / term)</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Timetable Clashes</span>
                    <strong class="kpi-value" style="color:${allClashes.length === 0 ? '#059669' : '#dc2626'};">${allClashes.length}</strong>
                    <span class="kpi-meta">${allClashes.length === 0 ? 'All rooms &amp; lecturers clash-free' : 'Needs schedule adjustment'}</span>
                </div>
            </div>

            <div class="admin-toolbar" style="margin-bottom:1rem;">
                <div class="admin-filter-pills">
                    <button type="button" class="filter-pill ${this.resourcesSubTab !== 'timetable' ? 'active' : ''}" data-res-sub="rooms">Classrooms by School (${this.lectureRooms.length})</button>
                    <button type="button" class="filter-pill ${this.resourcesSubTab === 'timetable' ? 'active' : ''}" data-res-sub="timetable">Weekly Timetable &amp; Clash Audit</button>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" id="jumpFacultyRosterBtn">${icon('users', 14)} View Faculty &amp; Adjunct Directory (${this.lecturers.length})</button>
            </div>

            <div id="resourcesSubBody"></div>
        `;

        document.getElementById('jumpFacultyRosterBtn')?.addEventListener('click', () => this.setTab('facultyRoster'));
        container.querySelectorAll('[data-res-sub]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.resourcesSubTab = btn.dataset.resSub;
                this.renderResourcesTab(container);
            });
        });

        const sub = document.getElementById('resourcesSubBody');
        if (!sub) return;
        if (this.resourcesSubTab === 'timetable') this.renderTimetableSubTab(sub, allClashes);
        else this.renderRoomsSubTab(sub);
    }

    renderRoomsSubTab(container) {
        const schoolCards = this.schools.map((s) => {
            const sRooms = this.lectureRooms.filter((r) => r.schoolId === s.id);
            const seats = sRooms.reduce((sum, r) => sum + (Number(r.capacity) || 0), 0);
            const sCourses = this.courses.filter((c) => c.schoolId === s.id || sRooms.some((r) => r.id === c.roomId));
            return `
                <article class="school-fee-card is-configured">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span class="prog-school-code" style="margin:0;">${escapeHtml(s.code)}</span>
                        <span class="status-pill-verified">${sRooms.length} Room${sRooms.length === 1 ? '' : 's'}</span>
                    </div>
                    <h4>${escapeHtml(s.name)}</h4>
                    <div class="fee-big">${seats} <small style="font-size:0.74rem;font-weight:600;color:var(--color-text-secondary);">seats total</small></div>
                    <small class="muted-cell">${sCourses.length} scheduled class${sCourses.length === 1 ? '' : 'es'}</small>
                    <div class="admin-row-actions" style="margin-top:0.25rem;">
                        <button type="button" class="btn btn-secondary btn-sm" data-add-room-school="${escapeHtml(s.id)}">${icon('plus', 14)} Add Room</button>
                    </div>
                </article>
            `;
        }).join('');

        const filtered = this.lectureRooms.filter((r) => this.roomSchoolFilter === 'all' || r.schoolId === this.roomSchoolFilter);

        container.innerHTML = `
            <div class="school-fee-grid">${schoolCards}</div>

            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${this.roomSchoolFilter === 'all' ? 'active' : ''}" data-rm-filter="all">All Schools</button>
                        ${this.schools.map((s) => `<button type="button" class="filter-pill ${this.roomSchoolFilter === s.id ? 'active' : ''}" data-rm-filter="${escapeHtml(s.id)}">${escapeHtml(s.code)}</button>`).join('')}
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" id="addRoomBtn">${icon('plus', 15)} Add Classroom / Lab</button>
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Code &amp; Name</th><th>School</th><th>Type</th><th>Building</th><th>Capacity</th><th>Scheduled</th><th class="col-actions">Actions</th></tr></thead>
                        <tbody>
                            ${filtered.map((r) => {
                                const school = this.schools.find((s) => s.id === r.schoolId);
                                const scheduled = this.courses.filter((c) => c.roomId === r.id || (c.room && c.room.toLowerCase() === r.name.toLowerCase())).length;
                                return `
                                    <tr>
                                        <td><div class="td-stack"><span class="td-primary">${escapeHtml(r.name)}</span><span class="td-meta"><code>${escapeHtml(r.code)}</code></span></div></td>
                                        <td>${escapeHtml(school?.code || r.schoolId)}</td>
                                        <td><span class="ticket-cat">${escapeHtml(r.type)}</span></td>
                                        <td>${escapeHtml(r.building || '—')}</td>
                                        <td><strong>${escapeHtml(String(r.capacity))} seats</strong></td>
                                        <td>${scheduled} class${scheduled === 1 ? '' : 'es'}</td>
                                        <td class="col-actions"><div class="admin-row-actions">
                                            <button type="button" class="btn btn-secondary btn-sm" data-rm-edit="${escapeHtml(r.id)}">Edit</button>
                                            <button type="button" class="btn btn-danger-ghost btn-sm" data-rm-del="${escapeHtml(r.id)}">${icon('trash', 14)}</button>
                                        </div></td>
                                    </tr>
                                `;
                            }).join('') || '<tr><td colspan="7">No rooms match this filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        container.querySelectorAll('[data-rm-filter]').forEach((btn) => {
            btn.addEventListener('click', () => { this.roomSchoolFilter = btn.dataset.rmFilter; this.renderRoomsSubTab(container); });
        });
        document.getElementById('addRoomBtn')?.addEventListener('click', () => this.openRoomModal(null, this.roomSchoolFilter !== 'all' ? this.roomSchoolFilter : null));
        container.querySelectorAll('[data-add-room-school]').forEach((btn) => {
            btn.addEventListener('click', () => this.openRoomModal(null, btn.dataset.addRoomSchool));
        });
        container.querySelectorAll('[data-rm-edit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const room = this.lectureRooms.find((r) => r.id === btn.dataset.rmEdit);
                if (room) this.openRoomModal(room);
            });
        });
        container.querySelectorAll('[data-rm-del]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const room = this.lectureRooms.find((r) => r.id === btn.dataset.rmDel);
                if (!room || !confirm(`Delete classroom "${room.name}"?`)) return;
                try {
                    await adminService.deleteLectureRoom(room.id);
                    showToast('Classroom deleted', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not delete room', 'error');
                }
            });
        });
    }

    /* ---- REGISTRAR: DEDICATED FACULTY & ADJUNCT LECTURERS DIRECTORY ---- */
    renderFacultyRosterTab(container) {
        const facultyCount = this.lecturers.filter((l) => l.employmentType !== 'adjunct').length;
        const adjunctCount = this.lecturers.filter((l) => l.employmentType === 'adjunct').length;
        const q = (this.lecSearch || '').toLowerCase();

        const schoolCards = this.schools.map((s) => {
            const members = this.lecturers.filter((l) => String(l.schoolId || '').toLowerCase() === String(s.id || '').toLowerCase());
            const sFac = members.filter((m) => m.employmentType !== 'adjunct').length;
            const sAdj = members.filter((m) => m.employmentType === 'adjunct').length;
            const isSelected = this.lecSchoolFilter === s.id;
            return `
                <article class="school-fee-card ${isSelected ? 'is-configured' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span class="prog-school-code" style="margin:0;">${escapeHtml(s.code)}</span>
                        <span class="status-pill-verified">${members.length} Total</span>
                    </div>
                    <h4>${escapeHtml(s.name)}</h4>
                    <small class="muted-cell"><strong>${sFac}</strong> Full-Time Faculty &middot; <strong>${sAdj}</strong> Adjunct</small>
                    <div class="admin-row-actions" style="margin-top:0.35rem;">
                        <button type="button" class="btn btn-secondary btn-sm" data-lec-sch-card="${escapeHtml(s.id)}">View School</button>
                        <button type="button" class="btn btn-primary btn-sm" data-add-lec-school="${escapeHtml(s.id)}">${icon('plus', 13)} Add</button>
                    </div>
                </article>
            `;
        }).join('');

        const filtered = this.lecturers.filter((l) => {
            const schoolOk = this.lecSchoolFilter === 'all' || String(l.schoolId || '').toLowerCase() === String(this.lecSchoolFilter || '').toLowerCase();
            const typeOk = this.lecTypeFilter === 'all' || l.employmentType === this.lecTypeFilter;
            const textOk = !q || `${l.name} ${l.title} ${l.email} ${l.specialization}`.toLowerCase().includes(q);
            return schoolOk && typeOk && textOk;
        });

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card">
                    <span class="kpi-label">Total Academic Staff</span>
                    <strong class="kpi-value">${this.lecturers.length}</strong>
                    <span class="kpi-meta">Official university roster</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Full-Time Faculty</span>
                    <strong class="kpi-value">${facultyCount}</strong>
                    <span class="kpi-meta">Default load: 4 courses / term</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Adjunct Lecturers</span>
                    <strong class="kpi-value">${adjunctCount}</strong>
                    <span class="kpi-meta">Part-time / visiting (2 / term)</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Schools Covered</span>
                    <strong class="kpi-value">${this.schools.length}</strong>
                    <span class="kpi-meta">SST, SBE, SHSS, SNHS &amp; SEAS</span>
                </div>
            </div>

            <div class="school-fee-grid">${schoolCards}</div>

            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-search-wrap">
                        ${icon('search', 16)}
                        <input type="text" id="lecSearchInput" class="form-input" placeholder="Search lecturer, title, email, specialization..." value="${escapeHtml(this.lecSearch || '')}">
                    </div>
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${this.lecSchoolFilter === 'all' ? 'active' : ''}" data-lec-sch="all">All Schools</button>
                        ${this.schools.map((s) => `<button type="button" class="filter-pill ${this.lecSchoolFilter === s.id ? 'active' : ''}" data-lec-sch="${escapeHtml(s.id)}">${escapeHtml(s.code)}</button>`).join('')}
                    </div>
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${this.lecTypeFilter === 'all' ? 'active' : ''}" data-lec-type="all">All</button>
                        <button type="button" class="filter-pill ${this.lecTypeFilter === 'faculty' ? 'active' : ''}" data-lec-type="faculty">Full-Time Faculty</button>
                        <button type="button" class="filter-pill ${this.lecTypeFilter === 'adjunct' ? 'active' : ''}" data-lec-type="adjunct">Adjunct</button>
                    </div>
                    <div class="admin-row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" id="exportFacultyExcelBtn">${icon('download', 14)} Export Excel (.xlsx)</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="printFacultyDirBtn">${icon('printer', 14)} Print Directory (A4)</button>
                        <button type="button" class="btn btn-primary btn-sm" id="addLecturerBtn">${icon('plus', 15)} Register Lecturer</button>
                    </div>
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Staff No.</th><th>Lecturer</th><th>School</th><th>Appointment</th><th>Portal Login</th><th>Course Load</th><th class="col-actions">Actions</th></tr></thead>
                        <tbody>
                            ${filtered.map((l) => {
                                const school = this.schools.find((s) => s.id === l.schoolId);
                                const assigned = this.courses.filter((c) => c.lecturerId === l.id || (c.lecturer && c.lecturer.toLowerCase() === l.name.toLowerCase()));
                                const isAdjunct = l.employmentType === 'adjunct';
                                return `
                                    <tr>
                                        <td><code>${escapeHtml(l.staffNumber || 'Pending')}</code></td>
                                        <td><div class="td-stack"><span class="td-primary">${escapeHtml(l.name)}</span><span class="td-meta">${escapeHtml(l.title || '')}${l.email ? ` &middot; ${escapeHtml(l.email)}` : ''}</span><span class="td-meta">${escapeHtml(l.specialization || '')}</span></div></td>
                                        <td>${escapeHtml(school?.code || l.schoolId)}</td>
                                        <td><span class="${isAdjunct ? 'status-pill-pending' : 'status-pill-verified'}">${isAdjunct ? 'Adjunct' : 'Full-Time'}</span></td>
                                        <td>
                                            ${l.accountProvisioned
                                                ? `<span class="status-pill-verified">Active</span>`
                                                : `<span class="status-pill-pending">Not Issued</span>`}
                                        </td>
                                        <td>
                                            <div class="td-stack">
                                                <strong>${assigned.length} / ${l.maxCoursesPerTerm || (isAdjunct ? 2 : 4)} classes</strong>
                                                ${assigned.length ? `<span class="td-meta">${escapeHtml(assigned.map((c) => c.code).join(', '))}</span>` : '<span class="td-meta">Unassigned</span>'}
                                            </div>
                                        </td>
                                        <td class="col-actions"><div class="admin-row-actions">
                                            <button type="button" class="btn btn-secondary btn-sm" data-lec-classes="${escapeHtml(l.id)}">Classes</button>
                                            <button type="button" class="btn ${l.accountProvisioned ? 'btn-secondary' : 'btn-primary'} btn-sm" data-lec-provision="${escapeHtml(l.id)}">${l.accountProvisioned ? 'Credentials' : 'Issue Login'}</button>
                                            <button type="button" class="btn btn-secondary btn-sm" data-lec-edit="${escapeHtml(l.id)}">Edit</button>
                                            <button type="button" class="btn btn-danger-ghost btn-sm" data-lec-del="${escapeHtml(l.id)}">${icon('trash', 14)}</button>
                                        </div></td>
                                    </tr>
                                `;
                            }).join('') || '<tr><td colspan="7">No lecturers match this filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('lecSearchInput')?.addEventListener('input', (e) => {
            this.lecSearch = e.target.value;
            this.renderFacultyRosterTab(container);
            const f = document.getElementById('lecSearchInput');
            f?.focus();
            f?.setSelectionRange(f.value.length, f.value.length);
        });
        container.querySelectorAll('[data-lec-sch-card]').forEach((btn) => {
            btn.addEventListener('click', () => { this.lecSchoolFilter = btn.dataset.lecSchCard; this.renderFacultyRosterTab(container); });
        });
        container.querySelectorAll('[data-add-lec-school]').forEach((btn) => {
            btn.addEventListener('click', () => this.openLecturerModal(null, btn.dataset.addLecSchool));
        });
        container.querySelectorAll('[data-lec-sch]').forEach((btn) => {
            btn.addEventListener('click', () => { this.lecSchoolFilter = btn.dataset.lecSch; this.renderFacultyRosterTab(container); });
        });
        container.querySelectorAll('[data-lec-type]').forEach((btn) => {
            btn.addEventListener('click', () => { this.lecTypeFilter = btn.dataset.lecType; this.renderFacultyRosterTab(container); });
        });
        document.getElementById('exportFacultyExcelBtn')?.addEventListener('click', async () => {
            try {
                await adminService.downloadFacultyDirectoryExcel({
                    schoolId: this.lecSchoolFilter,
                    employmentType: this.lecTypeFilter
                });
                showToast('Branded Faculty & Adjunct Directory (.xlsx) downloaded.', 'success');
            } catch (err) {
                showToast(err.message || 'Could not export Excel directory', 'error');
            }
        });
        document.getElementById('printFacultyDirBtn')?.addEventListener('click', () => {
            const schoolObj = this.lecSchoolFilter !== 'all' ? this.schools.find((s) => s.id === this.lecSchoolFilter) : null;
            const filterParts = [
                schoolObj ? `${schoolObj.name} (${schoolObj.code})` : 'All 5 Schools',
                this.lecTypeFilter === 'faculty' ? 'Full-Time Faculty Only' : (this.lecTypeFilter === 'adjunct' ? 'Adjunct Lecturers Only' : 'Faculty & Adjunct')
            ];
            printFacultyDirectory({
                schools: this.schools,
                lecturers: filtered,
                courses: this.courses,
                filterLabel: filterParts.join(' · ')
            });
        });
        document.getElementById('addLecturerBtn')?.addEventListener('click', () => this.openLecturerModal(null, this.lecSchoolFilter !== 'all' ? this.lecSchoolFilter : null));
        container.querySelectorAll('[data-lec-classes]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const lec = this.lecturers.find((l) => l.id === btn.dataset.lecClasses);
                if (lec) this.openAssignClassesModal(lec);
            });
        });
        container.querySelectorAll('[data-lec-provision]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const lec = this.lecturers.find((l) => l.id === btn.dataset.lecProvision);
                if (!lec) return;
                if (lec.accountProvisioned && lec.issuedPassword) {
                    const assigned = this.courses.filter((c) => c.lecturerId === lec.id || (c.lecturer && c.lecturer.toLowerCase() === lec.name.toLowerCase()));
                    this.showLecturerCredentialsModal(lec, {
                        staffNumber: lec.staffNumber,
                        schoolEmail: lec.email,
                        defaultPassword: lec.issuedPassword
                    }, assigned, { sent: lec.emailDeliveryStatus === 'sent' });
                    return;
                }
                const personalEmail = lec.personalEmail || prompt(`Optional: Enter ${lec.name}'s personal email to send their @svu.ac.ke credentials directly (leave blank to just view):`, '') || '';
                btn.disabled = true;
                try {
                    const res = await adminService.provisionLecturerAccount(lec.id, { personalEmail: personalEmail.trim() });
                    showToast(res.message || 'Portal login activated!', 'success', 4500);
                    await this.refreshAll();
                    this.showLecturerCredentialsModal(res.lecturer || lec, res.credentials, res.assignedCourses || [], res.emailResult || {});
                } catch (err) {
                    showToast(err.message || 'Could not issue lecturer login', 'error');
                    btn.disabled = false;
                }
            });
        });
        container.querySelectorAll('[data-lec-edit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const lec = this.lecturers.find((l) => l.id === btn.dataset.lecEdit);
                if (lec) this.openLecturerModal(lec);
            });
        });
        container.querySelectorAll('[data-lec-del]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const lec = this.lecturers.find((l) => l.id === btn.dataset.lecDel);
                if (!lec || !confirm(`Remove lecturer "${lec.name}" from roster?`)) return;
                try {
                    await adminService.deleteLecturer(lec.id);
                    showToast('Lecturer removed', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not remove lecturer', 'error');
                }
            });
        });
    }

    renderTimetableSubTab(container, allClashes = []) {
        const terms = [...new Set(this.courses.map((c) => c.semester).filter(Boolean))];
        const filtered = this.courses.filter((c) => {
            const sOk = this.ttSchoolFilter === 'all' || c.schoolId === this.ttSchoolFilter;
            const tOk = this.ttSemesterFilter === 'all' || c.semester === this.ttSemesterFilter;
            return sOk && tOk;
        });
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

        container.innerHTML = `
            <div class="ws-info-note" style="${allClashes.length ? 'border-left-color:#dc2626;background:rgba(220,38,38,0.08);' : 'border-left-color:#059669;background:rgba(5,150,105,0.08);'}">
                ${allClashes.length === 0
                    ? '<strong>Clash Audit Passed:</strong> 0 room conflicts and 0 lecturer conflicts detected across all scheduled courses.'
                    : `<strong>${allClashes.length} Conflict${allClashes.length === 1 ? '' : 's'} Found:</strong> ${allClashes.map((x) => `${escapeHtml(x.type)} clash (${escapeHtml(x.detail)}): ${escapeHtml(x.a.code)} vs ${escapeHtml(x.b.code)} on ${escapeHtml(x.days.join(', '))}`).join(' &middot; ')}`}
            </div>

            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${this.ttSchoolFilter === 'all' ? 'active' : ''}" data-tt-sch="all">All Schools</button>
                        ${this.schools.map((s) => `<button type="button" class="filter-pill ${this.ttSchoolFilter === s.id ? 'active' : ''}" data-tt-sch="${escapeHtml(s.id)}">${escapeHtml(s.code)}</button>`).join('')}
                    </div>
                    <select id="ttTermSelect" class="form-input" style="width:auto;min-width:160px;">
                        <option value="all">All Terms</option>
                        ${terms.map((t) => `<option value="${escapeHtml(t)}" ${this.ttSemesterFilter === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                    </select>
                </div>

                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0.85rem;">
                    ${days.map((day) => {
                        const dayCourses = filtered
                            .filter((c) => (c.days || []).includes(day))
                            .sort((a, b) => this.parseMins(a.startTime) - this.parseMins(b.startTime));
                        return `
                            <div style="background:var(--color-bg-secondary);border:1px solid var(--color-border-light);border-radius:10px;padding:0.75rem;display:flex;flex-direction:column;gap:0.55rem;">
                                <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--color-border-light);padding-bottom:0.4rem;">
                                    <strong style="font-size:0.88rem;">${day}</strong>
                                    <span class="ticket-cat">${dayCourses.length}</span>
                                </div>
                                ${dayCourses.map((c) => `
                                    <article style="background:var(--color-card-bg);border:1px solid var(--color-border-light);border-left:3px solid ${c.lecturerType === 'adjunct' ? '#f59e0b' : '#1e3a8a'};border-radius:8px;padding:0.55rem 0.65rem;font-size:0.76rem;display:flex;flex-direction:column;gap:0.18rem;">
                                        <div style="display:flex;justify-content:space-between;gap:4px;">
                                            <strong>${escapeHtml(c.code)}</strong>
                                            <span style="color:var(--color-text-tertiary);">${escapeHtml(c.startTime)}–${escapeHtml(c.endTime)}</span>
                                        </div>
                                        <div style="font-weight:600;color:var(--color-text);">${escapeHtml(c.title)}</div>
                                        <div style="color:var(--color-text-secondary);">${escapeHtml(c.room)} (${escapeHtml(String(c.capacity))})</div>
                                        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:0.2rem;">
                                            <span>${escapeHtml(c.lecturer)} <em style="opacity:0.75;">(${c.lecturerType === 'adjunct' ? 'Adjunct' : 'Faculty'})</em></span>
                                            <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 6px;font-size:0.68rem;" data-tt-edit="${escapeHtml(c.id)}">Edit</button>
                                        </div>
                                    </article>
                                `).join('') || '<small class="muted-cell">No classes</small>'}
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;

        container.querySelectorAll('[data-tt-sch]').forEach((btn) => {
            btn.addEventListener('click', () => { this.ttSchoolFilter = btn.dataset.ttSch; this.renderTimetableSubTab(container, allClashes); });
        });
        document.getElementById('ttTermSelect')?.addEventListener('change', (e) => {
            this.ttSemesterFilter = e.target.value;
            this.renderTimetableSubTab(container, allClashes);
        });
        container.querySelectorAll('[data-tt-edit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const c = this.courses.find((x) => x.id === btn.dataset.ttEdit);
                if (c) this.openCourseModal(c);
            });
        });
    }

    openRoomModal(existing = null, defaultSchoolId = null) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        const r = existing || { id: '', code: '', name: '', schoolId: defaultSchoolId || this.schools[0]?.id || 'sst', type: 'Lecture Hall', capacity: 40, building: '' };
        const types = ['Lecture Hall', 'Seminar Room', 'Computer Lab', 'Clinical Lab', 'Science Lab', 'Studio Lab', 'Engineering Lab'];

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:560px;">
                    <div class="admin-modal-head">
                        <h3>${existing ? `Edit Room — ${escapeHtml(r.code)}` : 'Add Classroom / Lab'}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <form id="roomForm" class="admin-form-grid">
                        <div class="form-group">
                            <label class="form-label" for="rmCode">Room Code</label>
                            <input id="rmCode" class="form-input" required placeholder="e.g. SST-103" value="${escapeHtml(r.code)}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="rmSchool">School</label>
                            <select id="rmSchool" class="form-input" required>
                                ${this.schools.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === r.schoolId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.code)})</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="rmName">Room / Hall Name</label>
                            <input id="rmName" class="form-input" required placeholder="e.g. Science Hall 302" value="${escapeHtml(r.name)}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="rmType">Room Type</label>
                            <select id="rmType" class="form-input">
                                ${types.map((t) => `<option value="${t}" ${r.type === t ? 'selected' : ''}>${t}</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="rmCap">Seat Capacity (Max 45)</label>
                            <input id="rmCap" class="form-input" type="number" min="5" max="45" required value="${escapeHtml(String(Math.min(45, Number(r.capacity) || 40)))}">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="rmBuilding">Building / Wing</label>
                            <input id="rmBuilding" class="form-input" placeholder="e.g. Innovation Hall" value="${escapeHtml(r.building || '')}">
                        </div>
                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelRoomBtn">Cancel</button>
                            <button type="submit" class="btn btn-primary">${icon('check', 16)} Save Classroom</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('cancelRoomBtn')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'userModalBackdrop') close(); });
        document.getElementById('roomForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const res = await adminService.saveLectureRoom({
                    id: existing?.id || '',
                    code: document.getElementById('rmCode').value.trim().toUpperCase(),
                    name: document.getElementById('rmName').value.trim(),
                    schoolId: document.getElementById('rmSchool').value,
                    type: document.getElementById('rmType').value,
                    capacity: Number(document.getElementById('rmCap').value) || 40,
                    building: document.getElementById('rmBuilding').value.trim()
                });
                showToast(res.message || 'Classroom saved!', 'success');
                close();
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not save room', 'error');
            }
        });
    }

    openLecturerModal(existing = null, defaultSchoolId = null) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        const l = existing || { id: '', staffNumber: '', name: '', email: '', personalEmail: '', phone: '', schoolId: defaultSchoolId || this.schools[0]?.id || 'sst', employmentType: 'faculty', title: 'Lecturer', specialization: '', maxCoursesPerTerm: 4 };
        const currentlyAssignedIds = new Set(
            existing
                ? this.courses.filter((c) => c.lecturerId === existing.id || (c.lecturer && c.lecturer.toLowerCase() === existing.name.toLowerCase())).map((c) => c.id)
                : []
        );

        const renderCourseChecklist = (selectedSchoolId) => {
            const sorted = [...this.courses].sort((a, b) => {
                const aMatch = String(a.schoolId || '').toLowerCase() === String(selectedSchoolId || '').toLowerCase() ? 0 : 1;
                const bMatch = String(b.schoolId || '').toLowerCase() === String(selectedSchoolId || '').toLowerCase() ? 0 : 1;
                return aMatch - bMatch || String(a.code || '').localeCompare(String(b.code || ''));
            });
            if (!sorted.length) return '<small class="muted-cell">No semester courses available yet.</small>';
            return sorted.map((c) => {
                const checked = currentlyAssignedIds.has(c.id);
                const otherOwner = c.lecturer && (!existing || (c.lecturerId !== existing.id && c.lecturer.toLowerCase() !== existing.name.toLowerCase()));
                return `
                    <label style="display:flex;align-items:flex-start;gap:0.5rem;padding:0.45rem 0.55rem;border-bottom:1px solid var(--color-border-light);cursor:pointer;font-size:0.8rem;">
                        <input type="checkbox" name="lcAssignCourse" value="${escapeHtml(c.id)}" ${checked ? 'checked' : ''} style="margin-top:0.2rem;accent-color:#1e3a8a;">
                        <span style="flex:1;">
                            <strong>${escapeHtml(c.code)}</strong> — ${escapeHtml(c.title)}
                            <br><small class="muted-cell">${escapeHtml((c.days || []).join(', '))} ${escapeHtml(c.startTime || '')}&ndash;${escapeHtml(c.endTime || '')} &middot; ${escapeHtml(c.room || 'TBA')}${otherOwner ? ` &middot; <em>Currently: ${escapeHtml(c.lecturer)}</em>` : ''}</small>
                        </span>
                    </label>
                `;
            }).join('');
        };

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:660px;max-height:92vh;overflow-y:auto;">
                    <div class="admin-modal-head">
                        <h3>${existing ? `Edit Lecturer — ${escapeHtml(l.name)}` : 'Register Faculty or Adjunct Lecturer'}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <form id="lecturerForm" class="admin-form-grid">
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="lcName">Full Name (with title) *</label>
                            <input id="lcName" class="form-input" required placeholder="e.g. Dr. Jane Njeri" value="${escapeHtml(l.name)}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="lcPersonalEmail">Personal Email (for credentials delivery)</label>
                            <input id="lcPersonalEmail" class="form-input" type="email" placeholder="jane.njeri@gmail.com" value="${escapeHtml(l.personalEmail || '')}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="lcPhone">Phone Number</label>
                            <input id="lcPhone" class="form-input" type="tel" placeholder="+254 7XX XXX XXX" value="${escapeHtml(l.phone || '')}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="lcSchool">School *</label>
                            <select id="lcSchool" class="form-input" required>
                                ${this.schools.map((s) => `<option value="${escapeHtml(s.id)}" ${s.id === l.schoolId ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.code)})</option>`).join('')}
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="lcType">Appointment Type</label>
                            <select id="lcType" class="form-input">
                                <option value="faculty" ${l.employmentType !== 'adjunct' ? 'selected' : ''}>Full-Time Faculty</option>
                                <option value="adjunct" ${l.employmentType === 'adjunct' ? 'selected' : ''}>Adjunct Lecturer</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="lcTitle">Academic Title</label>
                            <input id="lcTitle" class="form-input" placeholder="e.g. Senior Lecturer / Adjunct" value="${escapeHtml(l.title || '')}">
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="lcMax">Max Courses / Term</label>
                            <input id="lcMax" class="form-input" type="number" min="1" max="8" value="${escapeHtml(String(l.maxCoursesPerTerm || (l.employmentType === 'adjunct' ? 2 : 4)))}">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="lcEmail">University Email</label>
                            <input id="lcEmail" class="form-input" type="email" placeholder="Optional — auto-generated if left blank" value="${escapeHtml(l.email || '')}">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="lcSpec">Specialization / Courses Taught</label>
                            <input id="lcSpec" class="form-input" placeholder="e.g. Cybersecurity & Networks" value="${escapeHtml(l.specialization || '')}">
                        </div>
                        <div class="form-group admin-col-span-2">
                            <label class="form-label">Assign Semester Classes (Optional — clash-checked automatically)</label>
                            <div id="lcCourseList" style="max-height:190px;overflow-y:auto;border:1px solid var(--color-border-light);border-radius:8px;background:var(--color-surface);">
                                ${renderCourseChecklist(l.schoolId)}
                            </div>
                        </div>
                        ${!existing || !existing.accountProvisioned ? `
                            <div class="form-group admin-col-span-2">
                                <label style="display:flex;align-items:center;gap:0.5rem;font-size:0.84rem;cursor:pointer;">
                                    <input type="checkbox" id="lcProvisionNow" checked style="accent-color:#1e3a8a;">
                                    <span>Create portal login and send credentials</span>
                                </label>
                            </div>
                        ` : ''}
                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelLecBtn">Cancel</button>
                            <button type="submit" class="btn btn-primary" id="saveLecBtn">${icon('check', 16)} ${existing ? 'Save Changes' : 'Register & Issue Login'}</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('cancelLecBtn')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'userModalBackdrop') close(); });
        document.getElementById('lcType')?.addEventListener('change', (e) => {
            const maxEl = document.getElementById('lcMax');
            if (!existing && maxEl) maxEl.value = e.target.value === 'adjunct' ? '2' : '4';
        });
        document.getElementById('lcSchool')?.addEventListener('change', (e) => {
            const listEl = document.getElementById('lcCourseList');
            if (listEl) listEl.innerHTML = renderCourseChecklist(e.target.value);
        });
        document.getElementById('lecturerForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('saveLecBtn');
            if (submitBtn) submitBtn.disabled = true;
            const assignedCourseIds = [...document.querySelectorAll('input[name="lcAssignCourse"]:checked')].map((el) => el.value);
            const provisionCheckbox = document.getElementById('lcProvisionNow');
            const provisionAccount = provisionCheckbox ? provisionCheckbox.checked : false;
            try {
                const res = await adminService.saveLecturer({
                    id: existing?.id || '',
                    name: document.getElementById('lcName').value.trim(),
                    personalEmail: document.getElementById('lcPersonalEmail').value.trim(),
                    phone: document.getElementById('lcPhone').value.trim(),
                    schoolId: document.getElementById('lcSchool').value,
                    employmentType: document.getElementById('lcType').value,
                    title: document.getElementById('lcTitle').value.trim(),
                    email: document.getElementById('lcEmail').value.trim(),
                    specialization: document.getElementById('lcSpec').value.trim(),
                    maxCoursesPerTerm: Number(document.getElementById('lcMax').value) || 4,
                    assignedCourseIds,
                    provisionAccount
                });
                showToast(res.message || 'Lecturer registered!', 'success', 4500);
                await this.refreshAll();
                if (!existing || provisionAccount) {
                    this.showLecturerCredentialsModal(res.lecturer, res.credentials, res.assignedCourses || [], res.emailResult || {});
                } else {
                    close();
                }
            } catch (err) {
                showToast(err.message || 'Could not save lecturer', 'error');
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    openAssignClassesModal(lecturer) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        const currentlyAssignedIds = new Set(
            this.courses.filter((c) => c.lecturerId === lecturer.id || (c.lecturer && c.lecturer.toLowerCase() === lecturer.name.toLowerCase())).map((c) => c.id)
        );
        const sorted = [...this.courses].sort((a, b) => {
            const aMatch = String(a.schoolId || '').toLowerCase() === String(lecturer.schoolId || '').toLowerCase() ? 0 : 1;
            const bMatch = String(b.schoolId || '').toLowerCase() === String(lecturer.schoolId || '').toLowerCase() ? 0 : 1;
            return aMatch - bMatch || String(a.code || '').localeCompare(String(b.code || ''));
        });

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:600px;">
                    <div class="admin-modal-head">
                        <h3>Assign Classes — ${escapeHtml(lecturer.name)}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <p class="card-subtitle" style="margin:0 0 0.75rem;">Staff No: <code>${escapeHtml(lecturer.staffNumber || 'Pending')}</code> &middot; Recommended max load: ${escapeHtml(String(lecturer.maxCoursesPerTerm || 4))} courses/term. Schedule clashes are blocked automatically.</p>
                    <form id="assignClassesForm">
                        <div style="max-height:320px;overflow-y:auto;border:1px solid var(--color-border-light);border-radius:8px;margin-bottom:1rem;">
                            ${sorted.map((c) => {
                                const checked = currentlyAssignedIds.has(c.id);
                                const otherOwner = c.lecturer && c.lecturerId !== lecturer.id && c.lecturer.toLowerCase() !== lecturer.name.toLowerCase();
                                return `
                                    <label style="display:flex;align-items:flex-start;gap:0.5rem;padding:0.55rem 0.7rem;border-bottom:1px solid var(--color-border-light);cursor:pointer;font-size:0.82rem;">
                                        <input type="checkbox" name="acCourse" value="${escapeHtml(c.id)}" ${checked ? 'checked' : ''} style="margin-top:0.2rem;accent-color:#1e3a8a;">
                                        <span style="flex:1;">
                                            <strong>${escapeHtml(c.code)}</strong> — ${escapeHtml(c.title)}
                                            <br><small class="muted-cell">${escapeHtml((c.days || []).join(', '))} ${escapeHtml(c.startTime || '')}&ndash;${escapeHtml(c.endTime || '')} &middot; ${escapeHtml(c.room || 'TBA')}${otherOwner ? ` &middot; <em>Currently: ${escapeHtml(c.lecturer)}</em>` : ''}</small>
                                        </span>
                                    </label>
                                `;
                            }).join('') || '<p class="muted-cell" style="padding:1rem;">No courses in catalog.</p>'}
                        </div>
                        <div class="admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelAcBtn">Cancel</button>
                            <button type="submit" class="btn btn-primary">${icon('check', 16)} Save Class Assignments</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('cancelAcBtn')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'userModalBackdrop') close(); });
        document.getElementById('assignClassesForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const courseIds = [...document.querySelectorAll('input[name="acCourse"]:checked')].map((el) => el.value);
            try {
                const res = await adminService.assignLecturerCourses(lecturer.id, courseIds);
                showToast(res.message || 'Classes assigned!', 'success');
                close();
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not assign classes', 'error');
            }
        });
    }

    showLecturerCredentialsModal(lecturer, credentials = {}, assignedCourses = [], emailResult = {}) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        const staffNo = credentials.staffNumber || lecturer.staffNumber || '';
        const email = credentials.schoolEmail || lecturer.email || '';
        const pwd = credentials.defaultPassword || lecturer.issuedPassword || (staffNo ? `${staffNo}.Sv` : '');

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="userModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:560px;">
                    <div class="admin-modal-head">
                        <h3>Faculty Portal Credentials</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeUserModal">${icon('x', 16)}</button>
                    </div>
                    <p class="card-subtitle" style="margin:0 0 0.9rem;">
                        <strong>${escapeHtml(lecturer.name)}</strong> (${lecturer.employmentType === 'adjunct' ? 'Adjunct Lecturer' : 'Full-Time Faculty'})
                        ${emailResult?.sent ? ` — <span style="color:#059669;font-weight:700;">Emailed directly to ${escapeHtml(lecturer.personalEmail || '')} ✓</span>` : ''}
                    </p>
                    <div style="background:var(--color-surface);border:1px solid var(--color-border-light);border-left:4px solid #f59e0b;border-radius:10px;padding:0.9rem 1rem;display:flex;flex-direction:column;gap:0.65rem;font-size:0.86rem;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                            <span><strong>Staff Number:</strong> <code>${escapeHtml(staffNo)}</code></span>
                            <button type="button" class="btn btn-secondary btn-sm" data-copy="${escapeHtml(staffNo)}">Copy</button>
                        </div>
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                            <span><strong>University Email:</strong> <code>${escapeHtml(email)}</code></span>
                            <button type="button" class="btn btn-secondary btn-sm" data-copy="${escapeHtml(email)}">Copy</button>
                        </div>
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                            <span><strong>Default Password:</strong> <code>${escapeHtml(pwd)}</code></span>
                            <button type="button" class="btn btn-secondary btn-sm" data-copy="${escapeHtml(pwd)}">Copy</button>
                        </div>
                    </div>
                    ${assignedCourses.length ? `
                        <div style="margin-top:0.85rem;font-size:0.82rem;">
                            <strong>Assigned Classes (${assignedCourses.length}):</strong>
                            <ul style="margin:0.3rem 0 0;padding-left:1.2rem;">
                                ${assignedCourses.map((c) => `<li><strong>${escapeHtml(c.code)}</strong> — ${escapeHtml(c.title)}</li>`).join('')}
                            </ul>
                        </div>
                    ` : ''}
                    <div class="admin-form-actions" style="margin-top:1.1rem;">
                        <button type="button" class="btn btn-primary" id="doneCredBtn">Done</button>
                    </div>
                </div>
            </div>
        `;
        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeUserModal')?.addEventListener('click', close);
        document.getElementById('doneCredBtn')?.addEventListener('click', close);
        document.getElementById('userModalBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'userModalBackdrop') close(); });
        root.querySelectorAll('[data-copy]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                await navigator.clipboard?.writeText(btn.dataset.copy).catch(() => {});
                showToast(`Copied: ${btn.dataset.copy}`, 'success');
            });
        });
    }

    /* ---- REGISTRAR: COURSES CATALOG ---- */
    renderCoursesTab(container) {
        const q = this.courseSearch.toLowerCase();
        const filtered = this.courses.filter((c) => `${c.code} ${c.title} ${c.department} ${c.lecturer} ${c.room} ${c.semester}`.toLowerCase().includes(q));

        container.innerHTML = `
            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-search-wrap">
                        ${icon('search', 16)}
                        <input type="text" id="adminCourseSearch" class="form-input" placeholder="Search courses, lecturer, room..." value="${escapeHtml(this.courseSearch)}">
                    </div>
                    <div class="admin-row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" id="adminPrintAllCoursesBtn">${icon('printer', 14)} All Courses Sheet (PDF)</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="adminExportAllCoursesBtn">${icon('download', 14)} Export Excel (.xlsx)</button>
                        <button type="button" class="btn btn-primary btn-sm" id="adminAddCourseBtnInline">${icon('plus', 15)} New Course</button>
                    </div>
                </div>
                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Code</th><th>Title &amp; Term</th><th>School</th><th>Lecturer</th><th>Schedule</th><th>Room &amp; Seats</th><th>Units</th><th class="col-actions">Actions</th></tr></thead>
                        <tbody>
                            ${filtered.map((c) => {
                                const school = this.schools.find((s) => String(s.id).toLowerCase() === String(c.schoolId || '').toLowerCase());
                                return `
                                <tr>
                                    <td><strong>${escapeHtml(c.code)}</strong></td>
                                    <td><div class="td-stack"><span class="td-primary">${escapeHtml(c.title)}</span><span class="td-meta">${escapeHtml(c.department || '')} &middot; ${escapeHtml(c.semester || '')}</span></div></td>
                                    <td><span class="ticket-cat">${escapeHtml(school?.code || (c.schoolId || '—').toUpperCase())}</span></td>
                                    <td><div class="td-stack"><span>${escapeHtml(c.lecturer || 'TBA')}</span><span class="td-meta"><span class="${c.lecturerType === 'adjunct' ? 'status-pill-pending' : 'status-pill-verified'}" style="font-size:0.65rem;padding:1px 6px;">${c.lecturerType === 'adjunct' ? 'Adjunct' : 'Faculty'}</span></span></div></td>
                                    <td><div class="td-stack"><span>${escapeHtml((c.days || []).join(', '))}</span><span class="td-meta">${escapeHtml(c.startTime)}–${escapeHtml(c.endTime)}</span></div></td>
                                    <td><div class="td-stack"><span>${escapeHtml(c.room || '')}</span><span class="td-meta">${escapeHtml(String(c.enrolledCount || 0))} / ${escapeHtml(String(c.capacity || 0))} seats</span></div></td>
                                    <td>${escapeHtml(String(c.credits))}</td>
                                    <td class="col-actions"><div class="admin-row-actions">
                                        <button type="button" class="btn btn-secondary btn-sm" data-edit-course="${escapeHtml(c.id)}">Edit</button>
                                        <button type="button" class="btn btn-danger-ghost btn-sm" data-delete-course="${escapeHtml(c.id)}">${icon('trash', 14)}</button>
                                    </div></td>
                                </tr>
                            `;
                            }).join('') || '<tr><td colspan="8">No matching courses found.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        document.getElementById('adminCourseSearch')?.addEventListener('input', (e) => {
            this.courseSearch = e.target.value;
            this.renderCoursesTab(container);
        });
        document.getElementById('adminPrintAllCoursesBtn')?.addEventListener('click', () => this.handlePrintAllCoursesSheet());
        document.getElementById('adminExportAllCoursesBtn')?.addEventListener('click', () => this.handleExportAllCoursesCsv());
        document.getElementById('adminAddCourseBtnInline')?.addEventListener('click', () => this.openCourseModal(null));
        container.querySelectorAll('[data-edit-course]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const course = this.courses.find((c) => c.id === btn.dataset.editCourse);
                if (course) this.openCourseModal(course);
            });
        });
        container.querySelectorAll('[data-delete-course]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.deleteCourse;
                const course = this.courses.find((c) => c.id === id);
                if (!confirm(`Delete ${course?.code || id}?`)) return;
                try {
                    await adminService.deleteCourse(id);
                    showToast('Course deleted', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not delete course', 'error');
                }
            });
        });
    }

    openCourseModal(course) {
        this.editingCourseId = course ? course.id : null;
        const root = document.getElementById('courseModalRoot');
        if (!root) return;
        const upcoming = getUpcomingSemesters(new Date(), 3).map((s) => s.value);
        const existingTerm = course?.semester || this.status?.semester || upcoming[0];
        const termOptions = [...new Set([existingTerm, ...upcoming])];
        const c = course || {
            code: '', title: '', schoolId: this.schools[0]?.id || 'sst', department: 'Computer Science',
            credits: 3, lecturerId: '', lecturer: '', lecturerType: 'faculty', lecturerEmail: '',
            days: ['Mon', 'Wed'], startTime: '10:00', endTime: '11:30',
            roomId: '', room: '', capacity: 35, semester: existingTerm
        };
        const dayOptions = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
        const selectedDays = new Set(c.days || []);

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="courseModalBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:680px;max-height:92vh;overflow:auto;">
                    <div class="admin-modal-head">
                        <h3>${course ? `Edit ${escapeHtml(c.code)}` : 'Schedule New Course (Clash-Checked)'}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeCourseModal">${icon('x', 16)}</button>
                    </div>
                    <form id="courseForm" class="admin-form-grid">
                        <div class="form-group"><label class="form-label" for="cfCode">Course Code</label><input id="cfCode" class="form-input" required value="${escapeHtml(c.code)}"></div>
                        <div class="form-group"><label class="form-label" for="cfSemester">Academic Term</label><select id="cfSemester" class="form-input">${termOptions.map((t) => `<option value="${escapeHtml(t)}" ${c.semester === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}</select></div>
                        <div class="form-group admin-col-span-2"><label class="form-label" for="cfTitle">Course Title</label><input id="cfTitle" class="form-input" required value="${escapeHtml(c.title)}"></div>
                        <div class="form-group"><label class="form-label" for="cfSchool">School</label><select id="cfSchool" class="form-input">${this.schools.map((s) => `<option value="${escapeHtml(s.id)}" ${c.schoolId === s.id ? 'selected' : ''}>${escapeHtml(s.name)} (${escapeHtml(s.code)})</option>`).join('')}</select></div>
                        <div class="form-group"><label class="form-label" for="cfDept">Department</label><input id="cfDept" class="form-input" required value="${escapeHtml(c.department)}"></div>
                        <div class="form-group admin-col-span-2"><span class="form-label">Meeting Days</span><div class="days-check-group">
                            ${dayOptions.map((d) => `<label class="day-chip"><input type="checkbox" name="cfDays" value="${d}" ${selectedDays.has(d) ? 'checked' : ''}><span>${d}</span></label>`).join('')}
                        </div></div>
                        <div class="form-group"><label class="form-label" for="cfStart">Start Time</label><input id="cfStart" class="form-input" type="time" required value="${escapeHtml(c.startTime || '10:00')}"></div>
                        <div class="form-group"><label class="form-label" for="cfEnd">End Time</label><input id="cfEnd" class="form-input" type="time" required value="${escapeHtml(c.endTime || '11:30')}"></div>
                        <div class="form-group admin-col-span-2"><label class="form-label" for="cfRoom">Lecture Room / Lab (live clash indicator)</label><select id="cfRoom" class="form-input" required></select></div>
                        <div class="form-group admin-col-span-2"><label class="form-label" for="cfLecturer">Lecturer — Full-Time Faculty &amp; Adjunct (live clash indicator)</label><select id="cfLecturer" class="form-input" required></select></div>
                        <div class="form-group"><label class="form-label" for="cfCredits">Units / Credits</label><input id="cfCredits" class="form-input" type="number" min="1" max="6" required value="${escapeHtml(String(c.credits))}"></div>
                        <div class="form-group"><label class="form-label" for="cfCapacity">Max Students (Max 45 / class)</label><input id="cfCapacity" class="form-input" type="number" min="5" max="45" required value="${escapeHtml(String(Math.min(45, Number(c.capacity) || 35)))}"></div>
                        <div class="admin-col-span-2" id="cfClashBanner" style="border-radius:8px;padding:0.65rem 0.85rem;font-size:0.83rem;font-weight:600;"></div>
                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelCourseModal">Cancel</button>
                            <button type="submit" class="btn btn-primary" id="cfSubmitBtn">${icon('check', 16)} ${course ? 'Save Changes' : 'Create Course'}</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const getDraft = () => ({
            semester: document.getElementById('cfSemester')?.value || existingTerm,
            days: Array.from(document.querySelectorAll('input[name="cfDays"]:checked')).map((el) => el.value),
            startTime: document.getElementById('cfStart')?.value || '10:00',
            endTime: document.getElementById('cfEnd')?.value || '11:30',
            capacity: Number(document.getElementById('cfCapacity')?.value) || 35
        });

        const refreshSelectorsAndCheck = () => {
            const draft = getDraft();
            const roomSel = document.getElementById('cfRoom');
            const lecSel = document.getElementById('cfLecturer');
            const banner = document.getElementById('cfClashBanner');
            const submitBtn = document.getElementById('cfSubmitBtn');
            const prevRoomId = roomSel?.value || c.roomId || '';
            const prevLecId = lecSel?.value || c.lecturerId || '';

            // Populate rooms grouped by school with live [BUSY] labels
            if (roomSel) {
                const groups = this.schools.map((s) => {
                    const sRooms = this.lectureRooms.filter((r) => r.schoolId === s.id);
                    if (!sRooms.length) return '';
                    return `<optgroup label="${escapeHtml(s.name)}">
                        ${sRooms.map((r) => {
                            const conflict = this.courses.find((o) =>
                                o.id !== this.editingCourseId &&
                                String(o.semester || '').toLowerCase() === String(draft.semester).toLowerCase() &&
                                (o.roomId === r.id || (o.room && o.room.toLowerCase() === r.name.toLowerCase())) &&
                                this.findTimeOverlapDays(o, draft)
                            );
                            const sel = (prevRoomId && prevRoomId === r.id) || (!prevRoomId && c.room && c.room.toLowerCase() === r.name.toLowerCase());
                            const label = `${r.code} — ${r.name} (${r.capacity} seats · ${r.type})${conflict ? ` [BUSY: ${conflict.code}]` : ''}`;
                            return `<option value="${escapeHtml(r.id)}" data-name="${escapeHtml(r.name)}" data-cap="${r.capacity}" ${sel ? 'selected' : ''}>${escapeHtml(label)}</option>`;
                        }).join('')}
                    </optgroup>`;
                }).join('');
                roomSel.innerHTML = groups || `<option value="">No rooms configured</option>`;
            }

            // Populate lecturers grouped by Full-Time Faculty vs Adjunct
            if (lecSel) {
                const buildGroup = (label, list) => {
                    if (!list.length) return '';
                    return `<optgroup label="${label}">
                        ${list.map((l) => {
                            const conflict = this.courses.find((o) =>
                                o.id !== this.editingCourseId &&
                                String(o.semester || '').toLowerCase() === String(draft.semester).toLowerCase() &&
                                (o.lecturerId === l.id || (o.lecturer && o.lecturer.toLowerCase() === l.name.toLowerCase())) &&
                                this.findTimeOverlapDays(o, draft)
                            );
                            const load = this.courses.filter((o) => o.semester === draft.semester && (o.lecturerId === l.id || (o.lecturer && o.lecturer.toLowerCase() === l.name.toLowerCase()))).length;
                            const school = this.schools.find((s) => s.id === l.schoolId);
                            const sel = (prevLecId && prevLecId === l.id) || (!prevLecId && c.lecturer && c.lecturer.toLowerCase() === l.name.toLowerCase());
                            const text = `${l.name} (${school?.code || ''} · ${load}/${l.maxCoursesPerTerm || 4})${conflict ? ` [BUSY: ${conflict.code}]` : ''}`;
                            return `<option value="${escapeHtml(l.id)}" data-name="${escapeHtml(l.name)}" data-type="${escapeHtml(l.employmentType)}" data-email="${escapeHtml(l.email || '')}" ${sel ? 'selected' : ''}>${escapeHtml(text)}</option>`;
                        }).join('')}
                    </optgroup>`;
                };
                const fullTime = this.lecturers.filter((l) => l.employmentType !== 'adjunct');
                const adjunct = this.lecturers.filter((l) => l.employmentType === 'adjunct');
                lecSel.innerHTML = buildGroup('Full-Time Faculty', fullTime) + buildGroup('Adjunct Lecturers', adjunct);
            }

            // Evaluate clash/capacity banner
            if (!banner) return;
            const issues = [];
            const selectedRoom = this.lectureRooms.find((r) => r.id === roomSel?.value);
            const selectedLec = this.lecturers.find((l) => l.id === lecSel?.value);
            if (!draft.days.length) issues.push('Select at least one meeting day.');
            if (this.parseMins(draft.startTime) >= this.parseMins(draft.endTime)) issues.push('End time must be after start time.');
            if (draft.capacity > 45) issues.push('A class cannot host more than 45 students. Split into another section.');
            if (selectedRoom && draft.capacity > Number(selectedRoom.capacity)) {
                issues.push(`Capacity (${draft.capacity}) exceeds ${selectedRoom.name} seats (${selectedRoom.capacity}).`);
            }
            if (selectedRoom && draft.days.length) {
                const rc = this.courses.find((o) => o.id !== this.editingCourseId && o.semester === draft.semester && (o.roomId === selectedRoom.id || (o.room && o.room.toLowerCase() === selectedRoom.name.toLowerCase())) && this.findTimeOverlapDays(o, draft));
                if (rc) issues.push(`Room clash: ${selectedRoom.name} is booked for ${rc.code} (${rc.startTime}–${rc.endTime}).`);
            }
            if (selectedLec && draft.days.length) {
                const lc = this.courses.find((o) => o.id !== this.editingCourseId && o.semester === draft.semester && (o.lecturerId === selectedLec.id || (o.lecturer && o.lecturer.toLowerCase() === selectedLec.name.toLowerCase())) && this.findTimeOverlapDays(o, draft));
                if (lc) issues.push(`Lecturer clash: ${selectedLec.name} is teaching ${lc.code} (${lc.startTime}–${lc.endTime}).`);
            }

            if (issues.length) {
                banner.style.background = 'rgba(220,38,38,0.1)';
                banner.style.border = '1px solid rgba(220,38,38,0.35)';
                banner.style.color = '#b91c1c';
                banner.textContent = `Conflict: ${issues.join(' ')}`;
                if (submitBtn) submitBtn.disabled = true;
            } else {
                banner.style.background = 'rgba(5,150,105,0.1)';
                banner.style.border = '1px solid rgba(5,150,105,0.3)';
                banner.style.color = '#047857';
                banner.textContent = `Available — ${selectedRoom ? `${selectedRoom.name} (${selectedRoom.capacity} seats)` : 'Room'} and ${selectedLec ? `${selectedLec.name}` : 'Lecturer'} are free with zero clashes.`;
                if (submitBtn) submitBtn.disabled = false;
            }
        };

        refreshSelectorsAndCheck();
        ['cfSemester', 'cfStart', 'cfEnd', 'cfCapacity', 'cfRoom', 'cfLecturer'].forEach((id) => {
            document.getElementById(id)?.addEventListener('change', refreshSelectorsAndCheck);
            if (id === 'cfCapacity') document.getElementById(id)?.addEventListener('input', refreshSelectorsAndCheck);
        });
        root.querySelectorAll('input[name="cfDays"]').forEach((cb) => cb.addEventListener('change', refreshSelectorsAndCheck));

        const close = () => { root.innerHTML = ''; this.editingCourseId = null; };
        document.getElementById('closeCourseModal')?.addEventListener('click', close);
        document.getElementById('cancelCourseModal')?.addEventListener('click', close);
        document.getElementById('courseModalBackdrop')?.addEventListener('click', (e) => {
            if (e.target.id === 'courseModalBackdrop') close();
        });
        document.getElementById('courseForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const days = Array.from(document.querySelectorAll('input[name="cfDays"]:checked')).map((el) => el.value);
            if (!days.length) return showToast('Select at least one meeting day.', 'error');
            const roomOpt = document.getElementById('cfRoom')?.selectedOptions?.[0];
            const lecOpt = document.getElementById('cfLecturer')?.selectedOptions?.[0];
            const payload = {
                code: document.getElementById('cfCode').value.trim(),
                title: document.getElementById('cfTitle').value.trim(),
                schoolId: document.getElementById('cfSchool').value,
                department: document.getElementById('cfDept').value.trim(),
                semester: document.getElementById('cfSemester').value,
                lecturerId: lecOpt?.value || '',
                lecturer: lecOpt?.dataset?.name || 'TBA',
                lecturerType: lecOpt?.dataset?.type || 'faculty',
                lecturerEmail: lecOpt?.dataset?.email || '',
                roomId: roomOpt?.value || '',
                room: roomOpt?.dataset?.name || 'Main Block',
                days,
                startTime: document.getElementById('cfStart').value,
                endTime: document.getElementById('cfEnd').value,
                credits: Number(document.getElementById('cfCredits').value) || 3,
                capacity: Number(document.getElementById('cfCapacity').value) || 35
            };
            try {
                if (this.editingCourseId) await adminService.updateCourse(this.editingCourseId, payload);
                else await adminService.createCourse(payload);
                showToast(`Saved ${payload.code} (zero clashes verified)`, 'success');
                close();
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not save course', 'error', 5000);
            }
        });
    }

    /* ---- FINANCE: FEE VERIFICATION (KES) ---- */
    renderPaymentsTab(container) {
        const filtered = this.paymentFilter === 'all'
            ? this.payments
            : this.payments.filter((p) => String(p.status || '').toLowerCase() === this.paymentFilter);

        container.innerHTML = `
            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-filter-pills">
                        ${['all', 'pending', 'verified', 'rejected'].map((st) => `
                            <button type="button" class="filter-pill ${this.paymentFilter === st ? 'active' : ''}" data-pay-filter="${st}">${formatStatusLabel(st)}</button>
                        `).join('')}
                    </div>
                </div>
                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Receipt &amp; Date</th><th>Student</th><th>Channel &amp; Payer Details</th><th>Reference</th><th>Amount (KES)</th><th>Status</th><th class="col-actions">Authenticate</th></tr></thead>
                        <tbody>
                            ${filtered.map((p) => {
                                const details = [];
                                if (p.payerPhone) details.push(`Phone: ${escapeHtml(p.payerPhone)}`);
                                if (p.bankName) details.push(escapeHtml(p.bankName));
                                if (p.payerName && p.payerName !== p.studentName) details.push(`Payer: ${escapeHtml(p.payerName)}`);
                                return `
                                <tr>
                                    <td><div class="td-stack"><strong>${escapeHtml(p.receiptNo || p.id)}</strong><span class="td-meta">${escapeHtml(p.date || '')}</span></div></td>
                                    <td>
                                        <div class="td-stack">
                                            <span class="td-primary">${escapeHtml(p.studentName || 'Student')}</span>
                                            <span class="td-meta">${escapeHtml(p.studentId || '')}${p.verifiedPercent !== undefined ? ` · ${p.verifiedPercent}% paid` : ''}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <div class="td-stack">
                                            <strong>${escapeHtml(p.method || 'M-Pesa')}</strong>
                                            ${details.length ? `<span class="td-meta">${details.join(' · ')}</span>` : ''}
                                            ${p.notes ? `<span class="td-meta" style="font-style:italic;">"${escapeHtml(p.notes)}"</span>` : ''}
                                        </div>
                                    </td>
                                    <td><code><strong>${escapeHtml(p.reference || '—')}</strong></code></td>
                                    <td><strong>${escapeHtml(formatKES(p.amount))}</strong></td>
                                    <td>
                                        <div class="td-stack">
                                            <span class="status-pill-${escapeHtml(p.status || 'pending')}">${escapeHtml(formatStatusLabel(p.status || 'pending'))}</span>
                                            ${p.verificationNote ? `<span class="td-meta">${escapeHtml(p.verificationNote)}</span>` : ''}
                                        </div>
                                    </td>
                                    <td class="col-actions"><div class="admin-row-actions">
                                        ${p.status !== 'verified' ? `<button type="button" class="btn btn-primary btn-sm" data-pay-action="verified" data-uid="${escapeHtml(p.uid)}" data-pid="${escapeHtml(p.id)}">Verify</button>` : ''}
                                        ${p.status !== 'verified' && p.clearanceStatus !== 'cleared' ? `<button type="button" class="btn btn-secondary btn-sm" data-pay-action="verify_clear" data-uid="${escapeHtml(p.uid)}" data-pid="${escapeHtml(p.id)}">Verify &amp; Clear</button>` : ''}
                                        ${p.status !== 'rejected' ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-pay-action="rejected" data-uid="${escapeHtml(p.uid)}" data-pid="${escapeHtml(p.id)}">Reject</button>` : ''}
                                    </div></td>
                                </tr>
                            `;
                            }).join('') || '<tr><td colspan="7">No payments match this filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        container.querySelectorAll('[data-pay-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.paymentFilter = btn.dataset.payFilter;
                this.renderPaymentsTab(container);
            });
        });
        container.querySelectorAll('[data-pay-action]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const { uid, pid, payAction } = btn.dataset;
                const isVerifyAndClear = payAction === 'verify_clear';
                const status = isVerifyAndClear ? 'verified' : payAction;
                let note = '';
                if (status === 'rejected') {
                    const input = prompt('Reason for rejecting this transaction (shown to student):');
                    if (input === null) return;
                    note = input.trim();
                } else if (isVerifyAndClear) {
                    const input = prompt('Optional note for verifying & clearing student:', 'Verified & cleared by Student Finance');
                    if (input === null) return;
                    note = input.trim();
                }
                btn.disabled = true;
                try {
                    const res = await adminService.updatePaymentStatus(uid, pid, status, { note, clearStudent: isVerifyAndClear });
                    showToast(res.message || `Payment marked as ${status}`, 'success', 4500);
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not update payment', 'error');
                    btn.disabled = false;
                }
            });
        });
    }

    /* ---- REGISTRAR: GRADES & GPA COMPILATION + OFFICIAL TRANSCRIPTS ---- */
    renderGradesTab(container) {
        const pendingSubs = this.gradeSubmissions.filter((g) => g.status === 'submitted');
        const compiledCount = this.gradeSubmissions.filter((g) => g.status === 'compiled').length;
        const pendingTrReqs = this.serviceRequests.filter((r) => r.type === 'official_transcript' && r.status === 'pending');

        container.innerHTML = `
            <div class="admin-filter-pills" style="margin-bottom:1rem;flex-wrap:wrap;">
                <button type="button" class="filter-pill ${this.gradesSubTab === 'submissions' ? 'active' : ''}" data-gr-sub="submissions">Incoming Lecturer Grades &amp; GPA Compilation (${pendingSubs.length})</button>
                <button type="button" class="filter-pill ${this.gradesSubTab === 'requests' ? 'active' : ''}" data-gr-sub="requests">${icon('mail', 14)} Official Transcript Requests (${pendingTrReqs.length})</button>
                <button type="button" class="filter-pill ${this.gradesSubTab === 'transcripts' ? 'active' : ''}" data-gr-sub="transcripts">Official Transcripts &amp; Manual Entry</button>
            </div>
            <div id="gradesSubBody"></div>
        `;

        container.querySelectorAll('[data-gr-sub]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.gradesSubTab = btn.dataset.grSub;
                this.renderGradesTab(container);
            });
        });

        const sub = document.getElementById('gradesSubBody');
        if (!sub) return;
        if (this.gradesSubTab === 'transcripts') this.renderOfficialTranscriptsSubTab(sub);
        else if (this.gradesSubTab === 'requests') this.renderTranscriptRequestsSubTab(sub);
        else this.renderGradeSubmissionsSubTab(sub, pendingSubs, compiledCount);
    }

    renderTranscriptRequestsSubTab(container) {
        const trReqs = this.serviceRequests.filter((r) => r.type === 'official_transcript');
        const pendingCount = trReqs.filter((r) => r.status === 'pending').length;

        container.innerHTML = `
            <div class="portal-card">
                <div class="card-head" style="margin-bottom:0.75rem;">
                    <div>
                        <h3 class="card-title" style="margin:0;">Official Transcript Requests (${pendingCount} Pending)</h3>
                        <p class="card-subtitle" style="margin:0.15rem 0 0;">Dispatch log</p>
                    </div>
                    <span class="${this.smtpConfigured ? 'status-pill-verified' : 'status-pill-pending'}">${this.smtpConfigured ? 'Email Active' : 'Email Offline'}</span>
                </div>
                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Ref &amp; Date</th><th>Student</th><th>Registered Personal Email</th><th>Status</th><th class="col-actions">Registrar Action</th></tr></thead>
                        <tbody>
                            ${trReqs.map((rq) => `
                                <tr>
                                    <td><div class="td-stack"><strong>${escapeHtml(rq.referenceNo)}</strong><span class="td-meta">${escapeHtml((rq.createdAt || '').slice(0, 10))}</span></div></td>
                                    <td><div class="td-stack"><span class="td-primary">${escapeHtml(rq.fullName)}</span><span class="td-meta">${escapeHtml(rq.studentId || '')} ${rq.program ? `· ${escapeHtml(rq.program)}` : ''}</span></div></td>
                                    <td><code>${escapeHtml(rq.emailSentTo || rq.personalEmail || '—')}</code></td>
                                    <td>
                                        <span class="${rq.status === 'fulfilled' ? 'status-pill-verified' : (rq.status === 'rejected' ? 'status-pill-rejected' : 'status-pill-pending')}">
                                            ${rq.status === 'fulfilled' ? 'Official PDF Sent ✓' : (rq.status === 'rejected' ? 'Rejected' : 'Pending Registrar')}
                                        </span>
                                        ${rq.emailError ? `<div class="td-meta" style="color:#dc2626;">${escapeHtml(rq.emailError)}</div>` : ''}
                                    </td>
                                    <td class="col-actions">
                                        <div class="admin-row-actions">
                                            ${rq.status === 'pending' ? `
                                                <button type="button" class="btn btn-primary btn-sm" data-srq-send-tr="${escapeHtml(rq.id)}">${icon('mail', 14)} Send Official Transcript PDF</button>
                                                <button type="button" class="btn btn-danger-ghost btn-sm" data-srq-reject-tr="${escapeHtml(rq.id)}">Reject</button>
                                            ` : `<button type="button" class="btn btn-secondary btn-sm" data-srq-send-tr="${escapeHtml(rq.id)}">${icon('mail', 14)} Resend Official PDF</button>`}
                                        </div>
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="5">No official transcript requests yet.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        container.querySelectorAll('[data-srq-send-tr]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const note = prompt('Optional note from the Office of the Registrar:', '') ?? null;
                if (note === null) return;
                btn.disabled = true;
                try {
                    const res = await requestsService.sendOfficialTranscriptForRequest(btn.dataset.srqSendTr, { note });
                    showToast(res.message || 'Official Transcript PDF processed!', res.emailResult?.sent ? 'success' : 'info', 4500);
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not send official transcript PDF', 'error');
                    btn.disabled = false;
                }
            });
        });

        container.querySelectorAll('[data-srq-reject-tr]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const reason = prompt('Reason for rejecting this transcript request (shown to student):');
                if (reason === null) return;
                try {
                    await requestsService.rejectRequest(btn.dataset.srqRejectTr, reason);
                    showToast('Transcript request rejected', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not reject request', 'error');
                }
            });
        });
    }

    renderGradeSubmissionsSubTab(container, pendingSubs, compiledCount) {
        // Group pending submissions by (studentUid, semester)
        const groupMap = new Map();
        for (const s of pendingSubs) {
            const key = `${s.studentUid}__${String(s.semester || 'Fall 2026').toLowerCase()}`;
            if (!groupMap.has(key)) {
                groupMap.set(key, {
                    key,
                    studentUid: s.studentUid,
                    studentName: s.studentName,
                    studentId: s.studentId,
                    studentProgram: s.studentProgram,
                    semester: s.semester || 'Fall 2026',
                    items: []
                });
            }
            groupMap.get(key).items.push(s);
        }
        const groups = Array.from(groupMap.values());

        const computeCombinedPreview = (group) => {
            const student = this.students.find((st) => st.uid === group.studentUid);
            const termMap = new Map();
            for (const t of (student?.transcriptTerms || [])) {
                termMap.set(String(t.semester || '').toLowerCase(), {
                    semester: t.semester,
                    courses: (t.courses || []).map((c) => ({ ...c }))
                });
            }
            const gSemKey = String(group.semester || '').toLowerCase();
            if (!termMap.has(gSemKey)) {
                termMap.set(gSemKey, { semester: group.semester, courses: [] });
            }
            const targetTerm = termMap.get(gSemKey);
            for (const sub of group.items) {
                const idx = targetTerm.courses.findIndex((c) => String(c.code || '').toUpperCase() === String(sub.code || '').toUpperCase());
                const entry = { code: sub.code, credits: Number(sub.credits) || 3, gradePoints: Number(sub.gradePoints) || 0 };
                if (idx !== -1) targetTerm.courses[idx] = entry;
                else targetTerm.courses.push(entry);
            }
            const termPts = targetTerm.courses.reduce((sum, c) => sum + ((Number(c.credits) || 0) * (Number(c.gradePoints) || 0)), 0);
            const termCr = targetTerm.courses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0);
            const combinedTermGPA = termCr > 0 ? termPts / termCr : 0;

            let totalPts = 0;
            let totalCr = 0;
            for (const t of termMap.values()) {
                for (const c of t.courses) {
                    const cr = Number(c.credits) || 0;
                    totalPts += cr * (Number(c.gradePoints) || 0);
                    totalCr += cr;
                }
            }
            const projectedCGPA = totalCr > 0 ? totalPts / totalCr : 0;

            const regCourses = (student?.registeredCourseIds || [])
                .map((id) => this.courses.find((c) => c.id === id))
                .filter(Boolean);
            const submittedCodes = new Set(targetTerm.courses.map((c) => String(c.code || '').toUpperCase()));
            const awaitingCourses = regCourses.filter((c) => !submittedCodes.has(String(c.code || '').toUpperCase()));

            return {
                currentCGPA: Number(student?.cgpa || 0),
                termQualityPoints: Number(termPts.toFixed(2)),
                termCredits: termCr,
                combinedTermGPA,
                cumQualityPoints: Number(totalPts.toFixed(2)),
                cumCredits: totalCr,
                projectedCGPA,
                regCount: regCourses.length,
                submittedCount: targetTerm.courses.length,
                awaitingCourses
            };
        };

        const groupsHtml = groups.map((g) => {
            const p = computeCombinedPreview(g);
            return `
                <div class="portal-card" style="margin-bottom:1rem;">
                    <div class="card-head" style="flex-wrap:wrap;gap:0.75rem;">
                        <div>
                            <h3 class="card-title">${escapeHtml(g.studentName || 'Student')} <small class="muted-cell" style="font-weight:600;">(${escapeHtml(g.studentId || g.studentUid.slice(0, 8))})</small></h3>
                            <p class="card-subtitle">${escapeHtml(g.studentProgram || '')} &middot; <strong>${escapeHtml(g.semester)}</strong> &middot; Current Official CGPA: <strong>${p.currentCGPA.toFixed(2)}</strong></p>
                        </div>
                        <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;">
                            <span class="ticket-cat">${g.items.length} new submission${g.items.length === 1 ? '' : 's'}${p.regCount > 0 ? ` · ${p.submittedCount}/${p.regCount} reg. courses` : ''}</span>
                            <button type="button" class="btn btn-primary btn-sm" data-compile-uid="${escapeHtml(g.studentUid)}" data-compile-sem="${escapeHtml(g.semester)}">
                                ${icon('award', 15)} Combine &amp; Calculate GPA (Publish)
                            </button>
                        </div>
                    </div>

                    <div class="data-table-wrap">
                        <table class="data-table">
                            <thead><tr><th>Course</th><th>Units</th><th>Lecturer</th><th>Score</th><th>Grade</th><th>Quality Pts</th><th>Remarks</th><th class="col-actions">Action</th></tr></thead>
                            <tbody>
                                ${g.items.map((item) => {
                                    const qp = item.qualityPoints !== undefined ? Number(item.qualityPoints) : calcQualityPts(item.gradePoints, item.credits);
                                    return `
                                    <tr>
                                        <td><strong>${escapeHtml(item.code)}</strong><br><small class="muted-cell">${escapeHtml(item.title)}</small></td>
                                        <td>${escapeHtml(String(item.credits))}</td>
                                        <td>
                                            ${escapeHtml(item.lecturerName || 'Faculty')}<br>
                                            <span class="${item.lecturerType === 'adjunct' ? 'status-pill-pending' : 'status-pill-verified'}" style="font-size:0.64rem;padding:1px 6px;">${item.lecturerType === 'adjunct' ? 'Adjunct' : 'Faculty'}</span>
                                        </td>
                                        <td><strong>${escapeHtml(String(item.score))}%</strong></td>
                                        <td><strong>${escapeHtml(item.grade)}</strong> (${escapeHtml(Number(item.gradePoints).toFixed(1))})</td>
                                        <td><strong>${qp.toFixed(1)} pts</strong></td>
                                        <td><small class="muted-cell">${escapeHtml(item.remarks || '—')}</small></td>
                                        <td class="col-actions">
                                            <button type="button" class="btn btn-danger-ghost btn-sm" data-return-sub="${escapeHtml(item.id)}">Return</button>
                                        </td>
                                    </tr>
                                `;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>

                    <div class="ws-info-note" style="margin:0.85rem 0 0;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
                        <div>
                            <strong>Live Combined GPA Preview:</strong>
                            Term GPA (<strong>${escapeHtml(g.semester)}</strong>): <strong>${p.combinedTermGPA.toFixed(2)}</strong> (${p.termQualityPoints.toFixed(1)} pts &middot; ${p.termCredits} units) &nbsp;&middot;&nbsp;
                            Projected CGPA: <strong>${p.projectedCGPA.toFixed(2)} / 4.00</strong>
                            ${p.awaitingCourses.length > 0 ? `<br><small class="muted-cell">Still awaiting lecturer grades for: ${escapeHtml(p.awaitingCourses.map((c) => c.code).join(', '))}</small>` : ''}
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        const filteredLog = this.subLogFilter === 'all'
            ? this.gradeSubmissions
            : this.gradeSubmissions.filter((s) => s.status === this.subLogFilter);

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card"><span class="kpi-label">Awaiting Compilation</span><strong class="kpi-value">${pendingSubs.length}</strong><span class="kpi-meta">${groups.length} student term(s) ready</span></div>
                <div class="kpi-card"><span class="kpi-label">Compiled &amp; Published</span><strong class="kpi-value">${compiledCount}</strong><span class="kpi-meta">Added to official transcripts</span></div>
                <div class="kpi-card"><span class="kpi-label">Total Submissions</span><strong class="kpi-value">${this.gradeSubmissions.length}</strong><span class="kpi-meta">Audit trail across lecturers</span></div>
            </div>

            ${groupsHtml || '<div class="portal-card"><p class="portal-subtitle">No pending grade submissions.</p></div>'}

            <div class="portal-card" style="margin-top:1.25rem;">
                <div class="admin-toolbar">
                    <h3 class="card-title" style="margin:0;">All Grade Submissions Log</h3>
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${this.subLogFilter === 'all' ? 'active' : ''}" data-slog-filter="all">All (${this.gradeSubmissions.length})</button>
                        <button type="button" class="filter-pill ${this.subLogFilter === 'submitted' ? 'active' : ''}" data-slog-filter="submitted">Pending</button>
                        <button type="button" class="filter-pill ${this.subLogFilter === 'compiled' ? 'active' : ''}" data-slog-filter="compiled">Compiled</button>
                        <button type="button" class="filter-pill ${this.subLogFilter === 'returned' ? 'active' : ''}" data-slog-filter="returned">Returned</button>
                    </div>
                </div>
                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Student</th><th>Course &amp; Term</th><th>Lecturer</th><th>Units</th><th>Score / Grade</th><th>Quality Pts</th><th>Status</th><th>Date</th></tr></thead>
                        <tbody>
                            ${filteredLog.map((item) => {
                                const qp = item.qualityPoints !== undefined ? Number(item.qualityPoints) : calcQualityPts(item.gradePoints, item.credits);
                                return `
                                <tr>
                                    <td><strong>${escapeHtml(item.studentName || 'Student')}</strong><br><small class="muted-cell">${escapeHtml(item.studentId || '')}</small></td>
                                    <td><strong>${escapeHtml(item.code)}</strong> — ${escapeHtml(item.title)}<br><small class="muted-cell">${escapeHtml(item.semester)}</small></td>
                                    <td>${escapeHtml(item.lecturerName || 'Faculty')}</td>
                                    <td>${escapeHtml(String(item.credits || 3))}</td>
                                    <td><strong>${escapeHtml(String(item.score))}%</strong> (${escapeHtml(item.grade)} &middot; ${Number(item.gradePoints || 0).toFixed(1)})</td>
                                    <td><strong>${qp.toFixed(1)} pts</strong></td>
                                    <td>
                                        <span class="${item.status === 'compiled' ? 'status-pill-verified' : (item.status === 'returned' ? 'status-pill-rejected' : 'status-pill-pending')}">
                                            ${item.status === 'compiled' ? 'Compiled' : (item.status === 'returned' ? 'Returned' : 'Pending')}
                                        </span>
                                        ${item.status === 'returned' && item.returnReason ? `<br><small class="muted-cell">${escapeHtml(item.returnReason)}</small>` : ''}
                                    </td>
                                    <td>${escapeHtml((item.compiledAt || item.submittedAt || '').slice(0, 10))}</td>
                                </tr>
                            `;
                            }).join('') || '<tr><td colspan="8">No grade submissions recorded yet.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        container.querySelectorAll('[data-slog-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.subLogFilter = btn.dataset.slogFilter;
                this.renderGradeSubmissionsSubTab(container, pendingSubs, compiledCount);
            });
        });

        container.querySelectorAll('[data-compile-uid]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const uid = btn.dataset.compileUid;
                const semester = btn.dataset.compileSem;
                if (!confirm(`Combine submitted ${semester} grades and publish official 4.0 GPA to this student's transcript?`)) return;
                btn.disabled = true;
                try {
                    const res = await adminService.compileStudentGrades(uid, { semester });
                    showToast(res.message || 'Grades compiled and official GPA published!', 'success', 5000);
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not compile grades', 'error');
                    btn.disabled = false;
                }
            });
        });

        container.querySelectorAll('[data-return-sub]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.returnSub;
                const reason = prompt('Reason for returning this grade to the lecturer (optional):');
                if (reason === null) return;
                try {
                    const res = await adminService.returnGradeSubmission(id, reason);
                    showToast(res.message || 'Submission returned to lecturer.', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not return submission', 'error');
                }
            });
        });
    }

    renderOfficialTranscriptsSubTab(container) {
        if (!this.students.length) {
            container.innerHTML = `<div class="portal-card"><p class="portal-subtitle">No student records yet.</p></div>`;
            return;
        }
        const student = this.students.find((s) => s.uid === this.selectedStudentUid) || this.students[0];
        this.selectedStudentUid = student.uid;

        const termsHtml = (student.transcriptTerms || []).map((term) => {
            const termPts = term.qualityPoints !== undefined
                ? Number(term.qualityPoints)
                : (term.courses || []).reduce((sum, c) => sum + calcQualityPts(c.gradePoints, c.credits), 0);
            const termCr = Number(term.termCredits || 0);
            return `
            <div class="admin-term-block">
                <div class="admin-term-head">
                    <strong>${escapeHtml(term.semester)}</strong>
                    <span class="status-pill-verified">${termCr} Units &middot; ${termPts.toFixed(1)} Pts &middot; Term GPA: ${escapeHtml(Number(term.termGPA || 0).toFixed(2))}</span>
                </div>
                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Code</th><th>Title</th><th>Units</th><th>Score</th><th>Grade</th><th>GP</th><th>Quality Pts</th></tr></thead>
                        <tbody>
                            ${(term.courses || []).map((c) => {
                                const qp = c.qualityPoints !== undefined ? Number(c.qualityPoints) : calcQualityPts(c.gradePoints, c.credits);
                                return `<tr><td><strong>${escapeHtml(c.code)}</strong></td><td>${escapeHtml(c.title)}</td><td>${escapeHtml(String(c.credits))}</td><td>${escapeHtml(String(c.score))}%</td><td><strong>${escapeHtml(c.grade)}</strong></td><td>${escapeHtml(Number(c.gradePoints).toFixed(1))}</td><td><strong>${qp.toFixed(1)}</strong></td></tr>`;
                            }).join('')}
                            <tr style="background:rgba(30,58,138,0.06);font-weight:700;">
                                <td colspan="2">Term Totals</td>
                                <td>${termCr} Units</td>
                                <td colspan="3">Quality Pts: ${termPts.toFixed(1)}</td>
                                <td><strong>GPA: ${Number(term.termGPA || 0).toFixed(2)}</strong></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        }).join('');

        const totalQp = student.earnedQualityPoints !== undefined
            ? Number(student.earnedQualityPoints)
            : (student.transcriptTerms || []).reduce((sum, t) => sum + (t.qualityPoints !== undefined ? Number(t.qualityPoints) : (t.courses || []).reduce((s, c) => s + calcQualityPts(c.gradePoints, c.credits), 0)), 0);
        const totalCr = Number(student.earnedCredits || 0);

        container.innerHTML = `
            <div class="admin-split-grid">
                <div class="portal-card">
                    <h3 class="card-title">Registrar Manual Grade Override</h3>
                    <p class="card-subtitle">Direct Registrar grade entry &amp; adjustments.</p>
                    <form id="gradeEntryForm" class="admin-form-grid" style="margin-top:1rem;">
                        <div class="form-group admin-col-span-2"><label class="form-label" for="gfStudent">Select Student</label><select id="gfStudent" class="form-input">
                            ${this.students.map((s) => `<option value="${escapeHtml(s.uid)}" ${s.uid === student.uid ? 'selected' : ''}>${escapeHtml(s.profile?.name || 'Student')} (${escapeHtml(s.profile?.studentId || s.uid)})</option>`).join('')}
                        </select></div>
                        <div class="form-group"><label class="form-label" for="gfSemester">Semester</label><input id="gfSemester" class="form-input" required value="Fall 2026"></div>
                        <div class="form-group"><label class="form-label" for="gfCode">Course Code</label><input id="gfCode" class="form-input" required placeholder="e.g. CSC 301"></div>
                        <div class="form-group admin-col-span-2"><label class="form-label" for="gfTitle">Course Title</label><input id="gfTitle" class="form-input" required placeholder="Software Engineering"></div>
                        <div class="form-group"><label class="form-label" for="gfCredits">Units / Credits</label><input id="gfCredits" class="form-input" type="number" min="1" max="6" value="3" required></div>
                        <div class="form-group"><label class="form-label" for="gfLecturer">Lecturer</label><input id="gfLecturer" class="form-input" placeholder="Dr. Amara Ochieng"></div>
                        <div class="form-group admin-col-span-2"><label class="form-label" for="gfScore">Score (0–100)</label><div class="grade-score-row"><input id="gfScore" class="form-input" type="number" min="0" max="100" value="88" required><span id="gradePreviewPill" class="grade-preview-pill">A- &middot; 3.7 &middot; 11.1 pts</span></div></div>
                        <div class="admin-col-span-2"><button type="submit" class="btn btn-primary" style="width:100%;justify-content:center;">${icon('award', 16)} Save Official Grade</button></div>
                    </form>
                </div>
                <div class="portal-card">
                    <div class="card-head">
                        <div><h3 class="card-title">${escapeHtml(student.profile?.name || 'Student')}</h3><p class="card-subtitle">${escapeHtml(student.profile?.studentId || '')} &middot; ${escapeHtml(student.profile?.program || '')}</p></div>
                        <div style="display:flex;align-items:center;gap:0.65rem;flex-wrap:wrap;">
                            <div class="admin-cgpa-badge"><strong>${escapeHtml(Number(student.cgpa || 0).toFixed(2))}</strong><span>${escapeHtml(student.standing || 'Good Standing')} · ${totalQp.toFixed(1)} pts · ${totalCr} units</span></div>
                            <button type="button" class="btn btn-secondary btn-sm" id="regPrintOfficialTrBtn">${icon('printer', 14)} Official Transcript (A4)</button>
                            <button type="button" class="btn btn-primary btn-sm" id="regEmailOfficialTrBtn">${icon('mail', 14)} Email Official PDF</button>
                        </div>
                    </div>
                    ${termsHtml || '<p class="portal-subtitle">No grades recorded yet.</p>'}
                </div>
            </div>
        `;
        const scoreInput = document.getElementById('gfScore');
        const creditsInput = document.getElementById('gfCredits');
        const pill = document.getElementById('gradePreviewPill');
        const sync = () => {
            if (scoreInput && pill) {
                const g = previewGrade(scoreInput.value);
                const cr = Number(creditsInput?.value) || 3;
                const qp = calcQualityPts(g.points, cr);
                pill.textContent = `${g.letter} · ${g.points.toFixed(1)} · ${qp.toFixed(1)} pts`;
            }
        };
        scoreInput?.addEventListener('input', sync);
        creditsInput?.addEventListener('input', sync);
        sync();
        document.getElementById('gfStudent')?.addEventListener('change', (e) => { this.selectedStudentUid = e.target.value; this.renderOfficialTranscriptsSubTab(container); });
        document.getElementById('regPrintOfficialTrBtn')?.addEventListener('click', () => {
            printOfficialTranscript({
                student: student.profile || {},
                cgpa: student.cgpa || 0,
                totalCredits: student.earnedCredits || 0,
                totalQualityPoints: totalQp,
                standing: student.standing || 'Good Standing',
                verificationCode: `SVU-TR-${String(student.uid || '').slice(0, 8).toUpperCase()}`,
                generatedAt: new Date().toISOString(),
                terms: (student.transcriptTerms || []).map((t) => ({
                    semester: t.semester,
                    courses: t.courses || [],
                    termGPA: t.termGPA || 0,
                    termCredits: t.termCredits || 0,
                    qualityPoints: t.qualityPoints !== undefined ? t.qualityPoints : (t.courses || []).reduce((s, c) => s + calcQualityPts(c.gradePoints, c.credits), 0)
                }))
            });
        });
        document.getElementById('regEmailOfficialTrBtn')?.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            const note = prompt(`Optional note to send with ${student.profile?.name || 'this student'}'s Official Transcript PDF:`, '') ?? null;
            if (note === null) return;
            btn.disabled = true;
            try {
                const res = await requestsService.sendDirectOfficialTranscript(student.uid, { note });
                showToast(res.message || 'Official Transcript PDF emailed!', res.emailResult?.sent ? 'success' : 'info', 4500);
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not email official transcript PDF', 'error');
            } finally {
                btn.disabled = false;
            }
        });
        document.getElementById('gradeEntryForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const res = await adminService.recordGrade(this.selectedStudentUid, {
                    semester: document.getElementById('gfSemester').value.trim(),
                    code: document.getElementById('gfCode').value.trim(),
                    title: document.getElementById('gfTitle').value.trim(),
                    credits: Number(document.getElementById('gfCredits').value) || 3,
                    lecturer: document.getElementById('gfLecturer').value.trim() || 'Faculty',
                    score: Number(document.getElementById('gfScore').value)
                });
                showToast(`Grade saved — CGPA: ${Number(res.cgpa).toFixed(2)}`, 'success');
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not record grade', 'error');
            }
        });
    }

    /* ---- SHARED: SUPPORT QUEUE ---- */
    renderTicketsTab(container) {
        const filtered = this.ticketFilter === 'all' ? this.tickets : this.tickets.filter((t) => t.status === this.ticketFilter);
        container.innerHTML = `
            <div class="portal-card">
                <div class="admin-toolbar"><div class="admin-filter-pills">
                    ${['all', 'open', 'in_progress', 'resolved', 'closed'].map((st) => `<button type="button" class="filter-pill ${this.ticketFilter === st ? 'active' : ''}" data-tkt-filter="${st}">${formatStatusLabel(st)}</button>`).join('')}
                </div></div>
                <div class="ticket-list">
                    ${filtered.map((t) => `
                        <article class="ticket-card">
                            <div class="ticket-card-top">
                                <div>
                                    <div class="ticket-meta-row"><span class="ticket-no">${escapeHtml(t.ticketNo)}</span><span class="ticket-cat">${escapeHtml(t.category)}</span><span class="ticket-priority-${escapeHtml(t.priority)}">${escapeHtml(formatStatusLabel(t.priority))}</span></div>
                                    <h4 class="ticket-subject">${escapeHtml(t.subject)}</h4>
                                    <small class="muted-cell">From ${escapeHtml(t.userName)} (${escapeHtml(t.userEmail)}) &middot; ${escapeHtml((t.createdAt || '').slice(0, 10))}</small>
                                </div>
                                <select class="form-input ticket-status-select" data-tkt-status="${escapeHtml(t.id)}" aria-label="Ticket status">
                                    ${['open', 'in_progress', 'resolved', 'closed'].map((st) => `<option value="${st}" ${t.status === st ? 'selected' : ''}>${formatStatusLabel(st)}</option>`).join('')}
                                </select>
                            </div>
                            <p class="ticket-desc">${escapeHtml(t.description)}</p>
                            ${(t.replies || []).length ? `<div class="ticket-thread">${t.replies.map((r) => `<div class="ticket-reply is-staff"><div class="ticket-reply-head"><strong>${escapeHtml(r.authorName)}</strong><span>${escapeHtml(formatStatusLabel(r.authorRole))} &middot; ${escapeHtml((r.createdAt || '').slice(0, 10))}</span></div><p>${escapeHtml(r.message)}</p></div>`).join('')}</div>` : ''}
                            <form class="ticket-reply-form" data-admin-reply-form="${escapeHtml(t.id)}">
                                <input class="form-input" type="text" placeholder="Write a reply..." required>
                                <button type="submit" class="btn btn-primary btn-sm">Reply</button>
                            </form>
                        </article>
                    `).join('') || '<p class="portal-subtitle">No support tickets in this queue.</p>'}
                </div>
            </div>
        `;
        container.querySelectorAll('[data-tkt-filter]').forEach((btn) => {
            btn.addEventListener('click', () => { this.ticketFilter = btn.dataset.tktFilter; this.renderTicketsTab(container); });
        });
        container.querySelectorAll('[data-tkt-status]').forEach((sel) => {
            sel.addEventListener('change', async () => {
                try {
                    await helpdeskService.updateTicket(sel.dataset.tktStatus, { status: sel.value });
                    showToast(`Updated to ${formatStatusLabel(sel.value)}`, 'success');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not update ticket', 'error');
                }
            });
        });
        container.querySelectorAll('[data-admin-reply-form]').forEach((form) => {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const input = form.querySelector('input');
                const message = input?.value.trim();
                if (!message) return;
                try {
                    await helpdeskService.replyTicket(form.dataset.adminReplyForm, message, this.role);
                    showToast('Reply sent', 'success');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not post reply', 'error');
                }
            });
        });
    }

    /* ---- REGISTRAR: FULL-YEAR ACADEMIC CALENDAR (Sept–Aug) & 5-DAY ORIENTATION PROGRAM ---- */
    renderCalendarOrientationTab(container) {
        const sub = this.calOriSubTab || 'calendar';
        const events = Array.isArray(this.academicCalendar?.events) ? this.academicCalendar.events : [];
        const oriDays = Array.isArray(this.orientationProgram?.days) ? this.orientationProgram.days : [];
        const totalSessions = oriDays.reduce((sum, d) => sum + ((d.sessions || []).length), 0);

        container.innerHTML = `
            <div class="admin-filter-pills" style="margin-bottom:1rem;">
                <button type="button" class="filter-pill ${sub === 'calendar' ? 'active' : ''}" data-calori-sub="calendar">${icon('calendar', 14)} Academic Calendar · Sept–Aug (${events.length})</button>
                <button type="button" class="filter-pill ${sub === 'orientation' ? 'active' : ''}" data-calori-sub="orientation">${icon('clipboardList', 14)} 5-Day Orientation Program · Mon–Fri (${totalSessions} sessions)</button>
            </div>
            <div id="calOriSubBody"></div>
        `;

        container.querySelectorAll('[data-calori-sub]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.calOriSubTab = btn.dataset.caloriSub;
                this.renderCalendarOrientationTab(container);
            });
        });

        const subBody = document.getElementById('calOriSubBody');
        if (!subBody) return;
        if (sub === 'orientation') this.renderOrientationSubTab(subBody);
        else this.renderCalendarSubTab(subBody);
    }

    renderCalendarSubTab(container) {
        const cal = this.academicCalendar || { academicYear: '2026/2027', events: [] };
        const events = Array.isArray(cal.events) ? [...cal.events] : [];
        const trimesters = ['Fall 2026', 'Spring 2027', 'Summer 2027'];
        for (const ev of events) {
            if (ev.trimester && !trimesters.includes(ev.trimester)) trimesters.push(ev.trimester);
        }

        const fallCount = events.filter((e) => e.trimester === 'Fall 2026').length;
        const springCount = events.filter((e) => e.trimester === 'Spring 2027').length;
        const summerCount = events.filter((e) => e.trimester === 'Summer 2027').length;
        const breakCount = events.filter((e) => e.category === 'Recess / Break' || e.category === 'Public Holiday').length;

        const q = this.calSearch.trim().toLowerCase();
        const filtered = events.filter((e) => {
            const trimOk = this.calTrimesterFilter === 'all' || e.trimester === this.calTrimesterFilter;
            const catOk = this.calCategoryFilter === 'all' || e.category === this.calCategoryFilter;
            const textOk = !q || `${e.title} ${e.description} ${e.category} ${e.trimester} ${e.audience}`.toLowerCase().includes(q);
            return trimOk && catOk && textOk;
        }).sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));

        const fmtRange = (s, e) => {
            const f = (iso) => {
                if (!iso) return '';
                const d = new Date(`${iso}T00:00:00`);
                return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            };
            return !e || e === s ? f(s) : `${f(s)} – ${f(e)}`;
        };

        const badgeClass = (cat) => {
            if (cat === 'Recess / Break' || cat === 'Orientation') return 'status-pill-pending';
            if (cat === 'Public Holiday' || cat === 'Examinations') return 'status-pill-rejected';
            if (cat === 'Finance' || cat === 'Registration' || cat === 'Graduation') return 'status-pill-verified';
            return 'ticket-cat';
        };

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card"><span class="kpi-label">Total Year Events</span><strong class="kpi-value">${events.length}</strong><span class="kpi-meta">${escapeHtml(cal.academicYear || '2026/2027')} (Sept – Aug)</span></div>
                <div class="kpi-card"><span class="kpi-label">Fall · Spring · Summer</span><strong class="kpi-value">${fallCount} · ${springCount} · ${summerCount}</strong><span class="kpi-meta">3 Trimesters · 14 weeks each</span></div>
                <div class="kpi-card"><span class="kpi-label">Recesses &amp; Holidays</span><strong class="kpi-value">${breakCount}</strong><span class="kpi-meta">Kenyan holidays &amp; breaks</span></div>
                <div class="kpi-card kpi-card-highlight"><span class="kpi-label">Admission Pack</span><strong class="kpi-value">Auto-Attached</strong><span class="kpi-meta">Included with Offer Letters</span></div>
            </div>

            <div class="portal-card">
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:0.9rem;">
                    <div>
                        <h3 class="card-title" style="margin:0;">${escapeHtml(cal.title || 'Full-Year Trimester Academic Calendar')}</h3>
                        <p class="card-subtitle" style="margin:0.15rem 0 0;">${escapeHtml(cal.subtitle || 'September – August · Fall, Spring & Summer Trimesters')}</p>
                    </div>
                    <div class="admin-row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" id="printAdminCalBtn">${icon('printer', 14)} Print Academic Calendar (A4 PDF)</button>
                        <button type="button" class="btn btn-primary btn-sm" id="addCalEventBtn">${icon('plus', 14)} Add Calendar Event</button>
                    </div>
                </div>

                <div class="admin-toolbar">
                    <div class="admin-search-wrap">
                        ${icon('search', 16)}
                        <input type="text" id="calSearchInput" class="form-input" placeholder="Search event, holiday, recess, exam..." value="${escapeHtml(this.calSearch)}">
                    </div>
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${this.calTrimesterFilter === 'all' ? 'active' : ''}" data-cal-trim="all">All Trimesters</button>
                        ${trimesters.map((t) => `<button type="button" class="filter-pill ${this.calTrimesterFilter === t ? 'active' : ''}" data-cal-trim="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join('')}
                    </div>
                </div>

                <div class="admin-filter-pills" style="margin-bottom:0.85rem;flex-wrap:wrap;">
                    <button type="button" class="filter-pill ${this.calCategoryFilter === 'all' ? 'active' : ''}" data-cal-cat="all">All Categories</button>
                    ${this.calendarCategories.map((c) => `<button type="button" class="filter-pill ${this.calCategoryFilter === c ? 'active' : ''}" data-cal-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Date(s)</th>
                                <th>Trimester</th>
                                <th>Category</th>
                                <th>Event / Academic Milestone</th>
                                <th class="col-actions">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${filtered.map((ev) => `
                                <tr>
                                    <td><span class="td-primary">${escapeHtml(fmtRange(ev.startDate, ev.endDate))}</span></td>
                                    <td><span class="td-meta">${escapeHtml(ev.trimester)}</span></td>
                                    <td><span class="${badgeClass(ev.category)}">${escapeHtml(ev.category)}</span></td>
                                    <td>
                                        <div class="td-stack">
                                            <span class="td-primary">${escapeHtml(ev.title)}</span>
                                            ${ev.description ? `<span class="td-sub">${escapeHtml(ev.description)}</span>` : ''}
                                            <span class="td-meta">Applies to: ${escapeHtml(ev.audience || 'All Students')}</span>
                                        </div>
                                    </td>
                                    <td class="col-actions">
                                        <div class="admin-row-actions">
                                            <button type="button" class="btn btn-secondary btn-sm" data-cal-edit="${escapeHtml(ev.id)}">Edit</button>
                                            <button type="button" class="btn btn-danger-ghost btn-sm" data-cal-del="${escapeHtml(ev.id)}">${icon('trash', 14)}</button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="5">No calendar events match this filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('printAdminCalBtn')?.addEventListener('click', () => {
            if (this.academicCalendar) printAcademicCalendar(this.academicCalendar);
        });
        document.getElementById('addCalEventBtn')?.addEventListener('click', () => this.openCalendarEventModal(null));
        document.getElementById('calSearchInput')?.addEventListener('input', (e) => {
            this.calSearch = e.target.value;
            this.renderCalendarSubTab(container);
            const f = document.getElementById('calSearchInput');
            f?.focus();
            f?.setSelectionRange(f.value.length, f.value.length);
        });
        container.querySelectorAll('[data-cal-trim]').forEach((btn) => {
            btn.addEventListener('click', () => { this.calTrimesterFilter = btn.dataset.calTrim; this.renderCalendarSubTab(container); });
        });
        container.querySelectorAll('[data-cal-cat]').forEach((btn) => {
            btn.addEventListener('click', () => { this.calCategoryFilter = btn.dataset.calCat; this.renderCalendarSubTab(container); });
        });
        container.querySelectorAll('[data-cal-edit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const ev = events.find((e) => e.id === btn.dataset.calEdit);
                if (ev) this.openCalendarEventModal(ev);
            });
        });
        container.querySelectorAll('[data-cal-del]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const ev = events.find((e) => e.id === btn.dataset.calDel);
                if (!ev || !confirm(`Delete calendar event "${ev.title}"?`)) return;
                try {
                    const res = await adminService.deleteAcademicCalendarEvent(ev.id);
                    this.academicCalendar = res.calendar;
                    showToast('Calendar event deleted', 'info');
                    this.renderCalendarSubTab(container);
                } catch (err) {
                    showToast(err.message || 'Could not delete event', 'error');
                }
            });
        });
    }

    openCalendarEventModal(existing = null) {
        const root = document.getElementById('userModalRoot');
        if (!root) return;
        const ev = existing || {
            trimester: 'Fall 2026',
            startDate: '2026-09-07',
            endDate: '2026-09-07',
            title: '',
            category: 'Academic',
            audience: 'All Students',
            description: ''
        };
        const trimesters = ['Fall 2026', 'Spring 2027', 'Summer 2027'];

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="calEvBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:560px;">
                    <div class="admin-modal-head">
                        <h3>${existing ? 'Edit Calendar Event' : 'Add Academic Calendar Event'}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeCalEvModal">${icon('x', 16)}</button>
                    </div>
                    <form id="calEventForm" class="admin-form">
                        <div class="admin-form-grid">
                            <div class="form-group">
                                <label>Trimester *</label>
                                <select id="calEvTrimester" class="form-input">
                                    ${trimesters.map((t) => `<option value="${escapeHtml(t)}" ${ev.trimester === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Category *</label>
                                <select id="calEvCategory" class="form-input">
                                    ${this.calendarCategories.map((c) => `<option value="${escapeHtml(c)}" ${ev.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label>Start Date *</label>
                                <input type="date" id="calEvStart" class="form-input" value="${escapeHtml(ev.startDate || '')}" required>
                            </div>
                            <div class="form-group">
                                <label>End Date</label>
                                <input type="date" id="calEvEnd" class="form-input" value="${escapeHtml(ev.endDate || ev.startDate || '')}">
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Event Title *</label>
                            <input type="text" id="calEvTitle" class="form-input" value="${escapeHtml(ev.title || '')}" placeholder="e.g. Mid-Semester Examinations" required>
                        </div>
                        <div class="form-group">
                            <label>Applies To</label>
                            <input type="text" id="calEvAudience" class="form-input" value="${escapeHtml(ev.audience || 'All Students')}" placeholder="All Students, Faculty, New Cohort...">
                        </div>
                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="calEvDesc" class="form-input" rows="3" placeholder="Brief official description for students and staff...">${escapeHtml(ev.description || '')}</textarea>
                        </div>
                        <div class="admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelCalEvModal">Cancel</button>
                            <button type="submit" class="btn btn-primary">${existing ? 'Save Changes' : 'Add Event'}</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeCalEvModal')?.addEventListener('click', close);
        document.getElementById('cancelCalEvModal')?.addEventListener('click', close);
        document.getElementById('calEvBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'calEvBackdrop') close(); });
        document.getElementById('calEventForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const res = await adminService.saveAcademicCalendarEvent({
                    ...(existing ? { id: existing.id } : {}),
                    trimester: document.getElementById('calEvTrimester').value,
                    category: document.getElementById('calEvCategory').value,
                    startDate: document.getElementById('calEvStart').value,
                    endDate: document.getElementById('calEvEnd').value || document.getElementById('calEvStart').value,
                    title: document.getElementById('calEvTitle').value.trim(),
                    audience: document.getElementById('calEvAudience').value.trim(),
                    description: document.getElementById('calEvDesc').value.trim()
                });
                this.academicCalendar = res.calendar;
                close();
                showToast(existing ? 'Calendar event updated!' : 'Calendar event added!', 'success');
                const subBody = document.getElementById('calOriSubBody');
                if (subBody) this.renderCalendarSubTab(subBody);
            } catch (err) {
                showToast(err.message || 'Could not save calendar event', 'error');
            }
        });
    }

    renderOrientationSubTab(container) {
        const ori = this.orientationProgram || { title: 'New Students’ 5-Day Orientation Program', days: [], reportingChecklist: [], contacts: [] };
        const days = Array.isArray(ori.days) ? ori.days : [];
        const visibleDays = days.filter((d) => this.oriDayFilter === 'all' || String(d.dayNumber) === String(this.oriDayFilter));
        const dayColors = ['#0f1b3d', '#1e3a8a', '#b45309', '#1e3a8a', '#0f1b3d'];

        container.innerHTML = `
            <div style="background:linear-gradient(135deg,#0f1b3d 0%,#1e3a8a 100%);color:#fff;padding:1.25rem 1.4rem;border-radius:14px;border-left:5px solid #f59e0b;margin-bottom:1rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;">
                <div style="max-width:680px;">
                    <div style="font-size:0.7rem;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#fde68a;">Mandatory Pre-Reporting Week · Monday to Friday</div>
                    <h3 style="margin:0.2rem 0;font-size:1.2rem;color:#fff;">${escapeHtml(ori.title || 'New Students’ 5-Day Orientation Program')}</h3>
                    <p style="margin:0;font-size:0.84rem;color:rgba(255,255,255,0.86);">${escapeHtml(ori.subtitle || '')}</p>
                </div>
                <div class="admin-row-actions">
                    <button type="button" class="btn btn-secondary btn-sm" id="editOriOverviewBtn">${icon('fileText', 14)} Edit Overview &amp; Checklist</button>
                    <button type="button" class="btn btn-secondary btn-sm" id="addOriSessionBtn">${icon('plus', 14)} Add Session</button>
                    <button type="button" class="btn ws-btn-gold btn-sm" id="printAdminOriBtn">${icon('printer', 14)} Print Orientation (A4 PDF)</button>
                </div>
            </div>

            <div class="admin-filter-pills" style="margin-bottom:1rem;flex-wrap:wrap;">
                <button type="button" class="filter-pill ${this.oriDayFilter === 'all' ? 'active' : ''}" data-ori-day="all">All 5 Days</button>
                ${days.map((d) => `<button type="button" class="filter-pill ${String(this.oriDayFilter) === String(d.dayNumber) ? 'active' : ''}" data-ori-day="${d.dayNumber}">${escapeHtml(d.dayLabel)} · ${escapeHtml(d.weekday)} (${(d.sessions || []).length})</button>`).join('')}
            </div>

            ${visibleDays.map((day) => `
                <div class="portal-card" style="padding:0;overflow:hidden;margin-bottom:1rem;">
                    <div style="background:${dayColors[(day.dayNumber - 1) % dayColors.length]};color:#fff;padding:0.85rem 1.15rem;display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;">
                        <div>
                            <span style="display:inline-block;background:rgba(253,230,138,0.2);border:1px solid #fde68a;color:#fde68a;font-size:0.68rem;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;padding:0.12rem 0.55rem;border-radius:99px;margin-bottom:0.2rem;">${escapeHtml(day.dayLabel)} · ${escapeHtml(day.weekday)}</span>
                            <h4 style="margin:0;font-size:0.98rem;color:#fff;">${escapeHtml(day.theme)}</h4>
                            ${day.summary ? `<p style="margin:0.15rem 0 0;font-size:0.78rem;color:rgba(255,255,255,0.82);">${escapeHtml(day.summary)}</p>` : ''}
                        </div>
                        <button type="button" class="btn btn-secondary btn-sm" data-ori-add-day="${day.dayNumber}">${icon('plus', 13)} Session</button>
                    </div>
                    <div class="data-table-wrap" style="padding:0.4rem 0.7rem;">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th style="width:118px;">Time</th>
                                    <th>Session / Activity</th>
                                    <th>Venue</th>
                                    <th>Office</th>
                                    <th class="col-actions">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${(day.sessions || []).map((s) => `
                                    <tr>
                                        <td><span class="td-primary" style="color:#1e3a8a;white-space:nowrap;">${escapeHtml(s.startTime)} – ${escapeHtml(s.endTime)}</span></td>
                                        <td>
                                            <div class="td-stack">
                                                <span class="td-primary">${escapeHtml(s.title)}</span>
                                                ${s.description ? `<span class="td-sub">${escapeHtml(s.description)}</span>` : ''}
                                            </div>
                                        </td>
                                        <td>${escapeHtml(s.venue)}</td>
                                        <td><span class="td-meta">${escapeHtml(s.office)}</span></td>
                                        <td class="col-actions">
                                            <div class="admin-row-actions">
                                                <button type="button" class="btn btn-secondary btn-sm" data-ori-edit="${day.dayNumber}:${escapeHtml(s.id)}">Edit</button>
                                                <button type="button" class="btn btn-danger-ghost btn-sm" data-ori-del="${day.dayNumber}:${escapeHtml(s.id)}">${icon('trash', 14)}</button>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('') || '<tr><td colspan="5">No sessions scheduled yet for this day.</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>
            `).join('')}

            <div class="admin-form-grid" style="margin-top:0.5rem;">
                <div class="portal-card">
                    <h4 style="margin:0 0 0.5rem;">Mandatory Reporting Checklist</h4>
                    <ol style="padding-left:1.25rem;font-size:0.86rem;line-height:1.6;">
                        ${(ori.reportingChecklist || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}
                    </ol>
                </div>
                <div class="portal-card">
                    <h4 style="margin:0 0 0.5rem;">Key Orientation Contacts</h4>
                    <div style="display:flex;flex-direction:column;gap:0.5rem;font-size:0.84rem;">
                        ${(ori.contacts || []).map((c) => `
                            <div style="border-bottom:1px solid var(--color-border);padding-bottom:0.4rem;">
                                <strong>${escapeHtml(c.office)}</strong><br>
                                <span style="color:#1e3a8a;">${escapeHtml(c.phone)} &middot; ${escapeHtml(c.email)}</span><br>
                                <span class="td-meta">${escapeHtml(c.location || '')}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        document.getElementById('printAdminOriBtn')?.addEventListener('click', () => {
            if (this.orientationProgram) printOrientationProgram(this.orientationProgram);
        });
        document.getElementById('editOriOverviewBtn')?.addEventListener('click', () => this.openOrientationOverviewModal());
        document.getElementById('addOriSessionBtn')?.addEventListener('click', () => this.openOrientationSessionModal(this.oriDayFilter === 'all' ? 1 : Number(this.oriDayFilter), null));
        container.querySelectorAll('[data-ori-day]').forEach((btn) => {
            btn.addEventListener('click', () => { this.oriDayFilter = btn.dataset.oriDay; this.renderOrientationSubTab(container); });
        });
        container.querySelectorAll('[data-ori-add-day]').forEach((btn) => {
            btn.addEventListener('click', () => this.openOrientationSessionModal(Number(btn.dataset.oriAddDay), null));
        });
        container.querySelectorAll('[data-ori-edit]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const [dayNum, sessId] = btn.dataset.oriEdit.split(':');
                const day = days.find((d) => String(d.dayNumber) === dayNum);
                const sess = day?.sessions?.find((s) => s.id === sessId);
                if (sess) this.openOrientationSessionModal(Number(dayNum), sess);
            });
        });
        container.querySelectorAll('[data-ori-del]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const [dayNum, sessId] = btn.dataset.oriDel.split(':');
                if (!confirm('Remove this orientation session?')) return;
                const nextDays = days.map((d) => String(d.dayNumber) === dayNum
                    ? { ...d, sessions: (d.sessions || []).filter((s) => s.id !== sessId) }
                    : d);
                try {
                    const res = await adminService.saveOrientationProgram({ ...ori, days: nextDays });
                    this.orientationProgram = res.orientation;
                    showToast('Session removed', 'info');
                    this.renderOrientationSubTab(container);
                } catch (err) {
                    showToast(err.message || 'Could not remove session', 'error');
                }
            });
        });
    }

    openOrientationOverviewModal() {
        const root = document.getElementById('userModalRoot');
        if (!root || !this.orientationProgram) return;
        const ori = this.orientationProgram;

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="oriOvBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:620px;max-height:90vh;overflow:auto;">
                    <div class="admin-modal-head">
                        <h3>Edit Orientation Overview &amp; Checklist</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeOriOvModal">${icon('x', 16)}</button>
                    </div>
                    <form id="oriOverviewForm" class="admin-form">
                        <div class="form-group">
                            <label>Program Title *</label>
                            <input type="text" id="oriTitle" class="form-input" value="${escapeHtml(ori.title || '')}" required>
                        </div>
                        <div class="form-group">
                            <label>Subtitle</label>
                            <input type="text" id="oriSubtitle" class="form-input" value="${escapeHtml(ori.subtitle || '')}">
                        </div>
                        <div class="form-group">
                            <label>Dress Code</label>
                            <input type="text" id="oriDress" class="form-input" value="${escapeHtml(ori.dressCode || '')}">
                        </div>
                        <div class="form-group">
                            <label>Welcome Message</label>
                            <textarea id="oriWelcome" class="form-input" rows="4">${escapeHtml(ori.welcomeMessage || '')}</textarea>
                        </div>
                        <div class="form-group">
                            <label>Mandatory Reporting Checklist (one item per line)</label>
                            <textarea id="oriChecklist" class="form-input" rows="6">${escapeHtml((ori.reportingChecklist || []).join('\n'))}</textarea>
                        </div>
                        <div class="admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelOriOvModal">Cancel</button>
                            <button type="submit" class="btn btn-primary">Save Orientation Program</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeOriOvModal')?.addEventListener('click', close);
        document.getElementById('cancelOriOvModal')?.addEventListener('click', close);
        document.getElementById('oriOvBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'oriOvBackdrop') close(); });
        document.getElementById('oriOverviewForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            try {
                const res = await adminService.saveOrientationProgram({
                    ...ori,
                    title: document.getElementById('oriTitle').value.trim(),
                    subtitle: document.getElementById('oriSubtitle').value.trim(),
                    dressCode: document.getElementById('oriDress').value.trim(),
                    welcomeMessage: document.getElementById('oriWelcome').value.trim(),
                    reportingChecklist: document.getElementById('oriChecklist').value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
                });
                this.orientationProgram = res.orientation;
                close();
                showToast('Orientation overview updated!', 'success');
                const subBody = document.getElementById('calOriSubBody');
                if (subBody) this.renderOrientationSubTab(subBody);
            } catch (err) {
                showToast(err.message || 'Could not update orientation program', 'error');
            }
        });
    }

    openOrientationSessionModal(dayNumber = 1, existing = null) {
        const root = document.getElementById('userModalRoot');
        if (!root || !this.orientationProgram) return;
        const ori = this.orientationProgram;
        const days = Array.isArray(ori.days) ? ori.days : [];
        const sess = existing || { startTime: '09:00', endTime: '10:30', title: '', venue: '', office: '', description: '' };

        root.innerHTML = `
            <div class="admin-modal-backdrop" id="oriSessBackdrop">
                <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:540px;">
                    <div class="admin-modal-head">
                        <h3>${existing ? 'Edit Orientation Session' : 'Add Orientation Session'}</h3>
                        <button type="button" class="btn btn-secondary btn-sm" id="closeOriSessModal">${icon('x', 16)}</button>
                    </div>
                    <form id="oriSessionForm" class="admin-form">
                        <div class="form-group">
                            <label>Orientation Day *</label>
                            <select id="oriSessDay" class="form-input">
                                ${days.map((d) => `<option value="${d.dayNumber}" ${Number(d.dayNumber) === Number(dayNumber) ? 'selected' : ''}>${escapeHtml(d.dayLabel)} · ${escapeHtml(d.weekday)} — ${escapeHtml(d.theme)}</option>`).join('')}
                            </select>
                        </div>
                        <div class="admin-form-grid">
                            <div class="form-group">
                                <label>Start Time *</label>
                                <input type="time" id="oriSessStart" class="form-input" value="${escapeHtml(sess.startTime || '09:00')}" required>
                            </div>
                            <div class="form-group">
                                <label>End Time *</label>
                                <input type="time" id="oriSessEnd" class="form-input" value="${escapeHtml(sess.endTime || '10:30')}" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Session Title *</label>
                            <input type="text" id="oriSessTitle" class="form-input" value="${escapeHtml(sess.title || '')}" placeholder="e.g. Library & E-Resources Tour" required>
                        </div>
                        <div class="admin-form-grid">
                            <div class="form-group">
                                <label>Venue *</label>
                                <input type="text" id="oriSessVenue" class="form-input" value="${escapeHtml(sess.venue || '')}" placeholder="e.g. Main Library Commons" required>
                            </div>
                            <div class="form-group">
                                <label>Facilitating Office *</label>
                                <input type="text" id="oriSessOffice" class="form-input" value="${escapeHtml(sess.office || '')}" placeholder="e.g. Chief Librarian" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="oriSessDesc" class="form-input" rows="3">${escapeHtml(sess.description || '')}</textarea>
                        </div>
                        <div class="admin-form-actions">
                            <button type="button" class="btn btn-secondary" id="cancelOriSessModal">Cancel</button>
                            <button type="submit" class="btn btn-primary">${existing ? 'Save Session' : 'Add Session'}</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        const close = () => { root.innerHTML = ''; };
        document.getElementById('closeOriSessModal')?.addEventListener('click', close);
        document.getElementById('cancelOriSessModal')?.addEventListener('click', close);
        document.getElementById('oriSessBackdrop')?.addEventListener('click', (e) => { if (e.target.id === 'oriSessBackdrop') close(); });
        document.getElementById('oriSessionForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const targetDay = Number(document.getElementById('oriSessDay').value);
            const newSess = {
                id: existing?.id || `d${targetDay}-s${Date.now().toString(36)}`,
                startTime: document.getElementById('oriSessStart').value,
                endTime: document.getElementById('oriSessEnd').value,
                title: document.getElementById('oriSessTitle').value.trim(),
                venue: document.getElementById('oriSessVenue').value.trim(),
                office: document.getElementById('oriSessOffice').value.trim(),
                description: document.getElementById('oriSessDesc').value.trim()
            };
            const nextDays = days.map((d) => {
                const cleaned = (d.sessions || []).filter((s) => !existing || s.id !== existing.id);
                if (Number(d.dayNumber) === targetDay) {
                    cleaned.push(newSess);
                }
                return { ...d, sessions: cleaned };
            });
            try {
                const res = await adminService.saveOrientationProgram({ ...ori, days: nextDays });
                this.orientationProgram = res.orientation;
                close();
                showToast(existing ? 'Session updated!' : 'Session added!', 'success');
                const subBody = document.getElementById('calOriSubBody');
                if (subBody) this.renderOrientationSubTab(subBody);
            } catch (err) {
                showToast(err.message || 'Could not save session', 'error');
            }
        });
    }

    renderIctPasswordResetCard() {
        const pwdReqs = this.serviceRequests.filter((r) => r.type === 'password_reset');
        const pendingCount = pwdReqs.filter((r) => r.status === 'pending').length;
        return `
            <div class="portal-card" style="margin-top:1.15rem;">
                <div class="card-head" style="margin-bottom:0.75rem;">
                    <div>
                        <h3 class="card-title" style="margin:0;">Incoming Password &amp; Account Reset Requests (${pendingCount} Pending)</h3>
                        <p class="card-subtitle" style="margin:0.15rem 0 0;">Pending password reset requests</p>
                    </div>
                </div>
                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Ref &amp; Date</th><th>Account / User</th><th>Send Credentials To</th><th>Note</th><th>Status</th><th class="col-actions">ICT Action</th></tr></thead>
                        <tbody>
                            ${pwdReqs.map((rq) => `
                                <tr>
                                    <td><div class="td-stack"><strong>${escapeHtml(rq.referenceNo)}</strong><span class="td-meta">${escapeHtml((rq.createdAt || '').slice(0, 10))}</span></div></td>
                                    <td><div class="td-stack"><span class="td-primary">${escapeHtml(rq.fullName || 'Portal User')}</span><span class="td-meta"><code>${escapeHtml(rq.schoolEmail || rq.studentId || '—')}</code></span></div></td>
                                    <td><code>${escapeHtml(rq.emailSentTo || rq.personalEmail || 'Lookup on reset')}</code></td>
                                    <td><span class="td-meta">${escapeHtml(rq.note || '—')}</span></td>
                                    <td>
                                        <span class="${rq.status === 'fulfilled' ? 'status-pill-verified' : (rq.status === 'rejected' ? 'status-pill-rejected' : 'status-pill-pending')}">
                                            ${rq.status === 'fulfilled' ? 'Reset & Emailed ✓' : (rq.status === 'rejected' ? 'Rejected' : 'Pending ICT')}
                                        </span>
                                        ${rq.emailError ? `<div class="td-meta" style="color:#dc2626;">${escapeHtml(rq.emailError)}</div>` : ''}
                                    </td>
                                    <td class="col-actions">
                                        <div class="admin-row-actions">
                                            ${rq.status === 'pending' ? `
                                                <button type="button" class="btn btn-primary btn-sm" data-srq-reset-pw="${escapeHtml(rq.id)}">${icon('mail', 14)} Reset &amp; Email Password</button>
                                                <button type="button" class="btn btn-danger-ghost btn-sm" data-srq-reject-ict="${escapeHtml(rq.id)}">Reject</button>
                                            ` : `<span class="td-meta">${escapeHtml((rq.fulfilledAt || '').slice(0, 10))}</span>`}
                                        </div>
                                    </td>
                                </tr>
                            `).join('') || '<tr><td colspan="6">No pending password or account reset requests right now.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    bindIctPasswordResetCard(container) {
        container.querySelectorAll('[data-srq-reset-pw]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const rq = this.serviceRequests.find((r) => r.id === btn.dataset.srqResetPw);
                if (!rq) return;
                if (!confirm(`Reset password for ${rq.schoolEmail || rq.fullName} and email new credentials to ${rq.personalEmail || 'their registered personal email'}?`)) return;
                btn.disabled = true;
                try {
                    const res = await requestsService.fulfillPasswordReset(rq.id, {});
                    showToast(res.message || 'Password reset & emailed!', res.emailResult?.sent ? 'success' : 'info', 4500);
                    this.showSecretModal('Password reset completed', [
                        { label: 'University Email', value: rq.schoolEmail || rq.fullName },
                        { label: 'New Temporary Password', value: res.temporaryPassword },
                        ...(res.emailSentTo ? [{ label: 'Emailed To', value: res.emailResult?.sent ? `Sent to ${res.emailSentTo}` : `Not sent (${res.emailSentTo})` }] : [])
                    ], res.emailResult?.sent ? `Updated credentials were emailed directly to ${res.emailSentTo}.` : 'Copy and share securely.');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not reset password', 'error');
                    btn.disabled = false;
                }
            });
        });

        container.querySelectorAll('[data-srq-reject-ict]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const reason = prompt('Optional reason for rejecting this reset request:');
                if (reason === null) return;
                try {
                    await requestsService.rejectRequest(btn.dataset.srqRejectIct, reason);
                    showToast('Reset request rejected', 'info');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not reject request', 'error');
                }
            });
        });
    }

    attachEventListeners() {
        const shell = document.getElementById('adminShell');
        document.querySelectorAll('#adminNav .ws-nav-item').forEach((btn) => {
            btn.addEventListener('click', () => this.setTab(btn.dataset.tab));
        });
        document.getElementById('adminMenuBtn')?.addEventListener('click', () => shell?.classList.toggle('is-sidebar-open'));
        document.getElementById('adminBackdrop')?.addEventListener('click', () => shell?.classList.remove('is-sidebar-open'));
        document.getElementById('adminThemeBtn')?.addEventListener('click', () => {
            const next = themeManager.toggle();
            const btn = document.getElementById('adminThemeBtn');
            if (btn) btn.innerHTML = `${next === 'dark' ? icon('sun', 15) : icon('moon', 15)} <span>${next === 'dark' ? 'Light' : 'Dark'}</span>`;
        });
        document.getElementById('adminLogoutBtn')?.addEventListener('click', async () => {
            if (confirm('Sign out of your office console?')) {
                await authService.logout();
                window.location.hash = '#login';
                showToast('Signed out', 'info');
            }
        });
    }

    destroy() {
        this.isDestroyed = true;
    }
}

export default AdminView;
