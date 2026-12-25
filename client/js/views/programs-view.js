/* ===========================
   PUBLIC PROGRAMS, 50-COURSE CURRICULA & SCHOOL FEES VIEW (#programs)
   Savannah Valley University — Powered by EduSphere
   Allows prospective applicants and students to browse all 5 Schools,
   view & print 50-course major roadmaps, and inspect Finance Fee Structures.
   =========================== */

import catalogService from '../services/catalog-service.js';
import {
    printFeeStructure,
    printAllSchoolsFeeStructure,
    printMajorCurriculum,
    printFullProspectus,
    printAcademicCalendar
} from '../utils/document-printer.js';
import { escapeHtml, showToast } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';

function formatKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

class ProgramsView {
    constructor() {
        this.schools = [];
        this.majors = [];
        this.feeStructures = [];
        this.academicCalendar = null;
        this.academicRules = {
            coursesPerSemester: 5,
            unitsPerCourse: 3,
            unitsPerSemester: 15,
            totalCoursesRequired: 50,
            totalUnitsRequired: 150,
            totalSemesters: 10
        };
        this.schoolFilter = 'all';
        this.search = '';
        this.isDestroyed = false;
    }

    render() {
        return `
            <div class="portal-page programs-page">
                <div class="portal-hero">
                    <div>
                        <span class="portal-kicker">Savannah Valley University &middot; Academic Prospectus</span>
                        <h1 class="portal-title">Schools, Majors &amp; Fee Structures</h1>
                        <p class="portal-subtitle">Explore our 5 academic schools, complete 50-course degree curricula (3 units each &middot; 5 courses per semester), and official Finance fee schedules.</p>
                    </div>
                    <div class="portal-actions">
                        <button type="button" class="btn btn-gold" id="printAllFeesBtn" disabled>
                            ${icon('wallet', 16)} All-Schools Fee Structure (PDF)
                        </button>
                        <button type="button" class="btn btn-secondary" id="printAcademicCalBtn" disabled>
                            ${icon('calendar', 16)} Academic Calendar (PDF)
                        </button>
                        <a href="#courses" class="btn btn-secondary">
                            ${icon('bookOpen', 16)} All Courses Sheet
                        </a>
                        <button type="button" class="btn btn-secondary" id="exportAllCoursesCsvBtn">
                            ${icon('download', 16)} Courses Excel (.xlsx)
                        </button>
                        <button type="button" class="btn btn-secondary" id="printProspectusBtn" disabled>
                            ${icon('printer', 16)} Print Prospectus (A4)
                        </button>
                        <a href="#apply" class="btn btn-primary">
                            ${icon('graduationCap', 16)} Apply / Register
                        </a>
                    </div>
                </div>

                <div class="kpi-grid" id="programsStats">
                    <div class="kpi-card">
                        <span class="kpi-label">Academic Schools</span>
                        <strong class="kpi-value">5</strong>
                        <span class="kpi-meta">Across Science, Business, Humanities, Nursing &amp; Engineering</span>
                    </div>
                    <div class="kpi-card">
                        <span class="kpi-label">Courses per Major</span>
                        <strong class="kpi-value">50</strong>
                        <span class="kpi-meta">150 total units to graduate</span>
                    </div>
                    <div class="kpi-card">
                        <span class="kpi-label">Semester Load</span>
                        <strong class="kpi-value">5 Courses</strong>
                        <span class="kpi-meta">3 units each &middot; 15 units / semester</span>
                    </div>
                    <div class="kpi-card">
                        <span class="kpi-label">Program Duration</span>
                        <strong class="kpi-value">10 Semesters</strong>
                        <span class="kpi-meta">Spring &middot; Summer &middot; Fall calendar</span>
                    </div>
                </div>

                <div class="portal-card programs-toolbar-card">
                    <div class="admin-toolbar" style="margin-bottom:0;">
                        <div class="admin-search-wrap">
                            ${icon('search', 16)}
                            <input type="text" id="programsSearchInput" class="form-input" placeholder="Search school, major, or course title/code...">
                        </div>
                        <div class="admin-filter-pills" id="programsSchoolPills"></div>
                    </div>
                </div>

                <div id="programsCatalogBody">
                    <div class="portal-card">
                        <p class="portal-subtitle">Loading schools, majors and official fee structures...</p>
                    </div>
                </div>

                <div id="curriculumModalRoot"></div>
            </div>
        `;
    }

    async init() {
        this.isDestroyed = false;
        await this.loadCatalog();
    }

