/* ===========================
   PROFILE & DIGITAL STUDENT ID CARD VIEW
   Savannah Valley University — Powered by EduSphere
   =========================== */

import profileService from '../services/profile-service.js';
import authService from '../services/auth-service.js';
import { generateQrSvg, printStudentIdCard, printAdmissionLetter, printFeeStructure } from '../utils/document-printer.js';
import { escapeHtml, showToast } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';

function formatKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

class ProfileView {
    constructor() {
        this.profile = null;
        this.admission = null;
        this.feeStructure = null;
        this.clearance = null;
        this.summary = null;
        this.isDestroyed = false;
    }

    render() {
        return `
            <div class="portal-page">
                <div class="portal-hero">
                    <div>
                        <span class="portal-kicker">Savannah Valley University &middot; Student Identity</span>
                        <h1 class="portal-title">Profile &amp; Digital Student ID</h1>
                        <p class="portal-subtitle">Your official campus identity card, QR verification pass, and academic snapshot.</p>
                    </div>
                    <div class="portal-actions">
                        <button type="button" class="btn btn-secondary" id="printAdmissionBtn" disabled>
                            ${icon('bookOpen', 16)} Admission Letter (A4)
                        </button>
                        <button type="button" class="btn btn-secondary hidden" id="printFeeStructBtn">
                            ${icon('wallet', 16)} Fee Structure (A4)
                        </button>
                        <button type="button" class="btn btn-primary" id="printIdBtn" disabled>
                            ${icon('printer', 16)} Print / Save ID Card (PDF)
                        </button>
                        <button type="button" class="btn btn-secondary" id="copyIdBtn" disabled>
                            ${icon('idCard', 16)} Copy Student ID
                        </button>
                    </div>
                </div>

                <div id="profileContent">
                    <div class="portal-card">
                        <p class="portal-subtitle">Loading your Digital Student ID and academic profile...</p>
                    </div>
                </div>
            </div>
        `;
    }

    async init() {
        this.isDestroyed = false;
        await this.loadProfile();
    }

    async loadProfile() {
        const container = document.getElementById('profileContent');
        if (!container) return;

        try {
            const res = await profileService.getProfile();
            if (this.isDestroyed) return;

            this.profile = res.profile || {};
            this.admission = res.admission || null;
            this.feeStructure = res.feeStructure || null;
            if (this.admission && this.feeStructure) {
                this.admission.feeStructure = this.feeStructure;
            }
            this.clearance = res.clearance || null;
            this.summary = res.summary || {};

            const printBtn = document.getElementById('printIdBtn');
            const copyBtn = document.getElementById('copyIdBtn');
            const admBtn = document.getElementById('printAdmissionBtn');
            const feeBtn = document.getElementById('printFeeStructBtn');
            if (printBtn) printBtn.disabled = false;
            if (copyBtn) copyBtn.disabled = false;
            if (admBtn) admBtn.disabled = false;
            if (feeBtn) feeBtn.classList.toggle('hidden', !this.feeStructure);

            this.renderContent();
        } catch (error) {
            if (this.isDestroyed) return;
            container.innerHTML = `
                <div class="portal-card">
                    <h3>Could not load profile</h3>
                    <p class="portal-subtitle">${escapeHtml(error.message || 'Please make sure the backend server is running and try again.')}</p>
                </div>
            `;
        }
    }

