/* ===========================
   LOGIN & REGISTRATION VIEW
   Savannah Valley University — Powered by EduSphere
   - Portal Login requires issued @svu.ac.ke school email & password
   - Student & Faculty Registration accepts personal email and issues
     an @svu.ac.ke username (First initial + Surname) + password upon approval
   =========================== */

import authService from '../services/auth-service.js';
import adminService from '../services/admin-service.js';
import requestsService from '../services/requests-service.js';
import campusConfigService from '../config/campus-config.js';
import { renderBrandMark } from '../components/navigation.js';
import { escapeHtml, validateEmail } from '../utils/ui-utils.js';
import {
    STAFF_EMAIL_DOMAIN,
    ROLE_NAMES,
    isSchoolEmail,
    getDefaultRouteForRole
} from '../config/roles.js';
import { icon } from '../utils/icons.js';
import {
    getUpcomingSemesters,
    printAllSchoolsFeeStructure,
    printAcademicCalendar
} from '../utils/document-printer.js';
import { createPassportPhotoEditor } from '../utils/passport-photo-editor.js';
import catalogService from '../services/catalog-service.js';

const QUALIFICATION_GRADES = {
    KCSE: ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D'],
    'A-Level / IB': ['2+ Principal Passes', 'IB 28+ Points', 'Distinction / Merit', '1 Principal Pass'],
    Diploma: ['Distinction', 'Credit', 'Pass'],
    "Bachelor's Degree": ['First Class', 'Second Class Upper', 'Second Class Lower (with experience)', 'Pass']
};

const CATEGORY_OPTIONS = {
    student: {
        label: 'Academic Program',
        placeholder: 'Select your academic program...',
        groups: [
            {
                group: 'School of Computing & Technology',
                items: [
                    'BSc. Applied Computer Technology',
                    'BSc. Software Engineering',
                    'BSc. Computer Science',
                    'BSc. Data Science & Analytics',
                    'BSc. Cybersecurity & Networks',
                    'BSc. Information Systems & Technology'
                ]
            },
            {
                group: 'School of Business & Economics',
                items: [
                    'Bachelor of Commerce (BCom)',
                    'BSc. International Business Administration',
                    'BSc. Finance & Accounting',
                    'BSc. Entrepreneurship & Innovation'
                ]
            },
            {
                group: 'School of Engineering & Sciences',
                items: [
                    'BSc. Electrical & Electronic Engineering',
                    'BSc. Applied Statistics & Mathematics',
                    'BSc. Environmental Science'
                ]
            },
            {
                group: 'School of Humanities & Social Sciences',
                items: [
                    'BA. International Relations',
                    'BA. Journalism & Digital Media',
                    'BA. Psychology'
                ]
            },
            {
                group: 'Postgraduate Studies',
                items: [
                    'MSc. Information Systems',
                    'Master of Business Administration (MBA)'
                ]
            }
        ]
    },
    faculty: {
        label: 'Academic School / Department',
        placeholder: 'Select your academic department...',
        groups: [
            {
                group: 'Academic Departments',
                items: [
                    'Department of Computer Science',
                    'Department of Software Engineering & IT',
                    'Department of Data Science & Analytics',
                    'Department of Electrical & Network Engineering',
                    'Department of Mathematics & Statistics',
                    'School of Business & Economics',
                    'School of Humanities & Social Sciences',
                    'School of Communication & Media',
                    'School of Graduate Studies & Research'
                ]
            }
        ]
    },
    staff: {
        label: 'Administrative Office / Unit',
        placeholder: 'Select your office or unit...',
        groups: [
            {
                group: 'Administrative Units',
                items: [
                    'Office of the Registrar',
                    "Office of the Finance Director",
                    'Admissions & Enrollment',
                    'ICT & Digital Services',
                    'University Library Services',
                    'Dean of Students & Campus Life',
                    'Estates, Facilities & Room Scheduling',
                    'Campus Safety & Security',
                    'Human Resources & Administration',
                    'Health & Wellness Center'
                ]
            }
        ]
    }
};

class LoginView {
    constructor(mode = 'portal') {
        // mode: 'portal' (dedicated Sign-In gateway) | 'apply' (dedicated Admissions application)
        this.pageMode = mode === 'apply' ? 'apply' : 'portal';
        this.isLoginMode = this.pageMode !== 'apply';
        this.escHandler = null;
    }