    async loadCatalog() {
        const body = document.getElementById('programsCatalogBody');
        try {
            const [res, calOriRes] = await Promise.all([
                catalogService.getPublicCatalog(),
                catalogService.getCalendarAndOrientation().catch(() => null)
            ]);
            if (this.isDestroyed) return;

            this.schools = res.schools || [];
            this.majors = res.majors || [];
            this.feeStructures = res.feeStructures || [];
            if (res.academicRules) this.academicRules = res.academicRules;
            if (calOriRes?.success) {
                this.academicCalendar = calOriRes.calendar || null;
            }

            const printBtn = document.getElementById('printProspectusBtn');
            if (printBtn) printBtn.disabled = false;
            const printFeesBtn = document.getElementById('printAllFeesBtn');
            if (printFeesBtn) printFeesBtn.disabled = false;
            if (this.academicCalendar) document.getElementById('printAcademicCalBtn')?.removeAttribute('disabled');

            this.renderSchoolPills();
            this.renderCatalog();
        } catch (error) {
            if (this.isDestroyed) return;
            if (body) {
                body.innerHTML = `
                    <div class="portal-card">
                        <h3>Unable to load academic prospectus</h3>
                        <p class="portal-subtitle">${escapeHtml(error.message || 'Please make sure the backend server is running and try again.')}</p>
                    </div>
                `;
            }
        }
    }

