/* ===========================
   ACADEMICS HUB VIEW
   My Courses & Datasheet, Course Registration, Timetable, Transcript (4.0 GPA)
   =========================== */

import academicsService from '../services/academics-service.js';
import requestsService from '../services/requests-service.js';
import { escapeHtml, showToast } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';
import { printCourseDatasheet, printUnofficialTranscript } from '../utils/document-printer.js';

function formatKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

function parseMinutes(hhmm) {
    const [h, m] = String(hhmm || '0:0').split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
}

function findTimeClash(candidate, registeredCourses) {
    const cDays = new Set(candidate.days || []);
    const cStart = parseMinutes(candidate.startTime);
    const cEnd = parseMinutes(candidate.endTime);

    for (const existing of (registeredCourses || [])) {
        if (existing.id === candidate.id) continue;
        const overlapDays = (existing.days || []).filter((d) => cDays.has(d));
        if (overlapDays.length === 0) continue;
        const eStart = parseMinutes(existing.startTime);
        const eEnd = parseMinutes(existing.endTime);
        if (cStart < eEnd && eStart < cEnd) {
            return { course: existing, days: overlapDays };
        }
    }
    return null;
}

class AcademicsView {
    constructor() {
        this.activeTab = 'courses'; // courses | register | timetable | transcript
        this.enrollmentData = null;
        this.catalog = [];
        this.schools = [];
        this.studentSchool = null;
        this.departments = [];
        this.transcriptData = null;
        this.myRequests = [];
        this.personalEmail = '';
        this.searchTerm = '';
        this.selectedDept = 'all';
        this.selectedSchool = null; // defaults to student's school on first load
        this.availabilityFilter = 'all'; // all | open | full
        this.maxClassCapacity = 45;
        this.loading = true;
    }

    render() {
        return `
            <div class="portal-page">
                <header class="portal-hero">
                    <div>
                        <span class="portal-kicker">Academics &amp; Registration &middot; Standard 4.0 GPA</span>
                        <h1 class="portal-title">Academics Hub</h1>
                        <p class="portal-subtitle">Manage registered courses, view your timetable, download your official course &amp; fee datasheet, and inspect your transcript.</p>
                    </div>
                    <div class="portal-actions">
                        <button type="button" class="btn btn-primary" id="btnDownloadDatasheetPdf">
                            ${icon('printer', 16)} Download Datasheet (PDF)
                        </button>
                        <button type="button" class="btn btn-secondary" id="btnDownloadDatasheetCsv">
                            ${icon('download', 16)} Export Excel (.xlsx)
                        </button>
                    </div>
                </header>

                <nav class="portal-tabs" role="tablist" aria-label="Academics sections">
                    <button type="button" class="portal-tab active" data-tab="courses" role="tab">${icon('bookOpen', 16)} My Courses &amp; Datasheet</button>
                    <button type="button" class="portal-tab" data-tab="register" role="tab">${icon('plus', 16)} Register Courses</button>
                    <button type="button" class="portal-tab" data-tab="timetable" role="tab">${icon('calendar', 16)} Weekly Timetable</button>
                    <button type="button" class="portal-tab" data-tab="transcript" role="tab">${icon('award', 16)} Transcript (4.0 GPA)</button>
                </nav>

                <div id="academicsContent">
                    <div class="loading-container">
                        <div class="loading-spinner"></div>
                        <p>Loading your academic records...</p>
                    </div>
                </div>
            </div>
        `;
    }