    render() {
        const campus = campusConfigService.get();
        const campusName = campus.campusName || 'Savannah Valley University';

        if (this.pageMode === 'apply') {
            return this.renderApplyPage(campusName, campus);
        }

        const subtitle = 'Student, Faculty & Staff Portal';

        return `
            <div class="auth-container">
                <div class="auth-card">
                    <div class="auth-header">
                        <div class="auth-logo">${renderBrandMark('auth')}</div>
                        <h1 class="auth-title">${escapeHtml(campusName)}</h1>
                        <p class="auth-subtitle">${escapeHtml(subtitle)}</p>
                    </div>

                    <!-- Login Form (Issued @svu.ac.ke credentials only) -->
                    <form class="auth-form" id="loginForm">
                        <div class="form-group">
                            <label for="loginEmail" class="form-label">University Email Address</label>
                            <input
                                type="email"
                                id="loginEmail"
                                class="form-input"
                                placeholder="e.g. jowiti@${STAFF_EMAIL_DOMAIN}"
                                required
                                autocomplete="email">
                        </div>

                        <div class="form-group">
                            <label for="loginPassword" class="form-label">Password</label>
                            <div class="password-input-wrap">
                                <input
                                    type="password"
                                    id="loginPassword"
                                    class="form-input"
                                    placeholder="••••••••"
                                    required
                                    autocomplete="current-password"
                                    minlength="6">
                                <button
                                    type="button"
                                    class="password-toggle-btn"
                                    data-toggle-password="loginPassword"
                                    aria-label="Show password"
                                    aria-pressed="false">
                                    ${icon('eye', 18)}
                                </button>
                            </div>
                        </div>

                        <div class="form-footer">
                            <label class="checkbox-label">
                                <input type="checkbox" id="rememberMe">
                                <span>Remember me</span>
                            </label>
                            <a href="#" class="forgot-password-link" id="forgotPasswordLink">
                                Forgot Password?
                            </a>
                        </div>

                        <button type="submit" class="btn btn-primary btn-block" id="loginBtn">
                            <span class="btn-text">Sign In to Portal</span>
                            <span class="btn-loader hidden"></span>
                        </button>

                        <p class="form-hint" style="margin:0.8rem 0 0;">
                            Sign in with your <strong>@${STAFF_EMAIL_DOMAIN}</strong> university email and password.
                        </p>
                        <div class="auth-message hidden" id="loginMessage"></div>

                        <div style="margin-top:1.15rem;padding-top:0.9rem;border-top:1px solid var(--color-border-light);display:flex;flex-direction:column;gap:0.45rem;text-align:center;font-size:0.84rem;">
                            <a href="#apply" style="color:var(--color-primary);font-weight:700;text-decoration:none;">Prospective student? Apply for Admission &rarr;</a>
                            <a href="#home" style="color:var(--color-text-secondary);text-decoration:none;">&larr; Back to Savannah Valley University Website</a>
                        </div>
                    </form>

                    <div class="auth-powered-by">
                        Powered by <strong>EduSphere</strong>
                    </div>
                </div>

                <!-- Forgot Password Modal -->
                <div id="forgotPasswordModal" class="auth-modal hidden">
                    <div class="auth-modal-overlay" id="forgotPasswordOverlay"></div>
                    <div class="auth-modal-content">
                        <button class="auth-modal-close" id="forgotPasswordClose" type="button">✕</button>
                        <div class="auth-modal-body">
                            <h2 class="auth-modal-title">Request Password Reset</h2>
                            <p class="auth-modal-description">
                                Submit a reset request to <strong>ICT &amp; Digital Services</strong>. Once verified, your updated <strong>@${STAFF_EMAIL_DOMAIN}</strong> login password will be sent to your registered personal email address.
                            </p>

                            <form id="forgotPasswordForm">
                                <div class="form-group">
                                    <label for="resetEmail" class="form-label">University Email or Registration Number *</label>
                                    <input
                                        type="text"
                                        id="resetEmail"
                                        class="form-input"
                                        placeholder="e.g. jowiti@${STAFF_EMAIL_DOMAIN} or 2026100001"
                                        required>
                                </div>

                                <div class="form-group">
                                    <label for="resetPersonalEmail" class="form-label">Registered Personal Email (Optional)</label>
                                    <input
                                        type="email"
                                        id="resetPersonalEmail"
                                        class="form-input"
                                        placeholder="Email you used during registration"
                                        autocomplete="email">
                                </div>

                                <div class="form-group">
                                    <label for="resetNote" class="form-label">Note for ICT (Optional)</label>
                                    <input
                                        type="text"
                                        id="resetNote"
                                        class="form-input"
                                        placeholder="e.g. Forgot password / cannot access portal">
                                </div>

                                <div class="auth-message hidden" id="resetMessage"></div>

                                <div class="auth-modal-actions">
                                    <button type="button" class="btn btn-secondary" id="resetCancelBtn">
                                        Cancel
                                    </button>
                                    <button type="submit" class="btn btn-primary" id="resetSubmitBtn">
                                        <span class="btn-text">Request ICT Reset</span>
                                        <span class="btn-loader hidden"></span>
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    renderApplyPage(campusName) {
        const upcomingSemesters = getUpcomingSemesters(new Date(), 3);
        return `
            <div class="apply-shell">
                <div class="apply-wrapper">
                    <header class="apply-topbar">
                        <div class="apply-topbar-brand">
                            ${renderBrandMark('auth')}
                            <div>
                                <span class="apply-kicker">Office of the Registrar &amp; Admissions &middot; 2026/2027</span>
                                <h1>Online Admissions Application</h1>
                                <p>${escapeHtml(campusName)} &mdash; Complete your online application to Savannah Valley University.</p>
                            </div>
                        </div>
                        <div class="apply-topbar-actions">
                            <a href="#programs" class="btn es-btn-hero-glass btn-sm">Schools &amp; Majors</a>
                            <a href="#courses" class="btn es-btn-hero-glass btn-sm">All Courses</a>
                            <a href="#home" class="btn es-btn-amber btn-sm">&larr; University Website</a>
                        </div>
                    </header>

                    <div class="apply-layout-grid" id="applyLayoutGrid">
                        <main class="apply-form-card">
                            <form class="auth-form" id="registerForm">
                                <!-- Section 01: Personal & Contact Information -->
                                <section class="apply-section-card">
                                    <div class="apply-section-head">
                                        <span class="apply-step-badge">01</span>
                                        <div>
                                            <h2>Personal &amp; Contact Information</h2>
                                            <p>Provide your legal name as it appears on your National ID, Passport, or academic certificates.</p>
                                        </div>
                                    </div>

                                    <div class="form-row">
                                        <div class="form-group">
                                            <label for="registerName" class="form-label">Full Legal Name *</label>
                                            <input
                                                type="text"
                                                id="registerName"
                                                class="form-input"
                                                placeholder="e.g. Jackson Langi Owiti"
                                                required
                                                autocomplete="name">
                                        </div>
                                        <div class="form-group">
                                            <label for="registerEmail" class="form-label">Personal Email Address *</label>
                                            <input
                                                type="email"
                                                id="registerEmail"
                                                class="form-input"
                                                placeholder="e.g. jackson@gmail.com"
                                                required
                                                autocomplete="email">
                                            <small class="form-hint">Admission updates will be sent to this email address.</small>
                                        </div>
                                    </div>

                                    <div class="form-row">
                                        <div class="form-group">
                                            <label for="registerPhone" class="form-label">Phone Number *</label>
                                            <input
                                                type="tel"
                                                id="registerPhone"
                                                class="form-input"
                                                required
                                                placeholder="+254 7XX XXX XXX">
                                        </div>
                                        <div class="form-group">
                                            <label for="registerNationalId" class="form-label">National ID / Passport No. *</label>
                                            <input
                                                type="text"
                                                id="registerNationalId"
                                                class="form-input"
                                                required
                                                placeholder="e.g. 34567890">
                                        </div>
                                    </div>

                                    <div class="form-row">
                                        <div class="form-group">
                                            <label for="registerGender" class="form-label">Gender</label>
                                            <select id="registerGender" class="form-input">
                                                <option value="">Prefer not to say</option>
                                                <option value="Male">Male</option>
                                                <option value="Female">Female</option>
                                                <option value="Other">Other</option>
                                            </select>
                                        </div>
                                        <div class="form-group">
                                            <label for="registerDob" class="form-label">Date of Birth</label>
                                            <input
                                                type="date"
                                                id="registerDob"
                                                class="form-input">
                                        </div>
                                    </div>
                                </section>

                                <!-- Section 02: Applicant Category & Programme -->
                                <section class="apply-section-card">
                                    <div class="apply-section-head">
                                        <span class="apply-step-badge">02</span>
                                        <div>
                                            <h2>Applicant Category, Programme &amp; Intake</h2>
                                            <p>Select your role and desired school programme, department, or administrative unit.</p>
                                        </div>
                                    </div>

                                    <div class="form-row">
                                        <div class="form-group">
                                            <label for="registerRole" class="form-label">Applying As *</label>
                                            <select id="registerRole" class="form-input">
                                                <option value="student" selected>Student</option>
                                                <option value="faculty">Faculty</option>
                                                <option value="staff">Staff</option>
                                            </select>
                                        </div>
                                        <div class="form-group">
                                            <label for="registerDepartment" class="form-label" id="registerDeptLabel">Academic Program</label>
                                            <select id="registerDepartment" class="form-input" required></select>
                                            <input
                                                type="text"
                                                id="registerDepartmentOther"
                                                class="form-input hidden"
                                                placeholder="Please specify..."
                                                style="margin-top:0.5rem;">
                                        </div>
                                    </div>

                                    <small class="form-hint" id="browseProgramsHint" style="display:block;margin:-0.25rem 0 0.5rem;">
                                        <a href="#programs" style="color:var(--color-primary);font-weight:700;text-decoration:none;">Browse all 5 Schools, 50-Course Curricula &amp; Fee Structures &rarr;</a>
                                    </small>
                                    <div id="applyFeePreview" class="hidden" style="margin-top:0.65rem;padding:0.85rem 1rem;border-radius:10px;background:rgba(15,27,61,0.05);border:1px solid rgba(30,58,138,0.2);font-size:0.83rem;line-height:1.45;"></div>
                                </section>

                                <!-- Student-only Sections 03 & 04 -->
                                <div id="studentAdmissionsFields">
                                    <!-- Section 03: Academic Background & Guardian -->
                                    <section class="apply-section-card">
                                        <div class="apply-section-head">
                                            <span class="apply-step-badge">03</span>
                                            <div>
                                                <h2>Academic Background &amp; Emergency Contact</h2>
                                                <p>Share your preferred trimester intake, prior academic qualification, and guardian details.</p>
                                            </div>
                                        </div>

                                        <div class="form-row">
                                            <div class="form-group">
                                                <label for="registerIntake" class="form-label">Preferred Intake</label>
                                                <select id="registerIntake" class="form-input">
                                                    ${upcomingSemesters.map((s, idx) => `
                                                        <option value="${escapeHtml(s.value)}" ${idx === 0 ? 'selected' : ''}>${escapeHtml(s.intakeLabel)}</option>
                                                    `).join('')}
                                                </select>
                                            </div>
                                            <div class="form-group">
                                                <label for="registerStudyMode" class="form-label">Study Mode</label>
                                                <select id="registerStudyMode" class="form-input">
                                                    <option value="Full-Time (On-Campus)" selected>Full-Time (On-Campus)</option>
                                                    <option value="Evening / Part-Time">Evening / Part-Time</option>
                                                    <option value="Distance / Online">Distance / Online</option>
                                                </select>
                                            </div>
                                        </div>

                                        <div class="form-row-3">
                                            <div class="form-group">
                                                <label for="registerPrevSchool" class="form-label">Previous School / Institution</label>
                                                <input
                                                    type="text"
                                                    id="registerPrevSchool"
                                                    class="form-input"
                                                    placeholder="e.g. Alliance High School">
                                            </div>
                                            <div class="form-group">
                                                <label for="registerQualification" class="form-label">Entry Qualification</label>
                                                <select id="registerQualification" class="form-input">
                                                    <option value="KCSE" selected>KCSE</option>
                                                    <option value="A-Level / IB">A-Level / IB</option>
                                                    <option value="Diploma">Diploma</option>
                                                    <option value="Bachelor's Degree">Bachelor's Degree</option>
                                                </select>
                                            </div>
                                            <div class="form-group">
                                                <label for="registerEntryGrade" class="form-label">Mean Grade / Classification</label>
                                                <select id="registerEntryGrade" class="form-input"></select>
                                            </div>
                                        </div>

                                        <div class="form-row">
                                            <div class="form-group">
                                                <label for="registerKinName" class="form-label">Next of Kin / Guardian</label>
                                                <input
                                                    type="text"
                                                    id="registerKinName"
                                                    class="form-input"
                                                    placeholder="Full name">
                                            </div>
                                            <div class="form-group">
                                                <label for="registerKinPhone" class="form-label">Guardian Phone</label>
                                                <input
                                                    type="tel"
                                                    id="registerKinPhone"
                                                    class="form-input"
                                                    placeholder="+254 7XX XXX XXX">
                                            </div>
                                        </div>
                                    </section>

                                    <!-- Section 04: Official Passport Photograph -->
                                    <section class="apply-section-card">
                                        <div class="apply-section-head">
                                            <span class="apply-step-badge">04</span>
                                            <div>
                                                <h2>Official Passport Photograph (35mm &times; 45mm) *</h2>
                                                <p>Used on your Admission Letter, Student ID, and academic records.</p>
                                            </div>
                                        </div>
                                        <div id="passportPhotoEditorMount"></div>
                                    </section>
                                </div>

                                <label class="apply-declaration">
                                    <input type="checkbox" id="registerDeclaration" required>
                                    <span>I certify that all information and the uploaded passport photograph provided in this application are accurate and belong to me, and I agree to abide by the academic and conduct regulations of Savannah Valley University.</span>
                                </label>

                                <button type="submit" class="btn btn-primary btn-block" id="registerBtn" style="padding:0.9rem 1.25rem;font-size:0.96rem;">
                                    <span class="btn-text">Submit Official Application</span>
                                    <span class="btn-loader hidden"></span>
                                </button>

                                <p class="form-hint" style="margin:0.85rem 0 0;text-align:center;">
                                    All admission updates will be sent to your personal email address.
                                </p>
                                <div class="auth-message hidden" id="registerMessage"></div>
                            </form>

                            <div class="auth-form hidden" id="registrationSuccessBox"></div>

                            <div class="auth-powered-by" style="margin-top:1.25rem;">
                                Powered by <strong>EduSphere</strong>
                            </div>
                        </main>

                        <aside class="apply-sidebar" id="applySidebar" aria-label="Prospectus downloads and admissions contacts">
                            <section class="apply-side-card">
                                <h3>${icon('fileText', 17)} Prospectus &amp; Calendar</h3>
                                <div class="apply-download-list">
                                    <button type="button" class="btn btn-secondary btn-sm apply-download-btn" id="applySideAllFeesBtn">
                                        ${icon('download', 15)} All Schools Fee Structure (PDF)
                                    </button>
                                    <button type="button" class="btn btn-secondary btn-sm apply-download-btn" id="applySideCalBtn">
                                        ${icon('calendar', 15)} 2026/2027 Trimester Calendar (PDF)
                                    </button>
                                </div>
                            </section>

                            <section class="apply-side-card">
                                <h3>${icon('shield', 17)} Admissions Contacts</h3>
                                <div class="apply-contact-item">
                                    <strong>Office of the Registrar</strong>
                                    registrar@${STAFF_EMAIL_DOMAIN} &middot; +254 700 100 300
                                </div>
                                <div class="apply-contact-item">
                                    <strong>Office of the Finance Director</strong>
                                    finance@${STAFF_EMAIL_DOMAIN} &middot; +254 700 100 320
                                </div>
                                <div style="margin-top:0.9rem;padding-top:0.75rem;border-top:1px solid var(--color-border-light);font-size:0.83rem;">
                                    <a href="#portal" style="color:var(--color-primary);font-weight:700;text-decoration:none;">Already admitted? Sign in to Student Portal &rarr;</a>
                                </div>
                            </section>
                        </aside>
                    </div>
                </div>
            </div>
        `;
    }

    attachEventListeners() {
        // Password show / hide eye toggle
        document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const input = document.getElementById(btn.dataset.togglePassword);
                if (!input) return;
                const willShow = input.type === 'password';
                input.type = willShow ? 'text' : 'password';
                btn.innerHTML = willShow ? icon('eyeOff', 18) : icon('eye', 18);
                btn.setAttribute('aria-label', willShow ? 'Hide password' : 'Show password');
                btn.setAttribute('aria-pressed', String(willShow));
                input.focus();
            });
        });

        // Populate dynamic category dropdown for Student / Faculty / Staff
        this.liveStudentGroups = null;
        this.liveCatalogSchools = [];
        this.liveCatalogMajors = [];
        this.liveCatalogFees = [];
        this.passportPhotoDataUrl = '';
        this.passportEditor = createPassportPhotoEditor(
            document.getElementById('passportPhotoEditorMount'),
            {
                required: true,
                onChange: (dataUrl) => {
                    this.passportPhotoDataUrl = dataUrl || '';
                }
            }
        );
        const roleSelect = document.getElementById('registerRole');
        this.populateCategoryDropdown(roleSelect?.value || 'student');
        this.toggleStudentAdmissionsFields(roleSelect?.value || 'student');
        this.loadLiveProgramsForDropdown();
        roleSelect?.addEventListener('change', (e) => {
            this.populateCategoryDropdown(e.target.value);
            this.toggleStudentAdmissionsFields(e.target.value);
        });

        // Populate qualification -> grade dropdown
        const qualSelect = document.getElementById('registerQualification');
        this.populateGradeDropdown(qualSelect?.value || 'KCSE');
        qualSelect?.addEventListener('change', (e) => {
            this.populateGradeDropdown(e.target.value);
        });

        // Show/hide "Other (Specify)" field when selected & update live fee preview
        document.getElementById('registerDepartment')?.addEventListener('change', (e) => {
            const otherInput = document.getElementById('registerDepartmentOther');
            if (otherInput) {
                const isOther = e.target.value === '__other__';
                otherInput.classList.toggle('hidden', !isOther);
                otherInput.required = isOther;
                if (isOther) {
                    otherInput.focus();
                } else {
                    otherInput.value = '';
                }
            }
            this.updateApplyFeePreview(e.target.value);
        });

        document.getElementById('loginToggle')?.addEventListener('click', () => {
            this.switchMode('login');
        });

        document.getElementById('registerToggle')?.addEventListener('click', () => {
            this.switchMode('register');
        });

        document.getElementById('loginForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        document.getElementById('registerForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });

        document.getElementById('forgotPasswordLink')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.openForgotPasswordModal();
        });

        document.getElementById('forgotPasswordForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handlePasswordReset();
        });

        document.getElementById('forgotPasswordClose')?.addEventListener('click', () => {
            this.closeForgotPasswordModal();
        });

        document.getElementById('forgotPasswordOverlay')?.addEventListener('click', () => {
            this.closeForgotPasswordModal();
        });

        document.getElementById('resetCancelBtn')?.addEventListener('click', () => {
            this.closeForgotPasswordModal();
        });

        this.escHandler = (e) => {
            if (e.key === 'Escape') {
                this.closeForgotPasswordModal();
            }
        };
        document.addEventListener('keydown', this.escHandler);

        // Sidebar prospectus PDF downloads on #apply
        document.getElementById('applySideAllFeesBtn')?.addEventListener('click', async () => {
            try {
                if (!this.liveCatalogSchools?.length && !this.liveCatalogFees?.length) {
                    const res = await catalogService.getPublicCatalog();
                    this.liveCatalogSchools = res.schools || [];
                    this.liveCatalogMajors = res.majors || [];
                    this.liveCatalogFees = res.feeStructures || [];
                }
                printAllSchoolsFeeStructure({
                    feeStructures: this.liveCatalogFees,
                    schools: this.liveCatalogSchools
                });
            } catch (err) {
                console.warn('Could not load fee structure PDF:', err);
            }
        });

        document.getElementById('applySideCalBtn')?.addEventListener('click', async () => {
            try {
                const res = await catalogService.getCalendarAndOrientation();
                if (res?.calendar) printAcademicCalendar(res.calendar);
            } catch (err) {
                console.warn('Could not load academic calendar PDF:', err);
            }
        });
    }

    async loadLiveProgramsForDropdown() {
        try {
            const res = await catalogService.getPublicCatalog();
            const schools = res.schools || [];
            this.liveCatalogSchools = schools;
            this.liveCatalogMajors = res.majors || [];
            this.liveCatalogFees = res.feeStructures || [];
            const groups = schools
                .map((s) => ({
                    group: s.name,
                    items: (s.majors || []).map((m) => m.name)
                }))
                .filter((g) => g.items.length > 0);
            if (groups.length > 0) {
                this.liveStudentGroups = groups;
                const role = document.getElementById('registerRole')?.value || 'student';
                if (role === 'student') {
                    this.populateCategoryDropdown('student');
                }
            }
        } catch {
            // Keep static CATEGORY_OPTIONS fallback when offline
        }
    }

    updateApplyFeePreview(selectedProgram = '') {
        const box = document.getElementById('applyFeePreview');
        if (!box) return;
        const role = document.getElementById('registerRole')?.value || 'student';
        if (role !== 'student' || !selectedProgram || selectedProgram === '__other__') {
            box.classList.add('hidden');
            return;
        }
        const cleanProg = String(selectedProgram).trim().toLowerCase();
        const major = (this.liveCatalogMajors || []).find((m) => String(m.name || '').trim().toLowerCase() === cleanProg);
        const fee = major?.feeStructure
            || (this.liveCatalogFees || []).find((f) => f.scope === 'school' && major && String(f.schoolId || '').toLowerCase() === String(major.schoolId || '').toLowerCase())
            || null;

        if (!fee) {
            box.classList.add('hidden');
            return;
        }

        const fmt = (n) => `KES ${Math.round(Number(n) || 0).toLocaleString('en-KE')}`;
        const units = Number(fee.unitsPerSemester) || 15;
        const rateText = Number(fee.ratePerUnit) > 0
            ? `1 Unit @ <strong>${escapeHtml(fmt(fee.ratePerUnit))}</strong> &times; ${units} units = <strong>${escapeHtml(fmt(fee.tuitionPerSemester))}</strong> tuition`
            : `Semester Tuition: <strong>${escapeHtml(fmt(fee.tuitionPerSemester))}</strong>`;

        box.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.5rem;flex-wrap:wrap;">
                <div>
                    <div style="font-size:0.7rem;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--color-secondary-dark);">Estimated Semester Fee (${escapeHtml(fee.school || major?.schoolName || '')})</div>
                    <div style="font-size:1.02rem;font-weight:800;color:var(--color-text);margin:0.15rem 0;">${escapeHtml(fmt(fee.totalPerSemester))} <span style="font-size:0.76rem;font-weight:600;color:var(--color-text-secondary);">/ semester</span></div>
                    <div style="font-size:0.76rem;color:var(--color-text-secondary);">${rateText} + ${escapeHtml(fmt(fee.statutoryTotal || 0))} statutory fees</div>
                    <div style="font-size:0.72rem;color:var(--color-text-tertiary);margin-top:0.2rem;">Included in your Admission Letter alongside the full fee structure for all 5 schools.</div>
                </div>
                <button type="button" id="applyPreviewAllFeesBtn" style="background:#0f1b3d;color:#fde68a;border:none;border-radius:8px;padding:0.42rem 0.7rem;font-size:0.73rem;font-weight:700;cursor:pointer;white-space:nowrap;">View All-Schools PDF</button>
            </div>
        `;
        box.classList.remove('hidden');
        document.getElementById('applyPreviewAllFeesBtn')?.addEventListener('click', () => {
            printAllSchoolsFeeStructure({
                feeStructures: this.liveCatalogFees,
                schools: this.liveCatalogSchools
            });
        });
    }