    renderSchoolPills() {
        const wrap = document.getElementById('programsSchoolPills');
        if (!wrap) return;
        const pills = [
            `<button type="button" class="filter-pill ${this.schoolFilter === 'all' ? 'active' : ''}" data-school-filter="all">All Schools (${this.schools.length})</button>`,
            ...this.schools.map((s) => `
                <button type="button" class="filter-pill ${this.schoolFilter === s.id ? 'active' : ''}" data-school-filter="${escapeHtml(s.id)}">${escapeHtml(s.code || s.name)}</button>
            `)
        ];
        wrap.innerHTML = pills.join('');
        wrap.querySelectorAll('[data-school-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.schoolFilter = btn.dataset.schoolFilter;
                this.renderSchoolPills();
                this.renderCatalog();
            });
        });
    }

    renderCatalog() {
        const body = document.getElementById('programsCatalogBody');
        if (!body) return;

        const q = this.search.trim().toLowerCase();
        const visibleSchools = this.schools.filter((s) => this.schoolFilter === 'all' || s.id === this.schoolFilter);

        const sectionsHtml = visibleSchools.map((school) => {
            const schoolMajors = (school.majors || this.majors.filter((m) => m.schoolId === school.id)).filter((m) => {
                if (!q) return true;
                const courseHay = (m.courses || []).map((c) => `${c.code} ${c.title}`).join(' ');
                return `${school.name} ${school.code} ${m.name} ${m.code} ${m.description} ${courseHay}`.toLowerCase().includes(q);
            });

            if (q && schoolMajors.length === 0) return '';

            const fee = school.feeStructure || this.feeStructures.find(
                (f) => f.scope === 'school' && (f.schoolId === school.id || f.school === school.name)
            ) || null;

            return `
                <section class="prog-school-section" aria-labelledby="school-${escapeHtml(school.id)}">
                    <div class="prog-school-header">
                        <div>
                            <span class="prog-school-code">${escapeHtml(school.code || 'SCHOOL')}</span>
                            <h2 id="school-${escapeHtml(school.id)}" class="prog-school-title">${escapeHtml(school.name)}</h2>
                            <p class="prog-school-desc">${escapeHtml(school.description || '')}</p>
                            <div class="prog-school-meta">
                                <span>${icon('user', 14)} Dean: <strong>${escapeHtml(school.dean || 'TBA')}</strong></span>
                                <span>${icon('bookOpen', 14)} ${schoolMajors.length} Major${schoolMajors.length === 1 ? '' : 's'}</span>
                            </div>
                        </div>

                        <div class="prog-fee-strip ${fee ? '' : 'is-pending'}">
                            ${fee ? `
                                <div class="prog-fee-strip-label">Official Fee Schedule (${escapeHtml(fee.academicYear || '2026/2027')})</div>
                                <div class="prog-fee-strip-val">${escapeHtml(formatKES(fee.totalPerSemester))} <small>/ semester</small></div>
                                <div class="prog-fee-strip-sub">
                                    ${fee.ratePerUnit ? `${escapeHtml(formatKES(fee.ratePerUnit))} / unit &middot; ` : ''}
                                    5 courses (15 units) + ${escapeHtml(formatKES(fee.statutoryTotal))} statutory
                                </div>
                                <button type="button" class="btn btn-secondary btn-sm" data-print-school-fee="${escapeHtml(school.id)}">
                                    ${icon('printer', 14)} Print School Fee Sheet (A4)
                                </button>
                            ` : `
                                <div class="prog-fee-strip-label">School Fee Structure</div>
                                <div class="prog-fee-strip-pending">Pending Student Finance publication</div>
                                <small class="prog-fee-strip-sub">Once Finance sets the unit rate, it displays here automatically.</small>
                            `}
                        </div>
                    </div>

                    <div class="prog-majors-grid">
                        ${schoolMajors.map((major) => {
                            const count = major.courseCount ?? (major.courses || []).length;
                            const units = major.totalUnits ?? (count * 3);
                            const complete = count >= 50;
                            return `
                                <article class="prog-major-card">
                                    <div class="prog-major-top">
                                        <span class="prog-major-code">${escapeHtml(major.code || 'MAJ')}</span>
                                        <span class="${complete ? 'status-pill-verified' : 'status-pill-pending'}">${count} / 50 Courses &middot; ${units} Units</span>
                                    </div>
                                    <h3 class="prog-major-name">${escapeHtml(major.name)}</h3>
                                    <p class="prog-major-desc">${escapeHtml(major.description || 'Structured 10-semester major curriculum.')}</p>
                                    <div class="prog-major-facts">
                                        <span>${escapeHtml(major.degreeLevel || 'Undergraduate')}</span>
                                        <span>5 Courses / Sem</span>
                                        <span>3 Units / Course</span>
                                        <span>10 Semesters</span>
                                    </div>
                                    <div class="prog-major-actions">
                                        <button type="button" class="btn btn-primary btn-sm" data-view-major="${escapeHtml(major.id)}">
                                            ${icon('bookOpen', 14)} View Curriculum
                                        </button>
                                        <button type="button" class="btn btn-secondary btn-sm" data-print-major="${escapeHtml(major.id)}">
                                            ${icon('printer', 14)} Print A4
                                        </button>
                                        <a href="#apply" class="btn btn-secondary btn-sm">Apply</a>
                                    </div>
                                </article>
                            `;
                        }).join('') || '<div class="portal-card"><p class="portal-subtitle">No published majors in this school yet.</p></div>'}
                    </div>
                </section>
            `;
        }).filter(Boolean).join('');

        body.innerHTML = sectionsHtml || `
            <div class="portal-card">
                <h3>No matching programmes found</h3>
                <p class="portal-subtitle">Try clearing your search term or selecting "All Schools".</p>
            </div>
        `;

        body.querySelectorAll('[data-print-school-fee]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const school = this.schools.find((s) => s.id === btn.dataset.printSchoolFee);
                const fee = school?.feeStructure || this.feeStructures.find((f) => f.scope === 'school' && f.schoolId === school?.id);
                if (fee) printFeeStructure(fee, null, this.feeStructures);
            });
        });

        body.querySelectorAll('[data-view-major]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const major = this.majors.find((m) => m.id === btn.dataset.viewMajor);
                if (major) this.openCurriculumModal(major);
            });
        });

        body.querySelectorAll('[data-print-major]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const major = this.majors.find((m) => m.id === btn.dataset.printMajor);
                if (!major) return;
                const school = this.schools.find((s) => s.id === major.schoolId);
                printMajorCurriculum(major, school, major.feeStructure || school?.feeStructure || null);
            });
        });
    }

    openCurriculumModal(major) {
        const root = document.getElementById('curriculumModalRoot');
        if (!root) return;

        const school = this.schools.find((s) => s.id === major.schoolId) || null;
        const fee = major.feeStructure || school?.feeStructure || null;
        const courses = Array.isArray(major.courses) ? major.courses : [];
        let activeSem = 'all';

        const renderBody = () => {
            const semesters = activeSem === 'all' ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [Number(activeSem)];
            const blocks = semesters.map((sem) => {
                const list = courses.filter((c) => Number(c.semesterNumber) === sem);
                const units = list.reduce((s, c) => s + (Number(c.units) || 3), 0);
                return `
                    <div class="prog-sem-block">
                        <div class="prog-sem-head">
                            <strong>Semester ${sem}</strong>
                            <span>${list.length} courses &middot; ${units} units</span>
                        </div>
                        <div class="data-table-wrap">
                            <table class="data-table">
                                <thead><tr><th>Code</th><th>Course Title</th><th>Category</th><th>Units</th></tr></thead>
                                <tbody>
                                    ${list.map((c) => `
                                        <tr>
                                            <td><strong>${escapeHtml(c.code)}</strong></td>
                                            <td>${escapeHtml(c.title)}</td>
                                            <td><span class="ticket-cat">${escapeHtml(c.category || 'Major')}</span></td>
                                            <td>${escapeHtml(String(c.units || 3))}</td>
                                        </tr>
                                    `).join('') || '<tr><td colspan="4">No courses assigned yet.</td></tr>'}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            }).join('');

            const semTabs = [
                `<button type="button" class="filter-pill ${activeSem === 'all' ? 'active' : ''}" data-sem-tab="all">All (${courses.length})</button>`,
                ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => {
                    const cnt = courses.filter((c) => Number(c.semesterNumber) === n).length;
                    return `<button type="button" class="filter-pill ${activeSem === String(n) ? 'active' : ''}" data-sem-tab="${n}">Sem ${n} (${cnt})</button>`;
                })
            ].join('');

            root.innerHTML = `
                <div class="admin-modal-backdrop" id="curriculumBackdrop">
                    <div class="admin-modal" role="dialog" aria-modal="true" style="max-width:860px;max-height:90vh;overflow:auto;">
                        <div class="admin-modal-head">
                            <div>
                                <div class="prog-school-code" style="margin-bottom:2px;">${escapeHtml(school?.name || major.schoolName || '')}</div>
                                <h3>${escapeHtml(major.name)}</h3>
                            </div>
                            <button type="button" class="btn btn-secondary btn-sm" id="closeCurriculumModal">${icon('x', 16)}</button>
                        </div>

                        <p class="portal-subtitle" style="margin-bottom:0.85rem;">${escapeHtml(major.description || '')}</p>

                        ${fee ? `
                            <div class="ws-info-note" style="margin-bottom:0.9rem;">
                                <strong>Official School Tuition:</strong> ${fee.ratePerUnit ? `${escapeHtml(formatKES(fee.ratePerUnit))} / unit &middot; ` : ''}
                                <strong>${escapeHtml(formatKES(fee.totalPerSemester))}</strong> per semester (5 courses &middot; 15 units + statutory levies) &middot;
                                Est. Full Programme (10 Semesters): <strong>${escapeHtml(formatKES(fee.fullProgramTotal || fee.totalPerSemester * 10))}</strong>
                            </div>
                        ` : ''}

                        <div class="admin-filter-pills" style="margin-bottom:1rem;flex-wrap:wrap;">${semTabs}</div>

                        <div class="prog-sem-list">${blocks}</div>

                        <div class="admin-form-actions" style="margin-top:1rem;">
                            <button type="button" class="btn btn-secondary" id="printMajorModalBtn">${icon('printer', 15)} Print Curriculum (A4)</button>
                            ${fee ? `<button type="button" class="btn btn-secondary" id="printMajorFeeBtn">${icon('wallet', 15)} Print Fee Structure (A4)</button>` : ''}
                            <a href="#apply" class="btn btn-primary">Apply for This Major</a>
                        </div>
                    </div>
                </div>
            `;

            const close = () => { root.innerHTML = ''; };
            document.getElementById('closeCurriculumModal')?.addEventListener('click', close);
            document.getElementById('curriculumBackdrop')?.addEventListener('click', (e) => {
                if (e.target.id === 'curriculumBackdrop') close();
            });
            document.getElementById('printMajorModalBtn')?.addEventListener('click', () => {
                printMajorCurriculum(major, school, fee);
            });
            document.getElementById('printMajorFeeBtn')?.addEventListener('click', () => {
                if (fee) printFeeStructure(fee, null, this.feeStructures);
            });
            root.querySelectorAll('[data-sem-tab]').forEach((btn) => {
                btn.addEventListener('click', () => {
                    activeSem = btn.dataset.semTab;
                    renderBody();
                });
            });
        };

        renderBody();
    }

    attachEventListeners() {
        document.getElementById('programsSearchInput')?.addEventListener('input', (e) => {
            this.search = e.target.value;
            this.renderCatalog();
        });

        document.getElementById('exportAllCoursesCsvBtn')?.addEventListener('click', async () => {
            try {
                await catalogService.downloadCoursesExcel({});
                showToast('Branded courses Excel workbook (.xlsx) downloaded.', 'success');
            } catch (err) {
                showToast(err.message || 'Could not export courses CSV.', 'error');
            }
        });

        document.getElementById('printAllFeesBtn')?.addEventListener('click', () => {
            if (!this.feeStructures.length) return showToast('Fee structures are still loading.', 'info');
            printAllSchoolsFeeStructure({
                feeStructures: this.feeStructures,
                schools: this.schools
            });
        });

        document.getElementById('printProspectusBtn')?.addEventListener('click', () => {
            if (!this.schools.length) return showToast('Catalog is still loading.', 'info');
            printFullProspectus({
                schools: this.schools,
                majors: this.majors,
                feeStructures: this.feeStructures
            });
        });

        document.getElementById('printAcademicCalBtn')?.addEventListener('click', () => {
            if (!this.academicCalendar) return showToast('Academic calendar is still loading.', 'info');
            printAcademicCalendar(this.academicCalendar);
        });
    }

    destroy() {
        this.isDestroyed = true;
    }
}

export default ProgramsView;