    async init() {
        const query = (window.location.hash.split('?')[1] || '');
        const tabParam = new URLSearchParams(query).get('tab');
        if (tabParam && ['courses', 'register', 'timetable', 'transcript'].includes(tabParam)) {
            this.activeTab = tabParam;
            document.querySelectorAll('.portal-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tabParam));
        }
        this.bindTabsAndHeader();
        await this.loadAll();
    }

    bindTabsAndHeader() {
        document.querySelectorAll('.portal-tab').forEach((tab) => {
            tab.addEventListener('click', () => {
                this.activeTab = tab.dataset.tab;
                document.querySelectorAll('.portal-tab').forEach((t) => t.classList.toggle('active', t === tab));
                this.renderTab();
            });
        });

        document.getElementById('btnDownloadDatasheetPdf')?.addEventListener('click', async () => {
            const res = await academicsService.getDatasheet();
            if (!res.success) {
                showToast(res.error || 'Could not load datasheet.', 'error');
                return;
            }
            printCourseDatasheet(res);
        });

        document.getElementById('btnDownloadDatasheetCsv')?.addEventListener('click', async () => {
            try {
                const studentId = this.enrollmentData?.student?.studentId || 'SVU';
                await academicsService.downloadDatasheetExcel(studentId);
                showToast('Branded course & fee datasheet (.xlsx) downloaded.', 'success');
            } catch (error) {
                showToast(error.message || 'CSV download failed.', 'error');
            }
        });
    }

    async loadAll() {
        this.loading = true;
        try {
            const [enrollRes, catalogRes, transcriptRes, reqRes] = await Promise.all([
                academicsService.getEnrollments(),
                academicsService.getCourses(),
                academicsService.getTranscript(),
                requestsService.getMyRequests().catch(() => ({ success: false, requests: [] }))
            ]);

            if (enrollRes.success) {
                this.enrollmentData = enrollRes;
                this.studentSchool = enrollRes.studentSchool || null;
            } else {
                showToast(enrollRes.error || 'Could not load enrollments.', 'error');
            }

            if (catalogRes.success) {
                this.catalog = catalogRes.courses || [];
                this.schools = catalogRes.schools || [];
                this.departments = catalogRes.departments || [];
                this.maxClassCapacity = catalogRes.maxClassCapacity || 45;
            }

            if (this.selectedSchool === null) {
                this.selectedSchool = this.studentSchool?.id || 'all';
            }

            if (transcriptRes.success) {
                this.transcriptData = transcriptRes;
            }
            if (reqRes?.success) {
                this.myRequests = reqRes.requests || [];
                this.personalEmail = reqRes.personalEmail || '';
            }
        } catch (error) {
            console.error('Academics load error:', error);
            showToast('Could not reach backend server. Ensure Node/Express server is running.', 'error');
        } finally {
            this.loading = false;
            this.renderTab();
        }
    }

    renderTab() {
        const container = document.getElementById('academicsContent');
        if (!container) return;

        if (!this.enrollmentData) {
            container.innerHTML = `
                <div class="card text-center">
                    <h3>Unable to load academic data</h3>
                    <p class="text-secondary">Please ensure the Express backend server is running on port 8000 and try again.</p>
                    <button type="button" class="btn btn-primary" onclick="location.reload()">Retry</button>
                </div>
            `;
            return;
        }

        if (this.activeTab === 'courses') this.renderMyCourses(container);
        else if (this.activeTab === 'register') this.renderCatalog(container);
        else if (this.activeTab === 'timetable') this.renderTimetable(container);
        else if (this.activeTab === 'transcript') this.renderTranscript(container);
    }

    renderMyCourses(container) {
        const { student, semester, maxCredits, totalCredits, courses, fees } = this.enrollmentData;
        const maxCourses = this.enrollmentData.maxCourses || 5;
        const pct = Math.min(100, Math.round((totalCredits / maxCredits) * 100));

        const rows = courses.map((c) => {
            const isAdjunct = c.lecturerType === 'adjunct';
            return `
            <tr>
                <td><span class="course-code-pill">${escapeHtml(c.code)}</span></td>
                <td>
                    <strong>${escapeHtml(c.title)}</strong><br>
                    <small class="text-muted">${c.schoolCode ? `<span class="school-code-chip school-code-chip-sm">${escapeHtml(c.schoolCode)}</span> ` : ''}${escapeHtml(c.department)}</small>
                </td>
                <td>${escapeHtml(c.credits)}</td>
                <td>
                    ${escapeHtml(c.lecturer)}<br>
                    <span class="lecturer-role-tag ${isAdjunct ? 'adjunct' : 'faculty'}">${isAdjunct ? 'Adjunct' : 'Full-Time Faculty'}</span>
                </td>
                <td>${escapeHtml((c.days || []).join(', '))}<br><small class="text-muted">${escapeHtml(c.startTime)} – ${escapeHtml(c.endTime)}</small></td>
                <td>
                    ${c.roomCode ? `<strong>${escapeHtml(c.roomCode)}</strong><br>` : ''}
                    <small class="text-muted">${escapeHtml(c.room)}${c.roomType ? ` &middot; ${escapeHtml(c.roomType)}` : ''}</small>
                </td>
                <td class="num"><strong>${escapeHtml(formatKES(c.tuitionFee))}</strong>${c.unitRate ? `<br><small class="text-muted">${escapeHtml(c.credits)}u @ ${escapeHtml(formatKES(c.unitRate))}</small>` : ''}</td>
                <td class="num">
                    <button type="button" class="btn-danger-outline btn-sm" data-drop="${escapeHtml(c.id)}">
                        ${icon('trash', 14)} Drop
                    </button>
                </td>
            </tr>
        `;
        }).join('');

        const hasFeesBilled = courses.length > 0 && Number(fees.totalBilled) > 0;
        const feeRows = hasFeesBilled
            ? (fees.mandatoryFees || []).map((f) => `
            <tr>
                <td>${escapeHtml(f.label)}</td>
                <td class="num"><strong>${escapeHtml(formatKES(f.amount))}</strong></td>
            </tr>
        `).join('')
            : '<tr><td colspan="2" class="text-secondary" style="text-align:center;padding:0.9rem;">No fees billed yet &mdash; add your first course to view semester tuition and statutory fees.</td></tr>';

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card">
                    <span class="kpi-label">Student ID</span>
                    <span class="kpi-value" style="font-size:1.3rem">${escapeHtml(student.studentId)}</span>
                    <span class="kpi-meta">${escapeHtml(student.program)}${this.studentSchool ? ` &middot; ${escapeHtml(this.studentSchool.code)}` : ''}</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Registered Courses</span>
                    <span class="kpi-value">${courses.length} / ${maxCourses}</span>
                    <span class="kpi-meta">${escapeHtml(semester)}</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Registered Credits</span>
                    <span class="kpi-value">${totalCredits} / ${maxCredits}</span>
                    <span class="kpi-meta">${pct}% of semester limit</span>
                </div>
                <div class="kpi-card kpi-card-highlight">
                    <span class="kpi-label">Semester Balance Due</span>
                    <span class="kpi-value">${escapeHtml(hasFeesBilled ? formatKES(fees.balance) : 'KES 0')}</span>
                    <span class="kpi-meta">${hasFeesBilled ? `Due ${escapeHtml(fees.dueDate)} &middot; <a href="#finance" style="color:#fde68a">Pay Now →</a>` : 'Appears once you add a course'}</span>
                </div>
            </div>

            <div class="data-card">
                <div class="data-card-header">
                    <h2 class="data-card-title">${escapeHtml(semester)} Registered Courses &amp; Schedule</h2>
                    <button type="button" class="btn btn-secondary btn-sm" id="btnSwitchRegister">${icon('plus', 14)} Add Course</button>
                </div>
                <div class="table-wrap">
                    <table class="svu-table">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Course Title</th>
                                <th>Cr.</th>
                                <th>Lecturer</th>
                                <th>Day &amp; Time</th>
                                <th>Room</th>
                                <th class="num">Tuition (KES)</th>
                                <th class="num">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rows || '<tr><td colspan="8" class="text-center text-secondary">No courses registered yet. Click "Add Course" to enroll.</td></tr>'}
                        </tbody>
                    </table>
                </div>

                <!-- Itemized Semester Fee Summary right below the course table -->
                <div class="fee-summary-grid">
                    <div>
                        <h3 class="data-card-title" style="margin-bottom:0.65rem">Mandatory Semester Fees (${escapeHtml(semester)})</h3>
                        <div class="table-wrap" style="background:var(--color-card-bg);border:1px solid var(--color-border-light);border-radius:12px;">
                            <table class="svu-table">
                                <tbody>${feeRows}</tbody>
                            </table>
                        </div>
                    </div>
                    <div class="fee-totals-box">
                        <div class="fee-total-row"><span>Registered Course Tuition</span><strong>${escapeHtml(formatKES(fees.tuitionTotal))}</strong></div>
                        <div class="fee-total-row"><span>Mandatory Semester Fees</span><strong>${escapeHtml(formatKES(fees.mandatoryTotal))}</strong></div>
                        <div class="fee-total-row grand"><span>Total Semester Fee</span><span>${escapeHtml(formatKES(fees.totalBilled))}</span></div>
                        <div class="fee-total-row"><span>Payments Received</span><strong>${escapeHtml(formatKES(fees.totalPaid))}</strong></div>
                        <div class="fee-total-row due"><span>Balance Payable (Due ${escapeHtml(fees.dueDate)})</span><span>${escapeHtml(formatKES(fees.balance))}</span></div>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('btnSwitchRegister')?.addEventListener('click', () => {
            this.activeTab = 'register';
            document.querySelectorAll('.portal-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === 'register'));
            this.renderTab();
        });

        container.querySelectorAll('[data-drop]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const courseId = btn.dataset.drop;
                if (!confirm('Drop this course from your semester registration? Your tuition fee will be recalculated automatically.')) return;
                btn.disabled = true;
                const res = await academicsService.dropCourse(courseId);
                if (res.success) {
                    showToast(res.message, 'info');
                    await this.loadAll();
                } else {
                    showToast(res.error || 'Could not drop course.', 'error');
                    btn.disabled = false;
                }
            });
        });
    }

    renderCatalog(container) {
        const registeredCourses = this.enrollmentData?.courses || [];
        const registeredIds = new Set(registeredCourses.map((c) => c.id));
        const maxCourses = this.enrollmentData?.maxCourses || 5;
        const maxCredits = this.enrollmentData?.maxCredits || 15;
        const totalCredits = this.enrollmentData?.totalCredits || 0;
        const activeSchoolId = this.selectedSchool || 'all';
        const activeSchoolObj = activeSchoolId !== 'all'
            ? this.schools.find((s) => String(s.id).toLowerCase() === String(activeSchoolId).toLowerCase())
            : null;

        const schoolCourses = activeSchoolId === 'all'
            ? this.catalog
            : this.catalog.filter((c) => String(c.schoolId || '').toLowerCase() === String(activeSchoolId).toLowerCase());

        const scopedDepartments = Array.from(new Set(schoolCourses.map((c) => c.department).filter(Boolean))).sort();
        if (this.selectedDept !== 'all' && !scopedDepartments.includes(this.selectedDept)) {
            this.selectedDept = 'all';
        }

        const openInScope = schoolCourses.filter((c) => !c.isFull).length;
        const fullInScope = schoolCourses.filter((c) => c.isFull).length;

        const term = this.searchTerm.toLowerCase();
        const filtered = schoolCourses.filter((c) => {
            const matchesDept = this.selectedDept === 'all' || c.department === this.selectedDept;
            const matchesAvail = this.availabilityFilter === 'all'
                || (this.availabilityFilter === 'open' && !c.isFull)
                || (this.availabilityFilter === 'full' && c.isFull);
            const matchesSearch = !term || `${c.code} ${c.title} ${c.lecturer} ${c.department} ${c.schoolName || ''} ${c.schoolCode || ''} ${c.room || ''} ${c.roomCode || ''}`.toLowerCase().includes(term);
            return matchesDept && matchesAvail && matchesSearch;
        });

        const studentSchoolId = this.studentSchool?.id ? String(this.studentSchool.id).toLowerCase() : null;
        const studentSchoolStats = studentSchoolId
            ? this.schools.find((s) => String(s.id).toLowerCase() === studentSchoolId)
            : null;
        const otherSchools = this.schools.filter((s) => String(s.id).toLowerCase() !== studentSchoolId);

        const bannerSchoolText = this.studentSchool
            ? `${this.studentSchool.name} (${this.studentSchool.code})`
            : (this.enrollmentData?.student?.program || 'All Schools');

        const limitReached = registeredCourses.length >= maxCourses;
        const clearance = this.enrollmentData?.clearance || null;
        const isCleared = !clearance || clearance.canRegister !== false;
        const clearanceBannerHtml = clearance && !isCleared
            ? `
                <div class="clearance-gate-card is-blocked" role="alert">
                    <div>
                        <span class="clearance-gate-kicker">${icon('lock', 14)} ${clearance.isHold ? 'Financial Hold Active' : 'Financial Clearance Required to Register Courses'}</span>
                        <h3>${clearance.isHold ? 'Course Registration Blocked' : `Pay ${escapeHtml(formatKES(clearance.shortfallTo50))} more to reach the 50% clearance threshold`}</h3>
                        <p>${escapeHtml(clearance.reason)}</p>
                    </div>
                    <div class="clearance-gate-actions">
                        <a href="#finance?tab=pay" class="btn btn-gold btn-sm">${icon('creditCard', 14)} Pay Fees / Submit Transaction &rarr;</a>
                    </div>
                </div>
            `
            : '';

        container.innerHTML = `
            ${clearanceBannerHtml}
            <div class="reg-school-banner">
                <div class="reg-school-banner-main">
                    <span class="reg-banner-icon">${icon('graduationCap', 22)}</span>
                    <div>
                        <span class="reg-banner-kicker">Your School &amp; Course Registration Load ${isCleared && clearance ? `&middot; <span style="color:#6ee7b7;">${clearance.isIncomingStudent && !clearance.meets50Percent && !clearance.isManualCleared ? 'First-Semester Registration Open ✓' : 'Financially Cleared ✓'}</span>` : ''}</span>
                        <h2 class="reg-banner-title">${escapeHtml(bannerSchoolText)}</h2>
                        <p class="reg-banner-sub">
                            Showing <strong>${escapeHtml(activeSchoolObj ? `${activeSchoolObj.name} (${activeSchoolObj.code})` : 'All 5 Schools')}</strong>
                            &middot; ${openInScope} open &middot; ${fullInScope} full &middot; Max <strong>${this.maxClassCapacity}</strong> students per class
                        </p>
                    </div>
                </div>
                <div class="reg-banner-stats">
                    <div class="reg-banner-stat">
                        <span class="reg-stat-val">${registeredCourses.length} / ${maxCourses}</span>
                        <span class="reg-stat-lbl">Courses</span>
                    </div>
                    <div class="reg-banner-stat">
                        <span class="reg-stat-val">${totalCredits} / ${maxCredits}</span>
                        <span class="reg-stat-lbl">Units</span>
                    </div>
                </div>
            </div>

            <div class="reg-school-pills" role="tablist" aria-label="Filter classes by school">
                ${studentSchoolId ? `
                    <button type="button" class="reg-school-pill ${activeSchoolId === studentSchoolId ? 'active' : ''}" data-school="${escapeHtml(studentSchoolId)}">
                        ${icon('graduationCap', 14)}
                        My School (${escapeHtml(this.studentSchool.code)})
                        <span class="pill-count">${studentSchoolStats ? studentSchoolStats.totalCourses : schoolCourses.length}</span>
                    </button>
                ` : ''}
                <button type="button" class="reg-school-pill ${activeSchoolId === 'all' ? 'active' : ''}" data-school="all">
                    All Schools
                    <span class="pill-count">${this.catalog.length}</span>
                </button>
                ${otherSchools.map((s) => `
                    <button type="button" class="reg-school-pill ${activeSchoolId === String(s.id).toLowerCase() ? 'active' : ''}" data-school="${escapeHtml(s.id)}" title="${escapeHtml(s.name)}">
                        ${escapeHtml(s.code)}
                        <span class="pill-count">${s.totalCourses}</span>
                    </button>
                `).join('')}
            </div>

            <div class="filter-bar reg-filter-bar">
                <div class="filter-search-wrap">
                    ${icon('search', 17)}
                    <input type="text" id="catalogSearch" placeholder="Search by code, title, lecturer, or room..." value="${escapeHtml(this.searchTerm)}">
                </div>
                <div class="reg-avail-pills" role="group" aria-label="Filter by seat availability">
                    <button type="button" class="reg-avail-pill ${this.availabilityFilter === 'all' ? 'active' : ''}" data-avail="all">All (${schoolCourses.length})</button>
                    <button type="button" class="reg-avail-pill ${this.availabilityFilter === 'open' ? 'active' : ''}" data-avail="open">Open Seats (${openInScope})</button>
                    <button type="button" class="reg-avail-pill ${this.availabilityFilter === 'full' ? 'active' : ''}" data-avail="full">Full (${fullInScope})</button>
                </div>
                <select id="catalogDept" class="filter-select">
                    <option value="all" ${this.selectedDept === 'all' ? 'selected' : ''}>All Departments</option>
                    ${scopedDepartments.map((d) => `<option value="${escapeHtml(d)}" ${this.selectedDept === d ? 'selected' : ''}>${escapeHtml(d)}</option>`).join('')}
                </select>
            </div>

            <div class="catalog-grid">
                ${filtered.map((c) => {
                    const enrolled = registeredIds.has(c.id);
                    const capacity = Math.min(this.maxClassCapacity, Number(c.capacity) || 40);
                    const enrolledCount = Math.max(0, Number(c.enrolledCount) || 0);
                    const seatsLeft = c.seatsLeft !== undefined ? c.seatsLeft : Math.max(0, capacity - enrolledCount);
                    const fillPercent = c.fillPercent !== undefined ? c.fillPercent : (capacity > 0 ? Math.min(100, Math.round((enrolledCount / capacity) * 100)) : 100);
                    const isFull = c.isFull !== undefined ? c.isFull : seatsLeft <= 0;
                    const status = c.availabilityStatus || (isFull ? 'full' : (seatsLeft <= 5 ? 'almost_full' : 'open'));
                    const isAdjunct = c.lecturerType === 'adjunct';
                    const clash = !enrolled ? findTimeClash(c, registeredCourses) : null;
                    const creditLimitHit = !enrolled && (totalCredits + Number(c.credits) > maxCredits);

                    let badgeHtml = '';
                    if (enrolled) {
                        badgeHtml = `<span class="avail-badge avail-badge-enrolled">${icon('check', 13)} Registered</span>`;
                    } else if (isFull) {
                        badgeHtml = `<span class="avail-badge avail-badge-full">${icon('lock', 13)} Class Full</span>`;
                    } else if (status === 'almost_full') {
                        badgeHtml = `<span class="avail-badge avail-badge-almost">Almost Full &middot; ${seatsLeft} left</span>`;
                    } else {
                        badgeHtml = `<span class="avail-badge avail-badge-open">Open &middot; ${seatsLeft} seats left</span>`;
                    }

                    const fillClass = isFull ? 'is-full' : (status === 'almost_full' ? 'is-almost' : 'is-open');
                    const cardClass = enrolled ? 'catalog-card-enrolled' : (isFull ? 'catalog-card-full' : '');

                    let actionHtml = '';
                    if (enrolled) {
                        actionHtml = `<button type="button" class="btn btn-secondary btn-sm" disabled>${icon('check', 14)} Enrolled</button>`;
                    } else if (!isCleared) {
                        actionHtml = `<button type="button" class="btn-full-disabled btn-sm" disabled title="Pay 50% of semester fees or request Finance clearance">${icon('lock', 14)} Clearance Required</button>`;
                    } else if (isFull) {
                        actionHtml = `<button type="button" class="btn-full-disabled btn-sm" disabled>${icon('lock', 14)} Class Full</button>`;
                    } else if (clash) {
                        actionHtml = `<button type="button" class="btn-clash-disabled btn-sm" disabled>Time Clash</button>`;
                    } else if (limitReached || creditLimitHit) {
                        actionHtml = `<button type="button" class="btn btn-secondary btn-sm" disabled>${maxCourses}/${maxCourses} Limit Reached</button>`;
                    } else {
                        actionHtml = `<button type="button" class="btn btn-primary btn-sm" data-register="${escapeHtml(c.id)}">Register</button>`;
                    }

                    return `
                        <article class="catalog-card ${cardClass}">
                            <div class="catalog-top">
                                <div class="catalog-badges">
                                    <span class="course-code-pill">${escapeHtml(c.code)}</span>
                                    ${c.schoolCode ? `<span class="school-code-chip" title="${escapeHtml(c.schoolName || c.schoolCode)}">${escapeHtml(c.schoolCode)}</span>` : ''}
                                    <span class="unit-chip">${escapeHtml(c.credits)} Units</span>
                                </div>
                                ${badgeHtml}
                            </div>
                            <div>
                                <h3 class="catalog-title">${escapeHtml(c.title)}</h3>
                                <span class="catalog-dept-sub">${escapeHtml(c.department)}</span>
                            </div>
                            <div class="catalog-meta">
                                <span class="catalog-meta-row">
                                    ${icon('user', 14)}
                                    <span><strong>${escapeHtml(c.lecturer)}</strong> <span class="lecturer-role-tag ${isAdjunct ? 'adjunct' : 'faculty'}">${isAdjunct ? 'Adjunct' : 'Full-Time Faculty'}</span></span>
                                </span>
                                <span class="catalog-meta-row">
                                    ${icon('building', 14)}
                                    <span>
                                        ${c.roomCode ? `<strong>${escapeHtml(c.roomCode)}</strong> &middot; ` : ''}${escapeHtml(c.room)}
                                        ${c.roomType ? `<span class="room-type-tag">${escapeHtml(c.roomType)}</span>` : ''}
                                    </span>
                                </span>
                                <span class="catalog-meta-row">
                                    ${icon('clock', 14)}
                                    <span>${escapeHtml((c.days || []).join(', '))} &middot; ${escapeHtml(c.startTime)}–${escapeHtml(c.endTime)}</span>
                                </span>
                            </div>

                            ${clash ? `
                                <div class="clash-warning-box" role="alert">
                                    ${icon('clock', 14)}
                                    <span>Clashes on <strong>${escapeHtml(clash.days.join(', '))}</strong> with <strong>${escapeHtml(clash.course.code)}</strong> (${escapeHtml(clash.course.startTime)}–${escapeHtml(clash.course.endTime)})</span>
                                </div>
                            ` : ''}

                            <div class="seat-meter">
                                <div class="seat-meter-head">
                                    <span>${icon('users', 13)} <strong>${enrolledCount}</strong> / ${capacity} students</span>
                                    <span class="seat-meter-status ${fillClass}">${isFull ? '0 seats left (FULL)' : `${seatsLeft} seat${seatsLeft === 1 ? '' : 's'} left`}</span>
                                </div>
                                <div class="seat-meter-track">
                                    <div class="seat-meter-fill ${fillClass}" style="width:${fillPercent}%"></div>
                                </div>
                            </div>

                            <div class="catalog-footer">
                                <div>
                                    <span class="catalog-fee">${escapeHtml(formatKES(c.tuitionFee))}</span>
                                    ${c.unitRate ? `<div style="font-size:0.7rem;color:var(--color-text-tertiary);font-weight:600;">${escapeHtml(c.credits)} units @ ${escapeHtml(formatKES(c.unitRate))}</div>` : ''}
                                </div>
                                ${actionHtml}
                            </div>
                        </article>
                    `;
                }).join('') || '<div class="card text-center" style="grid-column:1 / -1">No classes match your selected school, availability, or search filter.</div>'}
            </div>
        `;

        container.querySelectorAll('[data-school]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.selectedSchool = btn.dataset.school;
                this.selectedDept = 'all';
                this.renderCatalog(container);
            });
        });

        container.querySelectorAll('[data-avail]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.availabilityFilter = btn.dataset.avail;
                this.renderCatalog(container);
            });
        });

        document.getElementById('catalogSearch')?.addEventListener('input', (e) => {
            this.searchTerm = e.target.value;
            this.renderCatalog(container);
            const input = document.getElementById('catalogSearch');
            if (input) {
                input.focus();
                input.setSelectionRange(input.value.length, input.value.length);
            }
        });

        document.getElementById('catalogDept')?.addEventListener('change', (e) => {
            this.selectedDept = e.target.value;
            this.renderCatalog(container);
        });

        container.querySelectorAll('[data-register]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                btn.disabled = true;
                btn.textContent = 'Enrolling...';
                const res = await academicsService.registerCourse(btn.dataset.register);
                if (res.success) {
                    showToast(res.message, 'success');
                    await this.loadAll();
                } else {
                    showToast(res.error || 'Registration failed.', 'error', 4500);
                    await this.loadAll();
                }
            });
        });
    }

    renderTimetable(container) {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
        const courses = this.enrollmentData?.courses || [];

        container.innerHTML = `
            <div class="data-card">
                <div class="data-card-header">
                    <h2 class="data-card-title">Weekly Class Timetable — ${escapeHtml(this.enrollmentData.semester)}</h2>
                    <span class="text-secondary" style="font-size:0.86rem">${courses.length} active courses</span>
                </div>
                <div class="table-wrap">
                    <div class="timetable-grid">
                        ${days.map((day) => {
                            const dayCourses = courses
                                .filter((c) => (c.days || []).includes(day))
                                .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

                            return `
                                <div class="timetable-col">
                                    <div class="timetable-day">${day}</div>
                                    ${dayCourses.length
                                        ? dayCourses.map((c) => `
                                            <div class="timetable-slot">
                                                <span class="slot-time">${escapeHtml(c.startTime)} – ${escapeHtml(c.endTime)}</span>
                                                <span class="slot-code">${escapeHtml(c.code)}</span>
                                                <span class="slot-title">${escapeHtml(c.title)}</span>
                                                <span class="slot-meta">${escapeHtml(c.room)}</span>
                                                <span class="slot-meta">${escapeHtml(c.lecturer)}</span>
                                            </div>
                                        `).join('')
                                        : '<span class="text-muted" style="font-size:0.8rem">No classes</span>'}
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            </div>
        `;
    }

    renderTranscript(container) {
        const tr = this.transcriptData;
        if (!tr) {
            container.innerHTML = '<div class="card text-center">No transcript records available yet.</div>';
            return;
        }

        const st = tr.officialStatus || {
            semester: 'Current Semester',
            registeredCount: 0,
            compiledCount: 0,
            awaitingRegistrarCount: 0,
            awaitingLecturerCount: 0,
            returnedCount: 0,
            totalPendingSubmissions: 0,
            courseChecklist: [],
            officialReady: false
        };
        const isOfficialReady = Boolean(st.officialReady);
        const latestTrReq = (this.myRequests || []).find((r) => r.type === 'official_transcript');
        const trReqNoteHtml = latestTrReq ? `
            <div style="margin-top:0.65rem;padding:0.55rem 0.8rem;border-radius:8px;background:rgba(30,58,138,0.06);border:1px solid rgba(30,58,138,0.16);font-size:0.82rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
                <span>
                    <strong>Latest Request (${escapeHtml(latestTrReq.referenceNo)}):</strong>
                    ${latestTrReq.status === 'fulfilled'
                        ? `Official Transcript PDF emailed by Registrar to <strong>${escapeHtml(latestTrReq.emailSentTo || latestTrReq.personalEmail)}</strong> on ${escapeHtml((latestTrReq.fulfilledAt || '').slice(0, 10))}.`
                        : (latestTrReq.status === 'rejected'
                            ? `Rejected${latestTrReq.rejectReason ? `: ${escapeHtml(latestTrReq.rejectReason)}` : '.'}`
                            : `Pending with the <strong>Office of the Registrar</strong> (will be emailed to <strong>${escapeHtml(latestTrReq.personalEmail || this.personalEmail)}</strong>).`)}
                </span>
                <span class="${latestTrReq.status === 'fulfilled' ? 'status-pill-verified' : (latestTrReq.status === 'rejected' ? 'status-pill-rejected' : 'status-pill-pending')}">
                    ${latestTrReq.status === 'fulfilled' ? 'Sent to Email ✓' : (latestTrReq.status === 'rejected' ? 'Rejected' : 'Pending Registrar')}
                </span>
            </div>
        ` : '';

        const checklistHtml = (st.courseChecklist || []).length > 0 ? `
            <div class="transcript-checklist">
                ${st.courseChecklist.map((c) => {
                    const pillCls = c.status === 'compiled'
                        ? 'tr-pill-compiled'
                        : (c.status === 'awaiting_registrar' ? 'tr-pill-registrar' : 'tr-pill-lecturer');
                    const pillTxt = c.status === 'compiled'
                        ? 'Compiled ✓'
                        : (c.status === 'awaiting_registrar' ? 'Awaiting Registrar' : (c.status === 'returned' ? 'Under Review' : 'Awaiting Lecturer'));
                    return `
                        <div class="transcript-check-item">
                            <div>
                                <strong>${escapeHtml(c.code)}</strong>
                                <span>${escapeHtml(c.title)}</span>
                            </div>
                            <span class="tr-status-pill ${pillCls}">${pillTxt}</span>
                        </div>
                    `;
                }).join('')}
            </div>
        ` : '';

        const totalQp = tr.totalQualityPoints !== undefined
            ? Number(tr.totalQualityPoints)
            : (tr.terms || []).reduce((sum, t) => sum + (Number(t.qualityPoints) || 0), 0);

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card kpi-card-highlight">
                    <span class="kpi-label">Cumulative GPA (4.0 Scale)</span>
                    <span class="kpi-value">${Number(tr.cgpa).toFixed(2)} / 4.00</span>
                    <span class="kpi-meta">${totalQp.toFixed(1)} Quality Pts &middot; ${escapeHtml(tr.totalCredits)} Units &middot; Ref: ${escapeHtml(tr.verificationCode)}</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Total Credits Earned</span>
                    <span class="kpi-value">${escapeHtml(tr.totalCredits)}</span>
                    <span class="kpi-meta">${tr.terms.length} Completed Semester${tr.terms.length === 1 ? '' : 's'}</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Academic Standing</span>
                    <span class="kpi-value" style="font-size:1.35rem">${escapeHtml(tr.standing)}</span>
                    <span class="kpi-meta">${escapeHtml(tr.student.program)}</span>
                </div>
            </div>

            <div class="transcript-status-card ${isOfficialReady ? 'is-ready' : 'is-pending'}">
                <div class="transcript-status-head">
                    <div>
                        <span class="transcript-status-kicker">
                            ${isOfficialReady ? `${icon('award', 14)} Registrar-Issued Official Transcripts` : `${icon('clock', 14)} ${st.compiledCount} / ${st.registeredCount} ${escapeHtml(st.semester)} courses compiled`}
                        </span>
                        <h3 class="transcript-status-title">
                            Academic Transcripts
                        </h3>
                        <p class="transcript-status-desc">
                            View your unofficial academic record or request an official signed transcript from the Office of the Registrar.
                        </p>
                    </div>
                    <div class="transcript-actions-bar">
                        <button type="button" class="btn btn-primary btn-sm" id="btnRequestOfficialTranscript">
                            ${icon('mail', 15)} Request Official Transcript (Email PDF)
                        </button>
                        <button type="button" class="btn btn-secondary btn-sm" id="btnDownloadUnofficialTranscript">
                            ${icon('fileText', 15)} Unofficial Transcript (PDF)
                        </button>
                    </div>
                </div>
                ${trReqNoteHtml}
                ${!isOfficialReady ? checklistHtml : ''}
            </div>

            ${tr.terms.map((term) => {
                const termPts = term.qualityPoints !== undefined
                    ? Number(term.qualityPoints)
                    : (term.courses || []).reduce((s, c) => s + ((Number(c.credits) || 0) * (Number(c.gradePoints) || 0)), 0);
                const termCr = Number(term.termCredits || 0);
                return `
                <div class="data-card">
                    <div class="data-card-header">
                        <h2 class="data-card-title">${escapeHtml(term.semester)}</h2>
                        <span class="es-status-pill es-status-live">Term Pts: ${termPts.toFixed(1)} &middot; ${termCr} Units &middot; Term GPA: ${Number(term.termGPA).toFixed(2)} / 4.00</span>
                    </div>
                    <div class="table-wrap">
                        <table class="svu-table">
                            <thead>
                                <tr>
                                    <th>Code</th>
                                    <th>Course Title</th>
                                    <th>Lecturer</th>
                                    <th class="num">Units</th>
                                    <th class="num">Score (%)</th>
                                    <th class="num">Grade</th>
                                    <th class="num">GP (4.0)</th>
                                    <th class="num">Quality Pts</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${term.courses.map((c) => {
                                    const qp = c.qualityPoints !== undefined ? Number(c.qualityPoints) : ((Number(c.credits) || 0) * (Number(c.gradePoints) || 0));
                                    return `
                                    <tr>
                                        <td><span class="course-code-pill">${escapeHtml(c.code)}</span></td>
                                        <td><strong>${escapeHtml(c.title)}</strong></td>
                                        <td>${escapeHtml(c.lecturer)}</td>
                                        <td class="num">${escapeHtml(c.credits)}</td>
                                        <td class="num">${escapeHtml(c.score)}%</td>
                                        <td class="num"><span class="grade-badge ${c.grade.startsWith('A') ? 'grade-badge-top' : ''}">${escapeHtml(c.grade)}</span></td>
                                        <td class="num">${Number(c.gradePoints).toFixed(1)}</td>
                                        <td class="num"><strong>${qp.toFixed(1)}</strong></td>
                                    </tr>
                                `;
                                }).join('')}
                                <tr style="background:rgba(30,58,138,0.06);font-weight:700;">
                                    <td colspan="3"><strong>Term Totals</strong></td>
                                    <td class="num"><strong>${termCr} Units</strong></td>
                                    <td colspan="3" class="num"><strong>Quality Pts: ${termPts.toFixed(1)}</strong></td>
                                    <td class="num"><strong>GPA: ${Number(term.termGPA).toFixed(2)}</strong></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
            }).join('') || '<div class="card text-center">No compiled semester grades yet.</div>'}
        `;

        document.getElementById('btnRequestOfficialTranscript')?.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            btn.disabled = true;
            try {
                const res = await requestsService.requestOfficialTranscript();
                showToast(res.message || 'Official Transcript request sent to the Office of the Registrar!', 'success', 4500);
                await this.loadAll();
            } catch (err) {
                showToast(err.message || 'Could not submit official transcript request.', 'error');
                btn.disabled = false;
            }
        });
        document.getElementById('btnDownloadUnofficialTranscript')?.addEventListener('click', () => {
            printUnofficialTranscript(tr);
        });
    }

    destroy() {}
}

export default AcademicsView;