    toggleStudentAdmissionsFields(role) {
        const block = document.getElementById('studentAdmissionsFields');
        if (!block) return;
        block.classList.toggle('hidden', role !== 'student');
        const hint = document.getElementById('browseProgramsHint');
        if (hint) hint.classList.toggle('hidden', role !== 'student');
        if (role !== 'student') document.getElementById('applyFeePreview')?.classList.add('hidden');
    }

    populateGradeDropdown(qualification) {
        const select = document.getElementById('registerEntryGrade');
        if (!select) return;
        const grades = QUALIFICATION_GRADES[qualification] || QUALIFICATION_GRADES.KCSE;
        select.innerHTML = grades
            .map((g, i) => `<option value="${escapeHtml(g)}" ${i === 0 ? 'selected' : ''}>${escapeHtml(g)}</option>`)
            .join('');
    }

    populateCategoryDropdown(role) {
        const cfg = CATEGORY_OPTIONS[role] || CATEGORY_OPTIONS.student;
        const label = document.getElementById('registerDeptLabel');
        const select = document.getElementById('registerDepartment');
        const otherInput = document.getElementById('registerDepartmentOther');

        if (label) label.textContent = cfg.label;
        if (otherInput) {
            otherInput.classList.add('hidden');
            otherInput.required = false;
            otherInput.value = '';
            otherInput.placeholder = `Specify your ${cfg.label.toLowerCase()}...`;
        }
        if (!select) return;

        const groups = role === 'student' && this.liveStudentGroups?.length
            ? this.liveStudentGroups
            : cfg.groups;

        const groupsHtml = groups.map((g) => `
            <optgroup label="${escapeHtml(g.group)}">
                ${g.items.map((item) => `<option value="${escapeHtml(item)}">${escapeHtml(item)}</option>`).join('')}
            </optgroup>
        `).join('');

        select.innerHTML = `
            <option value="" disabled selected>${escapeHtml(cfg.placeholder)}</option>
            ${groupsHtml}
            <option value="__other__">Other (Specify below)</option>
        `;
    }

