/* ===========================
   FACULTY TEACHING PORTAL (#faculty)
   Dedicated Workspace for Lecturers & Professors — Zero Student/Admin Clutter
   Savannah Valley University — Powered by EduSphere
   =========================== */

import adminService from '../services/admin-service.js';
import helpdeskService from '../services/helpdesk-service.js';
import messagesService from '../services/messages-service.js';
import authService from '../services/auth-service.js';
import { escapeHtml, showToast, themeManager, getTimeOfDayGreeting } from '../utils/ui-utils.js';
import { getUpcomingSemesters } from '../utils/document-printer.js';
import { icon } from '../utils/icons.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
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

function formatStatusLabel(status) {
    return String(status || 'open').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getInitials(name) {
    return String(name || 'SV')
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

const ACTIVE_TERM_LABEL = getUpcomingSemesters(new Date(), 1)[0]?.shortTerm || 'Current Semester';

const SECTION_META = {
    overview: { kicker: `Faculty Workspace · ${ACTIVE_TERM_LABEL}`, title: 'Teaching Overview' },
    courses: { kicker: 'Teaching Schedule', title: 'My Courses & Timetable' },
    rosters: { kicker: 'Class Management', title: 'Class Rosters' },
    messages: { kicker: 'Class & Student Communication', title: 'Class Messages' },
    gradebook: { kicker: 'Academic Assessment · 4.0 GPA', title: 'Gradebook' },
    inquiries: { kicker: 'Student Support', title: 'Student Inquiries' }
};

class FacultyView {
    constructor() {
        this.activeTab = 'overview';
        this.courses = [];
        this.lecturers = [];
        this.myLecturerProfile = null;
        this.students = [];
        this.tickets = [];
        this.classMessages = [];
        this.courseScope = 'mine'; // 'mine' | 'all'
        this.selectedCourseId = '';
        this.rosterShowAll = false;
        this.gradeCourseId = '';
        this.gradeStudentUid = '';
        this.gradeOnlyEnrolled = true;
        this.gradeSubmissions = [];
        this.gradeSubFilter = 'all';
        this.msgMode = 'class'; // 'class' | 'direct'
        this.msgCourseId = '';
        this.msgStudentUid = '';
        this.msgFilter = 'all';
        this.inquiryFilter = 'all';
        this.sidebarOpen = false;
        this.isDestroyed = false;
    }

    getMyCourses() {
        const user = authService.getCurrentUser();
        const myEmail = String(user?.email || '').trim().toLowerCase();
        const myLecId = String(this.myLecturerProfile?.id || '').toLowerCase();
        const myStaffNo = String(this.myLecturerProfile?.staffNumber || '').trim();
        const myName = String(user?.displayName || '').trim().toLowerCase();
        const parts = myName.split(/\s+/).filter((w) => w.length > 2);

        return this.courses.filter((c) => {
            if (myLecId && String(c.lecturerId || '').toLowerCase() === myLecId) return true;
            if (myStaffNo && String(c.lecturerStaffNumber || '').trim() === myStaffNo) return true;
            if (myEmail && String(c.lecturerEmail || '').toLowerCase() === myEmail) return true;
            const lec = String(c.lecturer || '').toLowerCase();
            return (myName && lec.includes(myName)) || (parts.length > 0 && parts.some((p) => lec.includes(p)));
        });
    }

    buildCourseOptionsHtml(selectedId) {
        const mine = this.getMyCourses();
        const mineIds = new Set(mine.map((c) => c.id));
        const others = this.courses.filter((c) => !mineIds.has(c.id));
        const opt = (c) => {
            const enr = this.students.filter((s) => (s.registeredCourseIds || []).includes(c.id)).length;
            return `<option value="${escapeHtml(c.id)}" ${c.id === selectedId ? 'selected' : ''}>${escapeHtml(c.code)} — ${escapeHtml(c.title)} (${enr} enrolled)</option>`;
        };
        if (mine.length && others.length) {
            return `<optgroup label="My Assigned Classes (${mine.length})">${mine.map(opt).join('')}</optgroup><optgroup label="Other Semester Courses (${others.length})">${others.map(opt).join('')}</optgroup>`;
        }
        return this.courses.map(opt).join('');
    }

    render() {
        const user = authService.getCurrentUser();
        const name = user?.displayName || 'Faculty Member';
        const email = user?.email || '';
        const theme = themeManager.getTheme();

        return `
            <div class="ws-shell ws-shell-faculty" id="facultyShell">
                <div class="ws-backdrop" id="facultyBackdrop"></div>

                <aside class="ws-sidebar" aria-label="Faculty Portal navigation">
                    <div class="ws-sidebar-brand">
                        <img src="assets/images/svu-seal.svg" alt="Savannah Valley University Seal" class="ws-sidebar-seal">
                        <div class="ws-brand-text">
                            <div class="ws-brand-name">Savannah Valley University</div>
                            <div class="ws-brand-sub">Faculty Portal</div>
                        </div>
                    </div>

                    <div class="ws-role-chip" id="facultyRoleChip">
                        <span class="ws-role-dot" aria-hidden="true"></span>
                        Faculty Member
                    </div>

                    <nav class="ws-nav" id="facultyNav" aria-label="Teaching sections">
                        <span class="ws-nav-section-label">Teaching</span>
                        <button type="button" class="ws-nav-item active" data-tab="overview">${icon('layoutDashboard', 18)} <span>Teaching Overview</span></button>
                        <button type="button" class="ws-nav-item" data-tab="courses">${icon('calendar', 18)} <span>My Courses &amp; Timetable</span></button>
                        <button type="button" class="ws-nav-item" data-tab="rosters">${icon('users', 18)} <span>Class Rosters</span></button>
                        <button type="button" class="ws-nav-item" data-tab="gradebook">${icon('clipboardList', 18)} <span>Gradebook (4.0 GPA)</span></button>

                        <span class="ws-nav-section-label">Communication</span>
                        <button type="button" class="ws-nav-item" data-tab="messages">
                            ${icon('mail', 18)} <span>Class Messages</span>
                        </button>
                        <button type="button" class="ws-nav-item" data-tab="inquiries">
                            ${icon('messageCircle', 18)} <span>Student Inquiries</span>
                            <span class="ws-nav-badge" id="facultyInquiryBadge" style="display:none;">0</span>
                        </button>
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
                            <button type="button" class="ws-footer-btn" id="facultyThemeBtn" title="Switch theme">
                                ${theme === 'dark' ? icon('sun', 15) : icon('moon', 15)} <span>${theme === 'dark' ? 'Light' : 'Dark'}</span>
                            </button>
                            <button type="button" class="ws-footer-btn ws-footer-btn-logout" id="facultyLogoutBtn">
                                ${icon('logOut', 15)} <span>Sign Out</span>
                            </button>
                        </div>

                        <div class="ws-sidebar-credit">Powered by <strong>EduSphere</strong></div>
                    </div>
                </aside>

                <div class="ws-main">
                    <header class="ws-topbar">
                        <div class="ws-topbar-left">
                            <button type="button" class="ws-mobile-toggle" id="facultyMenuBtn" aria-label="Toggle menu">
                                ${icon('menu', 20)}
                            </button>
                            <div>
                                <span class="ws-topbar-kicker" id="facultyTopKicker">${SECTION_META.overview.kicker}</span>
                                <h1 class="ws-topbar-title" id="facultyTopTitle">${SECTION_META.overview.title}</h1>
                            </div>
                        </div>
                        <div class="ws-topbar-right">
                            <span class="ws-live-pill">
                                <span class="ws-live-dot" aria-hidden="true"></span>
                                ${escapeHtml(ACTIVE_TERM_LABEL)}
                            </span>
                            <button type="button" class="btn btn-primary btn-sm" id="facultyQuickGradeBtn">
                                ${icon('award', 15)} Enter Grades
                            </button>
                        </div>
                    </header>

                    <main class="ws-content" id="facultyTabBody">
                        <div class="portal-card">
                            <p class="portal-subtitle">Loading your teaching workspace...</p>
                        </div>
                    </main>
                </div>
            </div>
        `;
    }

    async init() {
        this.isDestroyed = false;
        await this.refreshAll();
    }

    async refreshAll() {
        try {
            const empty = { success: false };
            const [coursesRes, studentsRes, ticketsRes, lecturersRes, subsRes, msgsRes] = await Promise.all([
                adminService.getCourses().catch(() => empty),
                adminService.getStudents().catch(() => empty),
                helpdeskService.getTickets('all').catch(() => empty),
                adminService.getLecturers().catch(() => empty),
                adminService.getGradeSubmissions({ status: 'all' }).catch(() => empty),
                messagesService.getFacultyMessages().catch(() => empty)
            ]);

            if (this.isDestroyed) return;

            this.courses = coursesRes.courses || [];
            this.lecturers = lecturersRes.lecturers || [];
            this.students = studentsRes.students || [];
            this.tickets = ticketsRes.tickets || [];
            this.gradeSubmissions = subsRes.submissions || [];
            this.classMessages = msgsRes.messages || [];

            const user = authService.getCurrentUser();
            const myEmail = String(user?.email || '').trim().toLowerCase();
            const myName = String(user?.displayName || '').trim().toLowerCase();
            this.myLecturerProfile = this.lecturers.find((l) =>
                (l.uid && l.uid === user?.uid) ||
                (myEmail && String(l.email || '').toLowerCase() === myEmail) ||
                (myName && String(l.name || '').toLowerCase().includes(myName))
            ) || null;

            const chip = document.getElementById('facultyRoleChip');
            if (chip && this.myLecturerProfile) {
                const label = this.myLecturerProfile.employmentType === 'adjunct' ? 'Adjunct Lecturer' : 'Full-Time Faculty';
                const staffNo = this.myLecturerProfile.staffNumber ? ` · ${this.myLecturerProfile.staffNumber}` : '';
                chip.innerHTML = `<span class="ws-role-dot" aria-hidden="true"></span> ${label}${escapeHtml(staffNo)}`;
            }

            const myCourses = this.getMyCourses();
            const defaultCourse = myCourses[0] || this.courses[0] || null;
            if (!this.selectedCourseId && defaultCourse) {
                this.selectedCourseId = defaultCourse.id;
            }
            if (!this.gradeCourseId && defaultCourse) {
                this.gradeCourseId = defaultCourse.id;
            }
            if (!this.msgCourseId && defaultCourse) {
                this.msgCourseId = defaultCourse.id;
            }
            if (!this.gradeStudentUid && this.students.length) {
                this.gradeStudentUid = this.students[0].uid;
            }

            const openCount = this.tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length;
            const badge = document.getElementById('facultyInquiryBadge');
            if (badge) {
                badge.textContent = String(openCount);
                badge.style.display = openCount > 0 ? 'inline-block' : 'none';
            }

            this.renderActiveTab();
        } catch (err) {
            if (this.isDestroyed) return;
            const body = document.getElementById('facultyTabBody');
            if (body) {
                body.innerHTML = `<div class="portal-card"><h3>Could not load Faculty Portal</h3><p class="portal-subtitle">${escapeHtml(err.message || 'Check that the server is running.')}</p></div>`;
            }
        }
    }

    setTab(tab) {
        this.activeTab = tab;
        const shell = document.getElementById('facultyShell');
        if (shell) shell.classList.remove('is-sidebar-open');
        this.renderActiveTab();
    }

    renderActiveTab() {
        document.querySelectorAll('#facultyNav .ws-nav-item').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.tab === this.activeTab);
        });

        const meta = SECTION_META[this.activeTab] || SECTION_META.overview;
        const kicker = document.getElementById('facultyTopKicker');
        const title = document.getElementById('facultyTopTitle');
        if (kicker) kicker.textContent = meta.kicker;
        if (title) title.textContent = meta.title;

        const body = document.getElementById('facultyTabBody');
        if (!body) return;

        if (this.activeTab === 'overview') {
            this.renderOverview(body);
        } else if (this.activeTab === 'courses') {
            this.renderCoursesTab(body);
        } else if (this.activeTab === 'rosters') {
            this.renderRostersTab(body);
        } else if (this.activeTab === 'messages') {
            this.renderMessagesTab(body);
        } else if (this.activeTab === 'gradebook') {
            this.renderGradebookTab(body);
        } else if (this.activeTab === 'inquiries') {
            this.renderInquiriesTab(body);
        }
    }

    /* ---- 1. TEACHING OVERVIEW ---- */
    renderOverview(container) {
        const user = authService.getCurrentUser();
        const myCourses = this.getMyCourses();
        const activeCourses = myCourses.length > 0 ? myCourses : this.courses;
        const totalSessions = activeCourses.reduce((sum, c) => sum + ((c.days || []).length || 0), 0);
        const openInquiries = this.tickets.filter((t) => t.status === 'open' || t.status === 'in_progress');
        const pendingSubs = this.gradeSubmissions.filter((s) => s.status === 'submitted');
        const returnedSubs = this.gradeSubmissions.filter((s) => s.status === 'returned');

        const daySlots = DAYS.map((day) => ({
            day,
            classes: activeCourses
                .filter((c) => (c.days || []).includes(day))
                .sort((a, b) => String(a.startTime).localeCompare(String(b.startTime)))
        }));

        container.innerHTML = `
            <div class="ws-welcome-banner">
                <div class="ws-welcome-copy">
                    <h2>${getTimeOfDayGreeting()}, ${escapeHtml(user?.displayName || 'Professor')}</h2>
                    <p>${this.myLecturerProfile?.staffNumber ? `<strong>Staff No.: ${escapeHtml(this.myLecturerProfile.staffNumber)}</strong> &middot; ` : ''}${myCourses.length > 0
                        ? `${myCourses.length} assigned class${myCourses.length === 1 ? '' : 'es'} for ${escapeHtml(ACTIVE_TERM_LABEL)}.`
                        : `${escapeHtml(ACTIVE_TERM_LABEL)} Teaching Workspace.`}</p>
                </div>
                <div class="ws-quick-actions">
                    <button type="button" class="btn ws-btn-gold" data-jump="messages">${icon('mail', 16)} Message Students (${this.classMessages.length})</button>
                    <button type="button" class="btn ws-btn-glass" data-jump="gradebook">${icon('clipboardList', 16)} Submit Grades (${pendingSubs.length})</button>
                    <button type="button" class="btn ws-btn-glass" data-jump="rosters">${icon('users', 16)} Class Rosters</button>
                </div>
            </div>

            <div class="kpi-grid">
                <div class="kpi-card">
                    <span class="kpi-label">${myCourses.length > 0 ? 'My Assigned Courses' : 'Active Semester Courses'}</span>
                    <strong class="kpi-value">${escapeHtml(String(activeCourses.length))}</strong>
                    <span class="kpi-meta">${escapeHtml(ACTIVE_TERM_LABEL)} Catalog</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Pending Registrar Compilation</span>
                    <strong class="kpi-value">${escapeHtml(String(pendingSubs.length))}</strong>
                    <span class="kpi-meta">${returnedSubs.length > 0 ? `${returnedSubs.length} returned for review` : 'Grades awaiting GPA publish'}</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Weekly Teaching Sessions</span>
                    <strong class="kpi-value">${escapeHtml(String(totalSessions))}</strong>
                    <span class="kpi-meta">Monday – Friday</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Open Student Inquiries</span>
                    <strong class="kpi-value">${escapeHtml(String(openInquiries.length))}</strong>
                    <span class="kpi-meta">${escapeHtml(String(this.tickets.length))} total threads</span>
                </div>
            </div>

            <div class="portal-card">
                <div class="card-head">
                    <div>
                        <h3 class="card-title">Weekly Teaching Schedule</h3>
                        <p class="card-subtitle">Live lecture rooms and time blocks across Monday – Friday</p>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" data-jump="courses">View All Courses</button>
                </div>
                <div class="ws-timetable-grid">
                    ${daySlots.map(({ day, classes }) => `
                        <div class="ws-day-col">
                            <div class="ws-day-head">${day}</div>
                            ${classes.length ? classes.map((c) => `
                                <div class="ws-slot-card">
                                    <strong>${escapeHtml(c.code)}</strong>
                                    <span>${escapeHtml(c.startTime)} – ${escapeHtml(c.endTime)}</span>
                                    <small>${escapeHtml(c.room || 'TBA')}</small>
                                </div>
                            `).join('') : '<small class="muted-cell">No lectures</small>'}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        container.querySelectorAll('[data-jump]').forEach((btn) => {
            btn.addEventListener('click', () => this.setTab(btn.dataset.jump));
        });
    }

    /* ---- 2. MY COURSES & TIMETABLE ---- */
    renderCoursesTab(container) {
        const myCourses = this.getMyCourses();
        const showMine = this.courseScope === 'mine' && myCourses.length > 0;
        const list = showMine ? myCourses : this.courses;

        container.innerHTML = `
            <div class="admin-toolbar">
                <div class="admin-filter-pills">
                    <button type="button" class="filter-pill ${this.courseScope === 'mine' ? 'active' : ''}" data-scope="mine">Assigned to Me (${myCourses.length})</button>
                    <button type="button" class="filter-pill ${this.courseScope === 'all' ? 'active' : ''}" data-scope="all">All Fall 2026 Courses (${this.courses.length})</button>
                </div>
            </div>

            ${this.courseScope === 'mine' && myCourses.length === 0 ? `
                <div class="ws-info-note">
                    No classes assigned yet for this semester.
                </div>
            ` : ''}

            <div class="ws-course-cards">
                ${list.map((c) => {
                    const enrolled = this.students.filter((s) => (s.registeredCourseIds || []).includes(c.id)).length;
                    return `
                        <article class="ws-course-card">
                            <div class="ws-course-card-top">
                                <span class="ws-course-code">${escapeHtml(c.code)}</span>
                                <span class="muted-cell">${escapeHtml(String(c.credits))} Credits</span>
                            </div>
                            <h3 class="ws-course-title">${escapeHtml(c.title)}</h3>
                            <div class="ws-course-meta">
                                <span>${icon('user', 14)} ${escapeHtml(c.lecturer || 'TBA')}</span>
                                <span>${icon('clock', 14)} ${escapeHtml((c.days || []).join(', '))} &middot; ${escapeHtml(c.startTime)}–${escapeHtml(c.endTime)}</span>
                                <span>${icon('mapPin', 14)} ${escapeHtml(c.room || 'TBA')}</span>
                                <span>${icon('users', 14)} ${enrolled} portal student(s) &middot; ${escapeHtml(String(c.capacity || 40))} seats</span>
                            </div>
                            <div class="admin-row-actions" style="margin-top:0.35rem;flex-wrap:wrap;">
                                <button type="button" class="btn btn-secondary btn-sm" data-open-roster="${escapeHtml(c.id)}">View Roster (${enrolled})</button>
                                <button type="button" class="btn btn-secondary btn-sm" data-msg-course="${escapeHtml(c.id)}">${icon('mail', 14)} Message Class</button>
                                <button type="button" class="btn btn-primary btn-sm" data-open-grade="${escapeHtml(c.id)}">Enter Grades</button>
                                <button type="button" class="btn btn-secondary btn-sm" data-export-roster="${escapeHtml(c.id)}" data-export-code="${escapeHtml(c.code)}">${icon('download', 14)} Excel</button>
                            </div>
                        </article>
                    `;
                }).join('') || '<div class="portal-card"><p class="portal-subtitle">No courses found.</p></div>'}
            </div>
        `;

        container.querySelectorAll('[data-scope]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.courseScope = btn.dataset.scope;
                this.renderCoursesTab(container);
            });
        });

        container.querySelectorAll('[data-open-roster]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.selectedCourseId = btn.dataset.openRoster;
                this.setTab('rosters');
            });
        });

        container.querySelectorAll('[data-msg-course]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.msgCourseId = btn.dataset.msgCourse;
                this.msgMode = 'class';
                this.msgStudentUid = '';
                this.setTab('messages');
            });
        });

        container.querySelectorAll('[data-export-roster]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await adminService.downloadClassRosterExcel(btn.dataset.exportRoster, btn.dataset.exportCode);
                    showToast(`Branded class roster (.xlsx) for ${btn.dataset.exportCode} downloaded.`, 'success');
                } catch (err) {
                    showToast(err.message || 'Could not export roster Excel.', 'error');
                }
            });
        });

        container.querySelectorAll('[data-open-grade]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.gradeCourseId = btn.dataset.openGrade;
                this.setTab('gradebook');
            });
        });
    }

    /* ---- 3. CLASS ROSTERS ---- */
    renderRostersTab(container) {
        if (!this.courses.length) {
            container.innerHTML = `<div class="portal-card"><p class="portal-subtitle">No courses available in the catalog yet.</p></div>`;
            return;
        }

        const course = this.courses.find((c) => c.id === this.selectedCourseId) || this.courses[0];
        this.selectedCourseId = course.id;

        const enrolledStudents = this.students.filter((s) => (s.registeredCourseIds || []).includes(course.id));
        const shownStudents = this.rosterShowAll ? this.students : enrolledStudents;

        container.innerHTML = `
            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="form-group" style="margin:0;min-width:260px;flex:1 1 280px;max-width:440px;">
                        <label class="form-label" for="rosterCourseSel">Select Course</label>
                        <select id="rosterCourseSel" class="form-input">
                            ${this.buildCourseOptionsHtml(course.id)}
                        </select>
                    </div>
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${!this.rosterShowAll ? 'active' : ''}" data-roster-mode="enrolled">Enrolled (${enrolledStudents.length})</button>
                        <button type="button" class="filter-pill ${this.rosterShowAll ? 'active' : ''}" data-roster-mode="all">All Students (${this.students.length})</button>
                    </div>
                    <div class="admin-row-actions">
                        <button type="button" class="btn btn-secondary btn-sm" id="rosterBroadcastBtn">${icon('mail', 14)} Broadcast to Class</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="rosterExportExcelBtn">${icon('download', 14)} Export Roster (.xlsx)</button>
                    </div>
                </div>

                <div class="ws-roster-header">
                    <div>
                        <strong>${escapeHtml(course.code)} — ${escapeHtml(course.title)}</strong>
                        <div class="muted-cell">${escapeHtml(course.lecturer || 'TBA')} &middot; ${escapeHtml((course.days || []).join(', '))} ${escapeHtml(course.startTime)}–${escapeHtml(course.endTime)} &middot; ${escapeHtml(course.room || 'TBA')}</div>
                    </div>
                    <span class="ws-course-code">${escapeHtml(String(course.credits))} Credits</span>
                </div>

                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>Student ID</th>
                                <th>Name</th>
                                <th>Program &amp; Level</th>
                                <th>My Grade Status (${escapeHtml(course.code)})</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${shownStudents.map((s) => {
                                const mySub = this.gradeSubmissions.find((g) =>
                                    g.studentUid === s.uid &&
                                    (g.courseId === course.id || String(g.code || '').toUpperCase() === String(course.code || '').toUpperCase())
                                );
                                const gradeCell = mySub
                                    ? `<span class="${mySub.status === 'compiled' ? 'status-pill-verified' : (mySub.status === 'returned' ? 'status-pill-rejected' : 'status-pill-pending')}">${escapeHtml(mySub.grade)} (${escapeHtml(String(mySub.score))}%) &middot; ${mySub.status === 'compiled' ? 'Compiled' : (mySub.status === 'returned' ? 'Returned' : 'Sent')}</span>`
                                    : `<span class="muted-cell">Not graded yet</span>`;
                                return `
                                <tr>
                                    <td><code>${escapeHtml(s.profile?.studentId || s.uid.slice(0, 8))}</code></td>
                                    <td><strong>${escapeHtml(s.profile?.name || 'Student')}</strong><br><small class="muted-cell">${escapeHtml(s.profile?.email || '')}</small></td>
                                    <td>${escapeHtml(s.profile?.program || '—')}<br><small class="muted-cell">${escapeHtml(s.profile?.yearOfStudy || '')}</small></td>
                                    <td>${gradeCell}</td>
                                    <td>
                                        <div class="admin-row-actions">
                                            <button type="button" class="btn btn-secondary btn-sm" data-msg-student="${escapeHtml(s.uid)}">${icon('mail', 13)} Message</button>
                                            <button type="button" class="btn btn-primary btn-sm" data-grade-student="${escapeHtml(s.uid)}">Grade</button>
                                        </div>
                                    </td>
                                </tr>
                            `;
                            }).join('') || `<tr><td colspan="5">No students currently enrolled in ${escapeHtml(course.code)}. Switch to "All Students" above to view any student record.</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('rosterCourseSel')?.addEventListener('change', (e) => {
            this.selectedCourseId = e.target.value;
            this.renderRostersTab(container);
        });

        container.querySelectorAll('[data-roster-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.rosterShowAll = btn.dataset.rosterMode === 'all';
                this.renderRostersTab(container);
            });
        });

        document.getElementById('rosterBroadcastBtn')?.addEventListener('click', () => {
            this.msgCourseId = course.id;
            this.msgMode = 'class';
            this.msgStudentUid = '';
            this.setTab('messages');
        });

        document.getElementById('rosterExportExcelBtn')?.addEventListener('click', async () => {
            try {
                await adminService.downloadClassRosterExcel(course.id, course.code);
                showToast(`Branded class roster (.xlsx) for ${course.code} downloaded.`, 'success');
            } catch (err) {
                showToast(err.message || 'Could not export class roster.', 'error');
            }
        });

        container.querySelectorAll('[data-msg-student]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.msgCourseId = course.id;
                this.msgMode = 'direct';
                this.msgStudentUid = btn.dataset.msgStudent;
                this.setTab('messages');
            });
        });

        container.querySelectorAll('[data-grade-student]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.gradeCourseId = course.id;
                this.gradeStudentUid = btn.dataset.gradeStudent;
                this.setTab('gradebook');
            });
        });
    }

    /* ---- 3B. CLASS & PERSONALIZED STUDENT MESSAGING ---- */
    renderMessagesTab(container) {
        if (!this.courses.length) {
            container.innerHTML = `<div class="portal-card"><p class="portal-subtitle">No courses available to message yet.</p></div>`;
            return;
        }
        const course = this.courses.find((c) => c.id === this.msgCourseId) || this.getMyCourses()[0] || this.courses[0];
        this.msgCourseId = course.id;
        const enrolled = this.students.filter((s) => (s.registeredCourseIds || []).includes(course.id));
        const directPool = enrolled.length > 0 ? enrolled : this.students;
        if (this.msgMode === 'direct' && (!this.msgStudentUid || !directPool.some((s) => s.uid === this.msgStudentUid))) {
            this.msgStudentUid = directPool[0]?.uid || '';
        }

        const filteredMsgs = this.msgFilter === 'all'
            ? this.classMessages
            : this.classMessages.filter((m) => m.targetType === this.msgFilter);

        container.innerHTML = `
            <div class="admin-split-grid">
                <div class="portal-card">
                    <h3 class="card-title">Compose Message</h3>
                    <p class="card-subtitle">Send a general announcement to everyone enrolled in a class, or a personalized message to an individual student.</p>

                    <div class="admin-filter-pills" style="margin:0.9rem 0;">
                        <button type="button" class="filter-pill ${this.msgMode === 'class' ? 'active' : ''}" data-msg-mode="class">${icon('users', 14)} General Class Announcement</button>
                        <button type="button" class="filter-pill ${this.msgMode === 'direct' ? 'active' : ''}" data-msg-mode="direct">${icon('user', 14)} Personalized Student Message</button>
                    </div>

                    <form id="facMessageForm" class="admin-form-grid">
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="fmCourse">Class / Course</label>
                            <select id="fmCourse" class="form-input">${this.buildCourseOptionsHtml(course.id)}</select>
                            <small class="form-hint">${enrolled.length} student${enrolled.length === 1 ? '' : 's'} currently enrolled in <strong>${escapeHtml(course.code)}</strong>.</small>
                        </div>

                        ${this.msgMode === 'direct' ? `
                            <div class="form-group admin-col-span-2">
                                <label class="form-label" for="fmStudent">Recipient Student</label>
                                <select id="fmStudent" class="form-input" required>
                                    ${directPool.map((s) => `<option value="${escapeHtml(s.uid)}" ${s.uid === this.msgStudentUid ? 'selected' : ''}>${escapeHtml(s.profile?.name || 'Student')} (${escapeHtml(s.profile?.studentId || s.uid.slice(0, 8))})</option>`).join('') || '<option value="">No students available</option>'}
                                </select>
                            </div>
                        ` : ''}

                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="fmSubject">Subject *</label>
                            <input id="fmSubject" class="form-input" required placeholder="${this.msgMode === 'direct' ? 'e.g. Feedback on Lab Report 2' : 'e.g. CAT 1 Date & Revision Guide'}">
                        </div>

                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="fmBody">Message *</label>
                            <textarea id="fmBody" class="form-input" rows="5" required placeholder="Write your message clearly for your student(s)..."></textarea>
                        </div>

                        <div class="form-group admin-col-span-2">
                            <label style="display:flex;align-items:center;gap:0.5rem;font-size:0.84rem;cursor:pointer;">
                                <input type="checkbox" id="fmSendEmail" checked style="accent-color:#1e3a8a;">
                                <span>Also notify via email</span>
                            </label>
                        </div>

                        <div class="admin-col-span-2">
                            <button type="submit" class="btn btn-primary" id="fmSendBtn" style="width:100%;justify-content:center;">
                                ${icon('mail', 16)} ${this.msgMode === 'direct' ? 'Send Personalized Message' : `Broadcast to ${enrolled.length} Enrolled Student${enrolled.length === 1 ? '' : 's'}`}
                            </button>
                        </div>
                    </form>
                </div>

                <div class="portal-card">
                    <div class="admin-toolbar" style="margin-bottom:0.8rem;">
                        <div>
                            <h3 class="card-title" style="margin:0;">Sent Messages Log</h3>
                            <p class="card-subtitle" style="margin:0.15rem 0 0;">Delivered directly to students' portal inboxes</p>
                        </div>
                        <div class="admin-filter-pills">
                            <button type="button" class="filter-pill ${this.msgFilter === 'all' ? 'active' : ''}" data-mf="all">All (${this.classMessages.length})</button>
                            <button type="button" class="filter-pill ${this.msgFilter === 'class' ? 'active' : ''}" data-mf="class">Class</button>
                            <button type="button" class="filter-pill ${this.msgFilter === 'direct' ? 'active' : ''}" data-mf="direct">Direct</button>
                        </div>
                    </div>

                    <div class="ticket-list">
                        ${filteredMsgs.map((m) => `
                            <article class="ticket-card">
                                <div class="ticket-card-top">
                                    <div>
                                        <div class="ticket-meta-row">
                                            <span class="ticket-cat">${escapeHtml(m.courseCode)}</span>
                                            <span class="${m.targetType === 'direct' ? 'status-pill-pending' : 'status-pill-verified'}">${m.targetType === 'direct' ? 'Direct Personal' : `Class (${m.recipientCount})`}</span>
                                            <span class="muted-cell">${Array.isArray(m.readBy) ? m.readBy.length : 0} / ${m.recipientCount || 1} read</span>
                                        </div>
                                        <h4 class="ticket-subject" style="margin-top:0.35rem;">${escapeHtml(m.subject)}</h4>
                                        <small class="muted-cell">To: ${escapeHtml((m.recipientNames || []).slice(0, 3).join(', '))}${(m.recipientNames || []).length > 3 ? ` +${m.recipientNames.length - 3} more` : ''} &middot; ${escapeHtml((m.createdAt || '').slice(0, 10))}${m.emailedCount ? ` &middot; ${m.emailedCount} emailed` : ''}</small>
                                    </div>
                                </div>
                                <p class="ticket-desc" style="white-space:pre-line;">${escapeHtml(m.body)}</p>
                            </article>
                        `).join('') || '<p class="portal-subtitle">No class messages sent yet. Use the form on the left to notify your students.</p>'}
                    </div>
                </div>
            </div>
        `;

        container.querySelectorAll('[data-msg-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.msgMode = btn.dataset.msgMode;
                this.renderMessagesTab(container);
            });
        });
        document.getElementById('fmCourse')?.addEventListener('change', (e) => {
            this.msgCourseId = e.target.value;
            this.renderMessagesTab(container);
        });
        document.getElementById('fmStudent')?.addEventListener('change', (e) => {
            this.msgStudentUid = e.target.value;
        });
        container.querySelectorAll('[data-mf]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.msgFilter = btn.dataset.mf;
                this.renderMessagesTab(container);
            });
        });
        document.getElementById('facMessageForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('fmSendBtn');
            if (btn) btn.disabled = true;
            try {
                const res = await messagesService.sendFacultyMessage({
                    courseId: this.msgCourseId,
                    targetType: this.msgMode,
                    recipientUid: this.msgMode === 'direct' ? (document.getElementById('fmStudent')?.value || this.msgStudentUid) : '',
                    subject: document.getElementById('fmSubject').value.trim(),
                    body: document.getElementById('fmBody').value.trim(),
                    sendEmail: Boolean(document.getElementById('fmSendEmail')?.checked)
                });
                showToast(res.message || 'Message sent!', 'success', 4500);
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not send message', 'error');
                if (btn) btn.disabled = false;
            }
        });
    }

    /* ---- 4. GRADEBOOK (SEND TO REGISTRAR FOR OFFICIAL 4.0 GPA) ---- */
    renderGradebookTab(container) {
        if (!this.students.length) {
            container.innerHTML = `<div class="portal-card"><p class="portal-subtitle">No student records yet. Once students sign in and open Academics, they will appear here for grading.</p></div>`;
            return;
        }

        const course = this.courses.find((c) => c.id === this.gradeCourseId) || this.getMyCourses()[0] || this.courses[0] || {
            id: 'CSC301',
            code: 'CSC 301',
            title: 'Software Engineering',
            credits: 3,
            lecturer: authService.getCurrentUser()?.displayName || 'Faculty',
            semester: ACTIVE_TERM_LABEL
        };
        this.gradeCourseId = course.id;
        const enrolledInCourse = this.students.filter((s) => (s.registeredCourseIds || []).includes(course.id));
        const studentPool = this.gradeOnlyEnrolled && enrolledInCourse.length > 0 ? enrolledInCourse : this.students;
        const student = studentPool.find((s) => s.uid === this.gradeStudentUid) || studentPool[0];
        this.gradeStudentUid = student.uid;

        const statusBadge = (sub) => {
            if (sub.status === 'compiled') return '<span class="status-pill-verified">Compiled into Official GPA</span>';
            if (sub.status === 'returned') return '<span class="status-pill-rejected">Returned for Review</span>';
            return '<span class="status-pill-pending">Awaiting Registrar</span>';
        };

        const studentSubs = this.gradeSubmissions.filter((s) => s.studentUid === student.uid);
        const filteredSubs = this.gradeSubFilter === 'all'
            ? this.gradeSubmissions
            : this.gradeSubmissions.filter((s) => s.status === this.gradeSubFilter);

        container.innerHTML = `
            <div class="admin-split-grid">
                <div class="portal-card">
                    <h3 class="card-title">Submit Course Grade</h3>
                    <p class="card-subtitle">Enter course score (0&ndash;100).</p>

                    <form id="facGradeForm" class="admin-form-grid" style="margin-top:1rem;">
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="fgCourse">Course</label>
                            <select id="fgCourse" class="form-input">
                                ${this.buildCourseOptionsHtml(course.id)}
                            </select>
                        </div>

                        <div class="form-group admin-col-span-2">
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.35rem;">
                                <label class="form-label" for="fgStudent" style="margin:0;">Student</label>
                                <div class="admin-filter-pills">
                                    <button type="button" class="filter-pill ${this.gradeOnlyEnrolled ? 'active' : ''}" data-fg-pool="enrolled">Enrolled in ${escapeHtml(course.code)} (${enrolledInCourse.length})</button>
                                    <button type="button" class="filter-pill ${!this.gradeOnlyEnrolled ? 'active' : ''}" data-fg-pool="all">All (${this.students.length})</button>
                                </div>
                            </div>
                            <select id="fgStudent" class="form-input">
                                ${studentPool.map((s) => `<option value="${escapeHtml(s.uid)}" ${s.uid === student.uid ? 'selected' : ''}>${escapeHtml(s.profile?.name || 'Student')} (${escapeHtml(s.profile?.studentId || s.uid.slice(0, 8))})</option>`).join('')}
                            </select>
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="fgSemester">Semester</label>
                            <input id="fgSemester" class="form-input" required value="${escapeHtml(course.semester || 'Fall 2026')}">
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="fgCredits">Units / Credits</label>
                            <input id="fgCredits" class="form-input" type="number" min="1" max="6" value="${escapeHtml(String(course.credits || 3))}" readonly>
                        </div>

                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="fgScore">Score Earned (0–100)</label>
                            <div class="grade-score-row">
                                <input id="fgScore" class="form-input" type="number" min="0" max="100" value="85" required>
                                <span id="fgPreviewPill" class="grade-preview-pill">A- &middot; 3.7 &middot; 11.1 pts</span>
                            </div>
                        </div>

                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="fgRemarks">Remarks / Assessment Notes (Optional)</label>
                            <input id="fgRemarks" class="form-input" placeholder="e.g. Strong capstone project, full lab attendance">
                        </div>

                        <div class="admin-col-span-2">
                            <button type="submit" class="btn btn-primary" id="fgSubmitBtn" style="width:100%;justify-content:center;">
                                ${icon('award', 16)} Send Grade to Registrar
                            </button>
                        </div>
                    </form>
                </div>

                <div style="display:flex;flex-direction:column;gap:1.25rem;">
                    <div class="portal-card">
                        <div class="card-head">
                            <div>
                                <h3 class="card-title">Submitted Grades — ${escapeHtml(student.profile?.name || 'Student')}</h3>
                                <p class="card-subtitle">Grades submitted for this student.</p>
                            </div>
                            <span class="ticket-cat">${studentSubs.length} submission${studentSubs.length === 1 ? '' : 's'}</span>
                        </div>
                        <div class="data-table-wrap">
                            <table class="data-table">
                                <thead><tr><th>Course</th><th>Score</th><th>Grade</th><th>Quality Pts</th><th>Status</th></tr></thead>
                                <tbody>
                                    ${studentSubs.map((sub) => {
                                        const qp = sub.qualityPoints !== undefined ? Number(sub.qualityPoints) : calcQualityPts(sub.gradePoints, sub.credits);
                                        return `
                                        <tr>
                                            <td><strong>${escapeHtml(sub.code)}</strong><br><small class="muted-cell">${escapeHtml(sub.semester)}</small></td>
                                            <td>${escapeHtml(String(sub.score))}%</td>
                                            <td><strong>${escapeHtml(sub.grade)}</strong> (${escapeHtml(Number(sub.gradePoints).toFixed(1))})</td>
                                            <td><strong>${qp.toFixed(1)} pts</strong></td>
                                            <td>
                                                ${statusBadge(sub)}
                                                ${sub.status === 'returned' && sub.returnReason ? `<br><small style="color:#dc2626;">${escapeHtml(sub.returnReason)}</small>` : ''}
                                            </td>
                                        </tr>
                                    `;
                                    }).join('') || '<tr><td colspan="5">No grades submitted for this student yet.</td></tr>'}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <div class="portal-card" style="margin-top:1.25rem;">
                <div class="admin-toolbar">
                    <div>
                        <h3 class="card-title" style="margin:0;">Recent Submissions</h3>
                        <p class="card-subtitle" style="margin:0.15rem 0 0;">Submitted course grades</p>
                    </div>
                    <div class="admin-filter-pills">
                        <button type="button" class="filter-pill ${this.gradeSubFilter === 'all' ? 'active' : ''}" data-gsub-filter="all">All (${this.gradeSubmissions.length})</button>
                        <button type="button" class="filter-pill ${this.gradeSubFilter === 'submitted' ? 'active' : ''}" data-gsub-filter="submitted">Pending Registrar</button>
                        <button type="button" class="filter-pill ${this.gradeSubFilter === 'compiled' ? 'active' : ''}" data-gsub-filter="compiled">Compiled</button>
                        <button type="button" class="filter-pill ${this.gradeSubFilter === 'returned' ? 'active' : ''}" data-gsub-filter="returned">Returned</button>
                    </div>
                </div>
                <div class="data-table-wrap">
                    <table class="data-table">
                        <thead><tr><th>Student</th><th>Course &amp; Term</th><th>Score / Grade</th><th>Quality Pts</th><th>Status</th><th>Submitted</th><th class="col-actions">Action</th></tr></thead>
                        <tbody>
                            ${filteredSubs.map((sub) => {
                                const qp = sub.qualityPoints !== undefined ? Number(sub.qualityPoints) : calcQualityPts(sub.gradePoints, sub.credits);
                                return `
                                <tr>
                                    <td><strong>${escapeHtml(sub.studentName || 'Student')}</strong><br><small class="muted-cell">${escapeHtml(sub.studentId || '')}</small></td>
                                    <td><strong>${escapeHtml(sub.code)}</strong> — ${escapeHtml(sub.title)}<br><small class="muted-cell">${escapeHtml(sub.semester)} &middot; ${escapeHtml(String(sub.credits))} units</small></td>
                                    <td><strong>${escapeHtml(String(sub.score))}%</strong> (${escapeHtml(sub.grade)} &middot; ${escapeHtml(Number(sub.gradePoints).toFixed(1))})</td>
                                    <td><strong>${qp.toFixed(1)} pts</strong></td>
                                    <td>
                                        ${statusBadge(sub)}
                                        ${sub.status === 'returned' && sub.returnReason ? `<br><small style="color:#dc2626;">Note: ${escapeHtml(sub.returnReason)}</small>` : ''}
                                    </td>
                                    <td>${escapeHtml((sub.submittedAt || '').slice(0, 10))}</td>
                                    <td class="col-actions">
                                        ${sub.status !== 'compiled'
                                            ? `<button type="button" class="btn btn-secondary btn-sm" data-edit-sub="${escapeHtml(sub.id)}">Edit / Resend</button>`
                                            : '<span class="muted-cell">Published</span>'}
                                    </td>
                                </tr>
                            `;
                            }).join('') || '<tr><td colspan="7">No grade submissions match this filter.</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        const scoreInput = document.getElementById('fgScore');
        const creditsInput = document.getElementById('fgCredits');
        const pill = document.getElementById('fgPreviewPill');
        const syncPreview = () => {
            if (!scoreInput || !pill) return;
            const g = previewGrade(scoreInput.value);
            const cr = Number(creditsInput?.value) || Number(course.credits) || 3;
            const qp = calcQualityPts(g.points, cr);
            pill.textContent = `${g.letter} · ${g.points.toFixed(1)} · ${qp.toFixed(1)} pts`;
        };
        scoreInput?.addEventListener('input', syncPreview);
        syncPreview();

        document.getElementById('fgCourse')?.addEventListener('change', (e) => {
            this.gradeCourseId = e.target.value;
            this.renderGradebookTab(container);
        });

        container.querySelectorAll('[data-fg-pool]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.gradeOnlyEnrolled = btn.dataset.fgPool === 'enrolled';
                this.renderGradebookTab(container);
            });
        });

        document.getElementById('fgStudent')?.addEventListener('change', (e) => {
            this.gradeStudentUid = e.target.value;
            this.renderGradebookTab(container);
        });

        container.querySelectorAll('[data-gsub-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.gradeSubFilter = btn.dataset.gsubFilter;
                this.renderGradebookTab(container);
            });
        });

        container.querySelectorAll('[data-edit-sub]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const sub = this.gradeSubmissions.find((s) => s.id === btn.dataset.editSub);
                if (!sub) return;
                this.gradeStudentUid = sub.studentUid;
                if (sub.courseId) this.gradeCourseId = sub.courseId;
                this.renderGradebookTab(container);
                const sEl = document.getElementById('fgScore');
                const rEl = document.getElementById('fgRemarks');
                if (sEl) { sEl.value = String(sub.score); syncPreview(); }
                if (rEl) rEl.value = sub.remarks || '';
                sEl?.focus();
            });
        });

        document.getElementById('facGradeForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const chosenCourse = this.courses.find((c) => c.id === this.gradeCourseId) || course;
            const btn = document.getElementById('fgSubmitBtn');
            if (btn) btn.disabled = true;

            const payload = {
                studentUid: this.gradeStudentUid,
                courseId: chosenCourse.id || '',
                semester: document.getElementById('fgSemester').value.trim(),
                code: chosenCourse.code,
                title: chosenCourse.title,
                credits: Number(document.getElementById('fgCredits').value) || chosenCourse.credits || 3,
                lecturer: authService.getCurrentUser()?.displayName || chosenCourse.lecturer || 'Faculty',
                score: Number(document.getElementById('fgScore').value),
                remarks: document.getElementById('fgRemarks')?.value.trim() || ''
            };

            try {
                const res = await adminService.submitGradeToRegistrar(payload);
                showToast(res.message || `${payload.code} grade sent to Registrar for GPA compilation.`, 'success', 4500);
                await this.refreshAll();
            } catch (err) {
                showToast(err.message || 'Could not submit grade to Registrar', 'error');
                if (btn) btn.disabled = false;
            }
        });
    }

    /* ---- 5. STUDENT INQUIRIES ---- */
    renderInquiriesTab(container) {
        const filtered = this.inquiryFilter === 'all'
            ? this.tickets
            : this.tickets.filter((t) => t.status === this.inquiryFilter);

        container.innerHTML = `
            <div class="portal-card">
                <div class="admin-toolbar">
                    <div class="admin-filter-pills">
                        ${['all', 'open', 'in_progress', 'resolved', 'closed'].map((st) => `
                            <button type="button" class="filter-pill ${this.inquiryFilter === st ? 'active' : ''}" data-inq-filter="${st}">
                                ${formatStatusLabel(st)}
                            </button>
                        `).join('')}
                    </div>
                </div>

                <div class="ticket-list">
                    ${filtered.map((t) => `
                        <article class="ticket-card">
                            <div class="ticket-card-top">
                                <div>
                                    <div class="ticket-meta-row">
                                        <span class="ticket-no">${escapeHtml(t.ticketNo)}</span>
                                        <span class="ticket-cat">${escapeHtml(t.category)}</span>
                                        <span class="ticket-priority-${escapeHtml(t.priority)}">${escapeHtml(formatStatusLabel(t.priority))}</span>
                                    </div>
                                    <h4 class="ticket-subject">${escapeHtml(t.subject)}</h4>
                                    <small class="muted-cell">From ${escapeHtml(t.userName)} (${escapeHtml(t.userEmail)}) &middot; ${escapeHtml((t.createdAt || '').slice(0, 10))}</small>
                                </div>
                                <select class="form-input ticket-status-select" data-inq-status="${escapeHtml(t.id)}" aria-label="Inquiry status">
                                    ${['open', 'in_progress', 'resolved', 'closed'].map((st) => `<option value="${st}" ${t.status === st ? 'selected' : ''}>${formatStatusLabel(st)}</option>`).join('')}
                                </select>
                            </div>
                            <p class="ticket-desc">${escapeHtml(t.description)}</p>
                            ${(t.replies || []).length ? `
                                <div class="ticket-thread">
                                    ${t.replies.map((r) => `
                                        <div class="ticket-reply ${r.authorRole === 'admin' || r.authorRole === 'faculty' || r.authorRole === 'staff' ? 'is-staff' : ''}">
                                            <div class="ticket-reply-head">
                                                <strong>${escapeHtml(r.authorName)}</strong>
                                                <span>${escapeHtml(formatStatusLabel(r.authorRole))} &middot; ${escapeHtml((r.createdAt || '').slice(0, 10))}</span>
                                            </div>
                                            <p>${escapeHtml(r.message)}</p>
                                        </div>
                                    `).join('')}
                                </div>
                            ` : ''}
                            <form class="ticket-reply-form" data-inq-reply="${escapeHtml(t.id)}">
                                <input class="form-input" type="text" placeholder="Reply to student..." required>
                                <button type="submit" class="btn btn-primary btn-sm">Reply</button>
                            </form>
                        </article>
                    `).join('') || '<p class="portal-subtitle">No student inquiries match this filter.</p>'}
                </div>
            </div>
        `;

        container.querySelectorAll('[data-inq-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.inquiryFilter = btn.dataset.inqFilter;
                this.renderInquiriesTab(container);
            });
        });

        container.querySelectorAll('[data-inq-status]').forEach((sel) => {
            sel.addEventListener('change', async () => {
                try {
                    await helpdeskService.updateTicket(sel.dataset.inqStatus, { status: sel.value });
                    showToast(`Inquiry updated to ${formatStatusLabel(sel.value)}`, 'success');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not update inquiry', 'error');
                }
            });
        });

        container.querySelectorAll('[data-inq-reply]').forEach((form) => {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const input = form.querySelector('input');
                const message = input?.value.trim();
                if (!message) return;
                try {
                    await helpdeskService.replyTicket(form.dataset.inqReply, message, 'faculty');
                    showToast('Reply sent to student', 'success');
                    await this.refreshAll();
                } catch (err) {
                    showToast(err.message || 'Could not send reply', 'error');
                }
            });
        });
    }

    attachEventListeners() {
        const shell = document.getElementById('facultyShell');

        document.querySelectorAll('#facultyNav .ws-nav-item').forEach((btn) => {
            btn.addEventListener('click', () => this.setTab(btn.dataset.tab));
        });

        document.getElementById('facultyMenuBtn')?.addEventListener('click', () => {
            shell?.classList.toggle('is-sidebar-open');
        });

        document.getElementById('facultyBackdrop')?.addEventListener('click', () => {
            shell?.classList.remove('is-sidebar-open');
        });

        document.getElementById('facultyQuickGradeBtn')?.addEventListener('click', () => {
            this.setTab('gradebook');
        });

        document.getElementById('facultyThemeBtn')?.addEventListener('click', () => {
            const next = themeManager.toggle();
            const btn = document.getElementById('facultyThemeBtn');
            if (btn) {
                btn.innerHTML = `${next === 'dark' ? icon('sun', 15) : icon('moon', 15)} <span>${next === 'dark' ? 'Light' : 'Dark'}</span>`;
            }
        });

        document.getElementById('facultyLogoutBtn')?.addEventListener('click', async () => {
            if (confirm('Sign out of the Faculty Portal?')) {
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

export default FacultyView;