    renderContent() {
        const container = document.getElementById('profileContent');
        if (!container || !this.profile) return;

        const p = this.profile;
        const s = this.summary || {};
        const initials = String(p.name || 'SV')
            .split(/\s+/)
            .map((part) => part[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();
        const qrSvg = generateQrSvg(p.qrPayload || p.studentId, 96);
        const role = authService.getRole();

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card kpi-card-highlight">
                    <span class="kpi-label">Cumulative GPA</span>
                    <strong class="kpi-value">${escapeHtml(Number(s.cgpa || 0).toFixed(2))} / 4.00</strong>
                    <span class="kpi-meta">${escapeHtml(s.standing || 'Good Standing')}</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Registered Courses</span>
                    <strong class="kpi-value">${escapeHtml(String(s.registeredCount ?? 0))}</strong>
                    <span class="kpi-meta">${escapeHtml(String(s.totalCredits ?? 0))} credits &middot; ${escapeHtml(s.semester || 'Fall 2026')}</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Fee Balance (KES)</span>
                    <strong class="kpi-value">${escapeHtml(Number(s.feeBalance || 0) === 0 ? 'Cleared' : formatKES(s.feeBalance))}</strong>
                    <span class="kpi-meta">Paid ${escapeHtml(formatKES(s.totalPaid || 0))} &middot; Clearance: <strong>${escapeHtml(String(this.clearance?.status || 'pending').toUpperCase())}</strong></span>
                </div>
            </div>

            <div class="id-layout-grid">
                <!-- DIGITAL STUDENT ID CARD -->
                <div class="id-card-shell">
                    <article class="svu-id-card" aria-label="Digital Student ID Card">
                        <div class="svu-id-card-top">
                            <div class="svu-id-brand">
                                <img src="assets/images/svu-seal.svg" alt="Savannah Valley University Seal" class="svu-id-seal">
                                <div>
                                    <div class="svu-id-uni">Savannah Valley University</div>
                                    <div class="svu-id-card-label">Official Digital ID &middot; ${escapeHtml(String(role).toUpperCase())}</div>
                                </div>
                            </div>
                            <span class="svu-id-active-pill">${escapeHtml(p.cardStatus || 'Active')}</span>
                        </div>

                        <div class="svu-id-card-body">
                            <div class="svu-id-avatar" aria-hidden="true" style="${p.passportPhoto ? 'padding:0;overflow:hidden;background:#fff;' : ''}">
                                ${p.passportPhoto
                                    ? `<img src="${escapeHtml(p.passportPhoto)}" alt="Student Passport Photograph" style="width:100%;height:100%;object-fit:cover;display:block;">`
                                    : escapeHtml(initials)}
                            </div>
                            <div class="svu-id-identity">
                                <h2 class="svu-id-name">${escapeHtml(p.name || 'Student')}</h2>
                                <div class="svu-id-number">${escapeHtml(p.studentId || 'SVU-2026-0000')}</div>
                                <div class="svu-id-program">${escapeHtml(p.program || 'BSc. Software Engineering')}</div>
                                <div class="svu-id-dept">${escapeHtml(p.department || 'School of Computing & Engineering')}</div>
                            </div>
                        </div>

                        <div class="svu-id-card-bottom">
                            <div class="svu-id-meta-grid">
                                <div>
                                    <span>Level</span>
                                    <strong>${escapeHtml(p.yearOfStudy || 'Year 3')}</strong>
                                </div>
                                <div>
                                    <span>Semester</span>
                                    <strong>${escapeHtml(s.semester || 'Fall 2026')}</strong>
                                </div>
                                <div>
                                    <span>Valid Through</span>
                                    <strong>${escapeHtml(p.validThrough || '2026-12-31')}</strong>
                                </div>
                                <div>
                                    <span>Library Code</span>
                                    <strong>${escapeHtml(p.libraryBarcode || '—')}</strong>
                                </div>
                            </div>
                            <div class="svu-id-qr">${qrSvg}</div>
                        </div>
                    </article>

                    <div class="id-quick-links">
                        <a href="#academics" class="btn btn-secondary">${icon('bookOpen', 16)} Academics Hub</a>
                        <a href="#finance" class="btn btn-secondary">${icon('wallet', 16)} Student Finance</a>
                        <a href="#helpdesk" class="btn btn-secondary">${icon('messageCircle', 16)} Helpdesk</a>
                    </div>
                </div>

                <!-- EDITABLE PROFILE DETAILS FORM -->
                <div class="portal-card id-profile-form-card">
                    <div class="card-head">
                        <div>
                            <h3 class="card-title">Personal &amp; Academic Details</h3>
                            <p class="card-subtitle">Updates reflect on your Digital Student ID, course datasheets, and transcripts.</p>
                        </div>
                    </div>

                    <form id="profileUpdateForm" class="admin-form-grid">
                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="profName">Full Name</label>
                            <input id="profName" class="form-input" type="text" required value="${escapeHtml(p.name || '')}">
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="profEmail">University Email</label>
                            <input id="profEmail" class="form-input" type="email" value="${escapeHtml(p.email || '')}" disabled>
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="profStudentId">Student ID Number</label>
                            <input id="profStudentId" class="form-input" type="text" value="${escapeHtml(p.studentId || '')}" disabled>
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="profProgram">Academic Program</label>
                            <input id="profProgram" class="form-input" type="text" value="${escapeHtml(p.program || '')}" placeholder="e.g. BSc. Software Engineering">
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="profDepartment">School / Department</label>
                            <input id="profDepartment" class="form-input" type="text" value="${escapeHtml(p.department || '')}" placeholder="e.g. School of Computing & Engineering">
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="profYear">Year of Study</label>
                            <select id="profYear" class="form-input">
                                ${['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Postgraduate'].map((yr) => `
                                    <option value="${yr}" ${p.yearOfStudy === yr ? 'selected' : ''}>${yr}</option>
                                `).join('')}
                            </select>
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="profPhone">Phone Number</label>
                            <input id="profPhone" class="form-input" type="tel" value="${escapeHtml(p.phone || '')}" placeholder="+254 7XX XXX XXX">
                        </div>

                        <div class="form-group admin-col-span-2">
                            <label class="form-label" for="profEmergency">Emergency Contact</label>
                            <input id="profEmergency" class="form-input" type="text" value="${escapeHtml(p.emergencyContact || '')}" placeholder="Name &amp; phone number">
                        </div>

                        <div class="admin-col-span-2 admin-form-actions">
                            <button type="submit" class="btn btn-primary" id="saveProfileBtn">
                                ${icon('check', 16)} Save Profile Changes
                            </button>
                        </div>
                    </form>

                    <div style="margin-top:1.5rem;padding-top:1.25rem;border-top:1px solid var(--color-border-light);">
                        <h3 class="card-title" style="margin:0;">Change Portal Password</h3>
                        <p class="card-subtitle" style="margin:0.15rem 0 0.9rem;">Update your portal password (minimum 8 characters).</p>
                        <form id="changePasswordForm" class="admin-form-grid">
                            <div class="form-group">
                                <label class="form-label" for="cpNewPw">New Password</label>
                                <div class="password-input-wrap">
                                    <input id="cpNewPw" class="form-input" type="password" minlength="8" required placeholder="At least 8 characters" autocomplete="new-password">
                                    <button type="button" class="password-toggle-btn" data-cp-toggle="cpNewPw" aria-label="Show password">${icon('eye', 16)}</button>
                                </div>
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="cpConfirmPw">Confirm New Password</label>
                                <div class="password-input-wrap">
                                    <input id="cpConfirmPw" class="form-input" type="password" minlength="8" required placeholder="Repeat new password" autocomplete="new-password">
                                    <button type="button" class="password-toggle-btn" data-cp-toggle="cpConfirmPw" aria-label="Show password">${icon('eye', 16)}</button>
                                </div>
                            </div>
                            <div class="admin-col-span-2 admin-form-actions">
                                <button type="submit" class="btn btn-primary" id="changePasswordBtn">
                                    ${icon('lock', 16)} Update Portal Password
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;

        container.querySelectorAll('[data-cp-toggle]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const inp = document.getElementById(btn.dataset.cpToggle);
                if (!inp) return;
                const show = inp.type === 'password';
                inp.type = show ? 'text' : 'password';
                btn.innerHTML = show ? icon('eyeOff', 16) : icon('eye', 16);
            });
        });