    switchMode(mode) {
        this.isLoginMode = mode === 'login';

        const loginToggle = document.getElementById('loginToggle');
        const registerToggle = document.getElementById('registerToggle');
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');
        const successBox = document.getElementById('registrationSuccessBox');

        successBox?.classList.add('hidden');

        if (this.isLoginMode) {
            loginToggle?.classList.add('active');
            registerToggle?.classList.remove('active');
            loginForm?.classList.remove('hidden');
            registerForm?.classList.add('hidden');
        } else {
            loginToggle?.classList.remove('active');
            registerToggle?.classList.add('active');
            loginForm?.classList.add('hidden');
            registerForm?.classList.remove('hidden');
        }

        this.clearMessages();
    }

    async handleLogin() {
        const email = document.getElementById('loginEmail').value.trim().toLowerCase();
        const password = document.getElementById('loginPassword').value;
        const rememberMe = document.getElementById('rememberMe').checked;
        const btn = document.getElementById('loginBtn');
        const messageEl = document.getElementById('loginMessage');

        if (!validateEmail(email)) {
            this.showMessage(messageEl, 'Please enter a valid email address.', 'error');
            return;
        }

        if (!isSchoolEmail(email)) {
            this.showMessage(
                messageEl,
                `Please sign in with your issued Savannah Valley University email (@${STAFF_EMAIL_DOMAIN}), not your personal email.`,
                'error'
            );
            return;
        }

        if (password.length < 6) {
            this.showMessage(messageEl, 'Password must be at least 6 characters.', 'error');
            return;
        }

        this.setLoadingState(btn, true);
        this.clearMessages();

        try {
            const result = await authService.login(email, password, rememberMe);

            if (result.success) {
                const dest = getDefaultRouteForRole(authService.getRole());
                this.showMessage(messageEl, 'Login successful! Redirecting...', 'success');
                setTimeout(() => {
                    const target = `#${dest}`;
                    if (window.location.hash === target) {
                        // Already on #portal (sign-in card): hash won't change, so force the router to re-render
                        window.dispatchEvent(new HashChangeEvent('hashchange'));
                    } else {
                        window.location.hash = target;
                    }
                }, 400);
            } else {
                this.showMessage(messageEl, result.error, 'error');
            }
        } catch (error) {
            this.showMessage(messageEl, 'An unexpected error occurred.', 'error');
            console.error('Login error:', error);
        } finally {
            this.setLoadingState(btn, false);
        }
    }

