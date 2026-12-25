/* ===========================
   PUBLIC COURSES DIRECTORY VIEW (#courses)
   Savannah Valley University — Powered by EduSphere
   Complete list of all courses offered across all 5 Schools & Majors,
   with downloadable A4 PDF sheet and CSV/Excel spreadsheet export.
   =========================== */

import catalogService from '../services/catalog-service.js';
import { printFullCoursesSheet, printMajorCurriculum } from '../utils/document-printer.js';
import { escapeHtml, showToast } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';

class CoursesView {
    constructor() {
        this.schools = [];
        this.majors = [];
        this.allCourses = [];
        this.categories = ['Core', 'Major', 'Lab/Practicum', 'Capstone'];
        this.filters = {
            schoolId: 'all',
            majorId: 'all',
            semester: 'all',
            category: 'all',
            search: ''
        };
        this.displayMode = 'grouped'; // 'grouped' | 'table'
        this.isDestroyed = false;
    }

    render() {
        return `
            <div class="portal-page courses-dir-page">
                <div class="portal-hero">
                    <div>
                        <span class="portal-kicker">Savannah Valley University &middot; Complete Course Catalog</span>
                        <h1 class="portal-title">All Courses Offered</h1>
                        <p class="portal-subtitle">Browse every course across all 5 schools and 50-course degree majors. Download the complete university course sheet as a clean printable PDF or Excel/CSV spreadsheet.</p>
                    </div>
                    <div class="portal-actions">
                        <button type="button" class="btn btn-primary" id="downloadCoursesPdfBtn" disabled>
                            ${icon('printer', 16)} Download Sheet (PDF / Print)
                        </button>
                        <button type="button" class="btn btn-secondary" id="downloadCoursesCsvBtn" disabled>
                            ${icon('download', 16)} Export Excel (.xlsx)
                        </button>
                        <a href="#programs" class="btn btn-secondary">
                            ${icon('graduationCap', 16)} Programs &amp; Fees
                        </a>
                    </div>
                </div>

                <div class="kpi-grid" id="coursesKpis">
                    <div class="kpi-card">
                        <span class="kpi-label">Total Courses</span>
                        <strong class="kpi-value" id="kpiTotalCourses">&mdash;</strong>
                        <span class="kpi-meta" id="kpiFilteredMeta">Across all published majors</span>
                    </div>
                    <div class="kpi-card">
                        <span class="kpi-label">Academic Schools</span>
                        <strong class="kpi-value" id="kpiTotalSchools">5</strong>
                        <span class="kpi-meta">SST, SBE, SHSS, SNHS &amp; SEAS</span>
                    </div>
                    <div class="kpi-card">
                        <span class="kpi-label">Degree Majors</span>
                        <strong class="kpi-value" id="kpiTotalMajors">&mdash;</strong>
                        <span class="kpi-meta">50 courses required / major</span>
                    </div>
                    <div class="kpi-card">
                        <span class="kpi-label">Credit Standard</span>
                        <strong class="kpi-value">3 Units</strong>
                        <span class="kpi-meta">5 courses (15 units) / semester</span>
                    </div>
                </div>

                <div class="portal-card courses-filter-card">
                    <div class="courses-filter-grid">
                        <div class="admin-search-wrap" style="flex:1;min-width:220px;">
                            ${icon('search', 16)}
                            <input type="text" id="cdSearch" class="form-input" placeholder="Search course code, title, major, or school...">
                        </div>
                        <select id="cdSchool" class="form-input" aria-label="Filter by School">
                            <option value="all">All 5 Schools</option>
                        </select>
                        <select id="cdMajor" class="form-input" aria-label="Filter by Major">
                            <option value="all">All Majors</option>
                        </select>
                        <select id="cdSemester" class="form-input" aria-label="Filter by Semester">
                            <option value="all">All Semesters (1–10)</option>
                            ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<option value="${n}">Semester ${n}</option>`).join('')}
                        </select>
                    </div>

                    <div class="courses-filter-bottom">
                        <div class="admin-filter-pills" id="cdCategoryPills">
                            ${['all', ...this.categories].map((cat) => `
                                <button type="button" class="filter-pill ${this.filters.category === cat ? 'active' : ''}" data-cd-cat="${escapeHtml(cat)}">${cat === 'all' ? 'All Categories' : escapeHtml(cat)}</button>
                            `).join('')}
                        </div>
                        <div class="admin-row-actions">
                            <button type="button" class="btn btn-secondary btn-sm" id="cdResetFilters">Reset</button>
                            <div class="courses-view-toggle" role="group" aria-label="Display mode">
                                <button type="button" class="filter-pill active" data-cd-mode="grouped">By Major</button>
                                <button type="button" class="filter-pill" data-cd-mode="table">Master Table</button>
                            </div>
                        </div>
                    </div>
                </div>

                <div id="coursesDirBody">
                    <div class="portal-card">
                        <p class="portal-subtitle">Loading all offered courses...</p>
                    </div>
                </div>
            </div>
        `;
    }

    async init() {
        this.isDestroyed = false;
        const hashParts = window.location.hash.split('?');
        if (hashParts.length > 1) {
            const params = new URLSearchParams(hashParts[1]);
            const q = (params.get('q') || '').trim();
            const school = (params.get('schoolId') || '').trim();
            if (q) {
                this.filters.search = q;
                const searchInput = document.getElementById('cdSearch');
                if (searchInput) searchInput.value = q;
            }
            if (school) {
                this.filters.schoolId = school;
            }
        }
        await this.loadData();
    }

    async loadData() {
        const body = document.getElementById('coursesDirBody');
        try {
            const res = await catalogService.getAllCourses({});
            if (this.isDestroyed) return;

            this.schools = res.schools || [];
            this.majors = res.majors || [];
            this.allCourses = res.courses || [];
            if (Array.isArray(res.categories) && res.categories.length) {
                this.categories = res.categories;
            }

            document.getElementById('downloadCoursesPdfBtn')?.removeAttribute('disabled');
            document.getElementById('downloadCoursesCsvBtn')?.removeAttribute('disabled');

            const totCoursesEl = document.getElementById('kpiTotalCourses');
            const totSchoolsEl = document.getElementById('kpiTotalSchools');
            const totMajorsEl = document.getElementById('kpiTotalMajors');
            if (totCoursesEl) totCoursesEl.textContent = String(this.allCourses.length);
            if (totSchoolsEl) totSchoolsEl.textContent = String(this.schools.length);
            if (totMajorsEl) totMajorsEl.textContent = String(this.majors.length);

            this.populateSchoolSelect();
            this.populateMajorSelect();
            this.renderResults();
        } catch (error) {
            if (this.isDestroyed) return;
            if (body) {
                body.innerHTML = `
                    <div class="portal-card">
                        <h3>Could not load courses catalog</h3>
                        <p class="portal-subtitle">${escapeHtml(error.message || 'Please make sure the backend server is running and try again.')}</p>
                    </div>
                `;
            }
        }
    }

    populateSchoolSelect() {
        const sel = document.getElementById('cdSchool');
        if (!sel) return;
        sel.innerHTML = `
            <option value="all">All ${this.schools.length} Schools</option>
            ${this.schools.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} (${escapeHtml(s.code)})</option>`).join('')}
        `;
        sel.value = this.filters.schoolId;
    }

    populateMajorSelect() {
        const sel = document.getElementById('cdMajor');
        if (!sel) return;
        const available = this.filters.schoolId === 'all'
            ? this.majors
            : this.majors.filter((m) => m.schoolId === this.filters.schoolId);

        if (this.filters.majorId !== 'all' && !available.some((m) => m.id === this.filters.majorId)) {
            this.filters.majorId = 'all';
        }

        sel.innerHTML = `
            <option value="all">All Majors (${available.length})</option>
            ${available.map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.code)})</option>`).join('')}
        `;
        sel.value = this.filters.majorId;
    }

    getFilteredCourses() {
        const { schoolId, majorId, semester, category, search } = this.filters;
        const q = search.trim().toLowerCase();

        return this.allCourses.filter((c) => {
            if (schoolId !== 'all' && String(c.schoolId).toLowerCase() !== schoolId.toLowerCase()) return false;
            if (majorId !== 'all' && String(c.majorId).toLowerCase() !== majorId.toLowerCase()) return false;
            if (semester !== 'all' && Number(c.semesterNumber) !== Number(semester)) return false;
            if (category !== 'all' && String(c.category).toLowerCase() !== category.toLowerCase()) return false;
            if (q) {
                const hay = `${c.code} ${c.title} ${c.majorName} ${c.majorCode} ${c.schoolName} ${c.schoolCode} ${c.category}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    getFilterLabel() {
        const parts = [];
        if (this.filters.schoolId !== 'all') {
            const s = this.schools.find((x) => x.id === this.filters.schoolId);
            parts.push(s ? s.name : this.filters.schoolId);
        } else {
            parts.push(`All ${this.schools.length} Schools`);
        }
        if (this.filters.majorId !== 'all') {
            const m = this.majors.find((x) => x.id === this.filters.majorId);
            if (m) parts.push(m.name);
        }
        if (this.filters.semester !== 'all') parts.push(`Semester ${this.filters.semester}`);
        if (this.filters.category !== 'all') parts.push(`Category: ${this.filters.category}`);
        if (this.filters.search.trim()) parts.push(`Search: "${this.filters.search.trim()}"`);
        return parts.join(' · ');
    }

    renderResults() {
        const body = document.getElementById('coursesDirBody');
        if (!body) return;

        const filtered = this.getFilteredCourses();
        const metaEl = document.getElementById('kpiFilteredMeta');
        if (metaEl) {
            metaEl.textContent = filtered.length === this.allCourses.length
                ? 'Showing all published courses'
                : `Showing ${filtered.length} matching course${filtered.length === 1 ? '' : 's'}`;
        }

        if (filtered.length === 0) {
            body.innerHTML = `
                <div class="portal-card">
                    <h3>No courses match your filters</h3>
                    <p class="portal-subtitle">Try clearing your search term or resetting the filters above.</p>
                </div>
            `;
            return;
        }

        if (this.displayMode === 'table') {
            body.innerHTML = `
                <div class="portal-card">
                    <div class="card-head" style="margin-bottom:0.85rem;">
                        <div>
                            <h3 class="card-title">Master Courses Table (${filtered.length})</h3>
                            <p class="card-subtitle">${escapeHtml(this.getFilterLabel())}</p>
                        </div>
                        <div class="admin-row-actions">
                            <button type="button" class="btn btn-secondary btn-sm" id="tblPrintFilteredBtn">${icon('printer', 14)} Print This List</button>
                            <button type="button" class="btn btn-secondary btn-sm" id="tblExportFilteredBtn">${icon('download', 14)} Export Excel (.xlsx)</button>
                        </div>
                    </div>
                    <div class="data-table-wrap">
                        <table class="data-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>School</th>
                                    <th>Major</th>
                                    <th>Sem</th>
                                    <th>Code</th>
                                    <th>Course Title</th>
                                    <th>Category</th>
                                    <th>Units</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${filtered.map((c, idx) => `
                                    <tr>
                                        <td>${idx + 1}</td>
                                        <td><span class="ticket-cat">${escapeHtml(c.schoolCode || c.schoolName)}</span></td>
                                        <td><div class="td-stack"><span class="td-primary">${escapeHtml(c.majorName)}</span><span class="td-meta">${escapeHtml(c.majorCode)}</span></div></td>
                                        <td>Sem ${escapeHtml(String(c.semesterNumber))}</td>
                                        <td><strong>${escapeHtml(c.code)}</strong></td>
                                        <td>${escapeHtml(c.title)}</td>
                                        <td><span class="ticket-cat">${escapeHtml(c.category)}</span></td>
                                        <td><strong>${escapeHtml(String(c.units))}</strong></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;

            document.getElementById('tblPrintFilteredBtn')?.addEventListener('click', () => {
                printFullCoursesSheet({ courses: filtered, schools: this.schools, filterLabel: this.getFilterLabel() });
            });
            document.getElementById('tblExportFilteredBtn')?.addEventListener('click', () => this.handleCsvExport());
            return;
        }

        // Grouped by School -> Major
        const schoolMap = new Map();
        for (const c of filtered) {
            if (!schoolMap.has(c.schoolId)) {
                schoolMap.set(c.schoolId, {
                    id: c.schoolId,
                    name: c.schoolName,
                    code: c.schoolCode,
                    majors: new Map()
                });
            }
            const sEntry = schoolMap.get(c.schoolId);
            if (!sEntry.majors.has(c.majorId)) {
                sEntry.majors.set(c.majorId, {
                    id: c.majorId,
                    name: c.majorName,
                    code: c.majorCode,
                    courses: []
                });
            }
            sEntry.majors.get(c.majorId).courses.push(c);
        }

        body.innerHTML = [...schoolMap.values()].map((sGroup) => `
            <section class="prog-school-section" style="margin-bottom:1.65rem;">
                <div class="courses-school-banner">
                    <div>
                        <span class="prog-school-code">${escapeHtml(sGroup.code || 'SCHOOL')}</span>
                        <h2 style="margin:0;font-size:1.22rem;font-weight:800;color:var(--color-text);">${escapeHtml(sGroup.name)}</h2>
                    </div>
                    <span class="status-pill-verified">${sGroup.majors.size} Major${sGroup.majors.size === 1 ? '' : 's'}</span>
                </div>

                ${[...sGroup.majors.values()].map((mGroup) => {
                    const units = mGroup.courses.reduce((s, x) => s + (Number(x.units) || 3), 0);
                    return `
                        <article class="portal-card course-group-card">
                            <div class="course-group-head">
                                <div>
                                    <h3 class="card-title" style="margin:0;">${escapeHtml(mGroup.name)} <span class="td-meta">(${escapeHtml(mGroup.code)})</span></h3>
                                    <p class="card-subtitle" style="margin:0.15rem 0 0;">${mGroup.courses.length} course${mGroup.courses.length === 1 ? '' : 's'} shown &middot; ${units} total units</p>
                                </div>
                                <div class="admin-row-actions">
                                    <button type="button" class="btn btn-secondary btn-sm" data-print-major-sheet="${escapeHtml(mGroup.id)}">${icon('printer', 14)} Print Major Sheet</button>
                                    <button type="button" class="btn btn-secondary btn-sm" data-csv-major="${escapeHtml(mGroup.id)}">${icon('download', 14)} Excel</button>
                                </div>
                            </div>

                            <div class="data-table-wrap">
                                <table class="data-table">
                                    <thead>
                                        <tr>
                                            <th style="width:92px;">Semester</th>
                                            <th style="width:110px;">Code</th>
                                            <th>Course Title</th>
                                            <th style="width:130px;">Category</th>
                                            <th style="width:70px;">Units</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${mGroup.courses.map((c) => `
                                            <tr>
                                                <td>Sem ${escapeHtml(String(c.semesterNumber))}</td>
                                                <td><strong>${escapeHtml(c.code)}</strong></td>
                                                <td>${escapeHtml(c.title)}</td>
                                                <td><span class="ticket-cat">${escapeHtml(c.category)}</span></td>
                                                <td><strong>${escapeHtml(String(c.units))}</strong></td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </article>
                    `;
                }).join('')}
            </section>
        `).join('');

        body.querySelectorAll('[data-print-major-sheet]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                const majorId = btn.dataset.printMajorSheet;
                try {
                    const detail = await catalogService.getMajorDetail(majorId);
                    printMajorCurriculum(detail.major, detail.school, detail.feeStructure);
                } catch (err) {
                    showToast(err.message || 'Could not load major curriculum.', 'error');
                }
            });
        });

        body.querySelectorAll('[data-csv-major]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await catalogService.downloadCoursesExcel({ majorId: btn.dataset.csvMajor });
                    showToast('Major course sheet Excel workbook downloaded.', 'success');
                } catch (err) {
                    showToast(err.message || 'Could not download CSV.', 'error');
                }
            });
        });
    }

    async handleCsvExport() {
        try {
            await catalogService.downloadCoursesExcel(this.filters);
            showToast('Branded courses Excel workbook (.xlsx) downloaded.', 'success');
        } catch (err) {
            showToast(err.message || 'Could not download Excel workbook.', 'error');
        }
    }

    attachEventListeners() {
        document.getElementById('downloadCoursesPdfBtn')?.addEventListener('click', () => {
            const filtered = this.getFilteredCourses();
            if (!filtered.length) return showToast('No courses to print.', 'info');
            printFullCoursesSheet({
                courses: filtered,
                schools: this.schools,
                filterLabel: this.getFilterLabel()
            });
        });

        document.getElementById('downloadCoursesCsvBtn')?.addEventListener('click', () => this.handleCsvExport());

        document.getElementById('cdSearch')?.addEventListener('input', (e) => {
            this.filters.search = e.target.value;
            this.renderResults();
        });

        document.getElementById('cdSchool')?.addEventListener('change', (e) => {
            this.filters.schoolId = e.target.value;
            this.populateMajorSelect();
            this.renderResults();
        });

        document.getElementById('cdMajor')?.addEventListener('change', (e) => {
            this.filters.majorId = e.target.value;
            this.renderResults();
        });

        document.getElementById('cdSemester')?.addEventListener('change', (e) => {
            this.filters.semester = e.target.value;
            this.renderResults();
        });

        document.querySelectorAll('[data-cd-cat]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.filters.category = btn.dataset.cdCat;
                document.querySelectorAll('[data-cd-cat]').forEach((b) => b.classList.toggle('active', b === btn));
                this.renderResults();
            });
        });

        document.querySelectorAll('[data-cd-mode]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.displayMode = btn.dataset.cdMode;
                document.querySelectorAll('[data-cd-mode]').forEach((b) => b.classList.toggle('active', b === btn));
                this.renderResults();
            });
        });

        document.getElementById('cdResetFilters')?.addEventListener('click', () => {
            this.filters = { schoolId: 'all', majorId: 'all', semester: 'all', category: 'all', search: '' };
            const sInp = document.getElementById('cdSearch');
            const sSem = document.getElementById('cdSemester');
            if (sInp) sInp.value = '';
            if (sSem) sSem.value = 'all';
            document.querySelectorAll('[data-cd-cat]').forEach((b) => b.classList.toggle('active', b.dataset.cdCat === 'all'));
            this.populateSchoolSelect();
            this.populateMajorSelect();
            this.renderResults();
        });
    }

    destroy() {
        this.isDestroyed = true;
    }
}

export default CoursesView;