        document.getElementById('changePasswordForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const np = document.getElementById('cpNewPw')?.value || '';
            const cp = document.getElementById('cpConfirmPw')?.value || '';
            if (np.length < 8) return showToast('Password must be at least 8 characters long.', 'error');
            if (np !== cp) return showToast('Passwords do not match.', 'error');
            const btn = document.getElementById('changePasswordBtn');
            if (btn) btn.disabled = true;
            try {
                const res = await profileService.changePassword(np);
                showToast(res.message || 'Password updated successfully!', 'success', 4500);
                e.target.reset();
            } catch (error) {
                showToast(error.message || 'Could not update password.', 'error');
            } finally {
                if (btn) btn.disabled = false;
            }
        });

        document.getElementById('profileUpdateForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('saveProfileBtn');
            if (btn) btn.disabled = true;

            const updates = {
                name: document.getElementById('profName')?.value.trim() || '',
                program: document.getElementById('profProgram')?.value.trim() || '',
                department: document.getElementById('profDepartment')?.value.trim() || '',
                yearOfStudy: document.getElementById('profYear')?.value || 'Year 3',
                phone: document.getElementById('profPhone')?.value.trim() || '',
                emergencyContact: document.getElementById('profEmergency')?.value.trim() || ''
            };

            try {
                const res = await profileService.updateProfile(updates);
                this.profile = res.profile;
                await authService.updateUserProfile({
                    displayName: updates.name,
                    department: updates.department,
                    yearOfStudy: updates.yearOfStudy,
                    studentId: this.profile.studentId
                });
                showToast('Profile and Digital Student ID updated', 'success');
                this.renderContent();
            } catch (error) {
                showToast(error.message || 'Could not update profile', 'error');
            } finally {
                if (btn) btn.disabled = false;
            }
        });
    }

    attachEventListeners() {
        document.getElementById('printAdmissionBtn')?.addEventListener('click', () => {
            if (this.admission) {
                printAdmissionLetter(this.admission);
            }
        });

        document.getElementById('printFeeStructBtn')?.addEventListener('click', () => {
            if (this.feeStructure) {
                printFeeStructure(this.feeStructure, this.admission);
            }
        });

        document.getElementById('printIdBtn')?.addEventListener('click', () => {
            if (this.profile) {
                printStudentIdCard(this.profile, this.summary);
            }
        });

        document.getElementById('copyIdBtn')?.addEventListener('click', async () => {
            const id = this.profile?.studentId;
            if (!id) return;
            try {
                await navigator.clipboard.writeText(id);
                showToast(`Copied ${id}`, 'success');
            } catch {
                showToast(`Student ID: ${id}`, 'info');
            }
        });
    }

    destroy() {
        this.isDestroyed = true;
    }
}

export default ProfileView;