    async handleRegister() {
        const fullName = document.getElementById('registerName').value.trim().replace(/\s+/g, ' ');
        const personalEmail = document.getElementById('registerEmail').value.trim().toLowerCase();
        const role = document.getElementById('registerRole')?.value || 'student';
        const phone = document.getElementById('registerPhone')?.value.trim() || '';
        const nationalId = document.getElementById('registerNationalId')?.value.trim() || '';
        const gender = document.getElementById('registerGender')?.value || '';
        const dateOfBirth = document.getElementById('registerDob')?.value || '';
        const defaultIntake = getUpcomingSemesters(new Date(), 1)[0]?.value || 'Spring 2027';
        const intake = document.getElementById('registerIntake')?.value || defaultIntake;
        const studyMode = document.getElementById('registerStudyMode')?.value || 'Full-Time (On-Campus)';
        const previousSchool = document.getElementById('registerPrevSchool')?.value.trim() || '';
        const qualification = document.getElementById('registerQualification')?.value || '';
        const entryGrade = document.getElementById('registerEntryGrade')?.value || '';
        const nextOfKinName = document.getElementById('registerKinName')?.value.trim() || '';
        const nextOfKinPhone = document.getElementById('registerKinPhone')?.value.trim() || '';
        const deptSelect = document.getElementById('registerDepartment');
        const deptOther = document.getElementById('registerDepartmentOther');
        const selectedRaw = deptSelect?.value || '';
        const deptOrProgram = selectedRaw === '__other__'
            ? (deptOther?.value.trim() || '')
            : selectedRaw.trim();
        const selectedOption = deptSelect?.selectedOptions?.[0];
        const optgroupLabel = selectedOption?.parentElement?.tagName === 'OPTGROUP'
            ? selectedOption.parentElement.getAttribute('label') || ''
            : '';
        const btn = document.getElementById('registerBtn');
        const messageEl = document.getElementById('registerMessage');

        if (fullName.split(' ').filter(Boolean).length < 2) {
            this.showMessage(
                messageEl,
                'Please enter your full name (at least first name and surname) so we can generate your school email.',
                'error'
            );
            return;
        }

        if (!validateEmail(personalEmail)) {
            this.showMessage(messageEl, 'Please enter a valid personal email address.', 'error');
            return;
        }

        if (isSchoolEmail(personalEmail)) {
            this.showMessage(
                messageEl,
                `Enter your personal email (e.g. Gmail or Outlook) — the university will issue your @${STAFF_EMAIL_DOMAIN} login.`,
                'error'
            );
            return;
        }

        if (!phone) {
            this.showMessage(messageEl, 'Please enter your phone number.', 'error');
            return;
        }

        if (!nationalId) {
            this.showMessage(messageEl, 'Please enter your National ID or Passport number.', 'error');
            return;
        }

        if (!deptOrProgram) {
            const labelText = (CATEGORY_OPTIONS[role]?.label || 'Program / Department').toLowerCase();
            this.showMessage(messageEl, `Please select your ${labelText}.`, 'error');
            return;
        }

        const passportPhoto = role === 'student' ? (this.passportEditor?.getDataUrl() || this.passportPhotoDataUrl || '') : '';
        if (role === 'student' && !passportPhoto) {
            this.showMessage(
                messageEl,
                'Please upload and frame your passport-size photograph (35mm × 45mm) before submitting your application.',
                'error'
            );
            document.getElementById('passportPhotoEditorMount')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            return;
        }

        const declarationEl = document.getElementById('registerDeclaration');
        if (declarationEl && !declarationEl.checked) {
            this.showMessage(
                messageEl,
                'Please confirm the applicant declaration checkbox before submitting your application.',
                'error'
            );
            declarationEl.focus();
            return;
        }

        this.setLoadingState(btn, true);
        this.clearMessages();

        try {
            const payload = {
                fullName,
                personalEmail,
                role,
                phone,
                nationalId,
                gender,
                dateOfBirth,
                department: role === 'student' ? optgroupLabel : deptOrProgram,
                program: role === 'student' ? deptOrProgram : '',
                ...(role === 'student' ? {
                    intake,
                    studyMode,
                    previousSchool,
                    qualification,
                    entryGrade,
                    nextOfKinName,
                    nextOfKinPhone,
                    passportPhoto
                } : {})
            };

            const res = await adminService.submitRegistration(payload);
            const reg = res.registration || {};
            const registerForm = document.getElementById('registerForm');
            const successBox = document.getElementById('registrationSuccessBox');

            if (registerForm && successBox) {
                registerForm.classList.add('hidden');
                document.getElementById('applySidebar')?.classList.add('hidden');
                document.getElementById('applyLayoutGrid')?.classList.add('is-submitted');
                successBox.classList.remove('hidden');
                successBox.innerHTML = `
                    <div class="reg-success-box">
                        <div class="reg-success-icon">${icon('check', 26)}</div>
                        <h2>Application Submitted</h2>
                        <p>Your <strong>${escapeHtml(ROLE_NAMES[role] || 'Student')}</strong> application has been received by the Office of the Registrar.</p>
                        <div class="reg-receipt">
                            <div><span>Reference No.</span><strong>${escapeHtml(reg.referenceNo || 'SVU-REG-2026')}</strong></div>
                            <div><span>${escapeHtml(CATEGORY_OPTIONS[role]?.label || 'Program / Department')}</span><strong>${escapeHtml(deptOrProgram)}</strong></div>
                            <div><span>Notification Email</span><strong>${escapeHtml(personalEmail)}</strong></div>
                        </div>
                        <p class="form-hint" style="margin:0.85rem 0 1.15rem;">
                            We will notify you by email once your application has been reviewed.
                        </p>
                        <div style="display:flex;flex-direction:column;gap:0.55rem;">
                            <a href="#programs" class="btn btn-primary btn-block" style="text-align:center;text-decoration:none;">Explore Schools, Majors &amp; Fees</a>
                            <a href="#home" class="btn btn-secondary btn-block" style="text-align:center;text-decoration:none;">Back to SVU Website</a>
                        </div>
                    </div>
                `;
            }
        } catch (error) {
            this.showMessage(messageEl, error.message || 'Could not submit registration.', 'error');
        } finally {
            this.setLoadingState(btn, false);
        }
    }

    openForgotPasswordModal() {
        const modal = document.getElementById('forgotPasswordModal');
        const resetEmail = document.getElementById('resetEmail');
        const loginEmail = document.getElementById('loginEmail').value.trim();

        if (loginEmail && validateEmail(loginEmail)) {
            resetEmail.value = loginEmail;
        }

        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        setTimeout(() => resetEmail.focus(), 100);
    }

    closeForgotPasswordModal() {
        const modal = document.getElementById('forgotPasswordModal');
        const form = document.getElementById('forgotPasswordForm');
        const messageEl = document.getElementById('resetMessage');

        if (!modal) return;
        modal.classList.add('hidden');
        document.body.style.overflow = '';
        form?.reset();
        messageEl?.classList.add('hidden');
    }

    async handlePasswordReset() {
        const identifier = document.getElementById('resetEmail').value.trim();
        const personalEmail = document.getElementById('resetPersonalEmail')?.value.trim() || '';
        const note = document.getElementById('resetNote')?.value.trim() || '';
        const btn = document.getElementById('resetSubmitBtn');
        const messageEl = document.getElementById('resetMessage');

        if (!identifier) {
            this.showMessage(messageEl, 'Please enter your university email or registration number.', 'error');
            return;
        }
        if (personalEmail && !validateEmail(personalEmail)) {
            this.showMessage(messageEl, 'Please enter a valid personal email address.', 'error');
            return;
        }

        this.setLoadingState(btn, true);
        messageEl.classList.add('hidden');

        try {
            const result = await requestsService.requestPasswordReset({ identifier, personalEmail, note });
            this.showMessage(messageEl, result.message || 'Password reset request sent to ICT & Digital Services.', 'success');
            setTimeout(() => {
                this.closeForgotPasswordModal();
            }, 3200);
        } catch (error) {
            this.showMessage(messageEl, error.message || 'Failed to submit reset request. Please try again.', 'error');
        } finally {
            this.setLoadingState(btn, false);
        }
    }

    showMessage(element, message, type) {
        if (!element) return;
        element.textContent = message;
        element.className = `auth-message auth-message-${type}`;
        element.classList.remove('hidden');
    }

    clearMessages() {
        document.getElementById('loginMessage')?.classList.add('hidden');
        document.getElementById('registerMessage')?.classList.add('hidden');
    }

    setLoadingState(button, isLoading) {
        if (!button) return;
        const text = button.querySelector('.btn-text');
        const loader = button.querySelector('.btn-loader');

        if (isLoading) {
            button.disabled = true;
            text?.classList.add('hidden');
            loader?.classList.remove('hidden');
        } else {
            button.disabled = false;
            text?.classList.remove('hidden');
            loader?.classList.add('hidden');
        }
    }

    destroy() {
        if (this.escHandler) {
            document.removeEventListener('keydown', this.escHandler);
        }
        this.passportEditor?.destroy?.();
    }
}

export class ApplyView extends LoginView {
    constructor() {
        super('apply');
    }
}

export default LoginView;
