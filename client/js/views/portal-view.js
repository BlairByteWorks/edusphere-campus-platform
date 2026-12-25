/* ===========================
   STUDENT PORTAL DASHBOARD VIEW (#portal when signed in as Student)
   Savannah Valley University — Powered by EduSphere
   Dedicated workspace showing live Academics, GPA, KES Fees, Clearance,
   printable official documents, and quick access to every core campus service.
   =========================== */

import authService from '../services/auth-service.js';
import academicsService from '../services/academics-service.js';
import profileService from '../services/profile-service.js';
import catalogService from '../services/catalog-service.js';
import {
    printCourseDatasheet,
    printAdmissionLetter,
    printFeeStructure,
    printStudentIdCard,
    printUnofficialTranscript,
    printOrientationProgram,
    printAcademicCalendar
} from '../utils/document-printer.js';
import requestsService from '../services/requests-service.js';
import messagesService from '../services/messages-service.js';
import { escapeHtml, showToast, getTimeOfDayGreeting } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';

function formatKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

class PortalView {
    constructor() {
        this.enrollmentData = null;
        this.transcriptData = null;
        this.profileData = null;
        this.admission = null;
        this.feeStructure = null;
        this.clearance = null;
        this.academicCalendar = null;
        this.orientationProgram = null;
        this.studentMessages = [];
        this.unreadMessagesCount = 0;
        this.isDestroyed = false;
    }

    render() {
        const user = authService.getCurrentUser();
        const displayName = user?.displayName || user?.email?.split('@')[0] || 'Student';
        const email = user?.email || '';

        const services = [
            {
                route: 'academics',
                iconName: 'graduationCap',
                title: 'Academics & Courses',
                desc: 'Register for 5 courses (15 units), view weekly timetable & 4.0 GPA transcript.'
            },
            {
                route: 'finance',
                iconName: 'wallet',
                title: 'Student Finance (KES)',
                desc: 'View billed tuition, record M-Pesa/bank payments, print fee statements & receipts.'
            },
            {
                route: 'bookings',
                iconName: 'building',
                title: 'Room & Lab Bookings',
                desc: 'Reserve study rooms, computing labs, and discussion halls with live availability.'
            },
            {
                route: 'clubs',
                iconName: 'users',
                title: 'Clubs & Societies',
                desc: 'Join student organizations, track club memberships, or start a new society.'
            },
            {
                route: 'events',
                iconName: 'calendar',
                title: 'Campus Events',
                desc: 'RSVP to lectures, career fairs, workshops, and cultural events on campus.'
            },
            {
                route: 'profile',
                iconName: 'idCard',
                title: 'Digital Student ID',
                desc: 'View your QR identity card, update emergency contacts & print official documents.'
            },
            {
                route: 'courses',
                iconName: 'fileText',
                title: 'All Courses Catalog',
                desc: 'Browse all 500+ offered courses and download PDF or Excel/CSV course sheets.'
            },
            {
                route: 'helpdesk',
                iconName: 'messageCircle',
                title: 'Helpdesk & Support',
                desc: 'Open a support ticket directly to the Registrar, Student Finance, or ICT Services.'
            }
        ];

        return `
            <div class="portal-dashboard">
                <div class="ws-welcome-banner">
                    <div class="ws-welcome-copy">
                        <h2>${getTimeOfDayGreeting()}, ${escapeHtml(displayName)}</h2>
                        <p id="portalStudentMeta">${escapeHtml(email)} &middot; Loading your academic profile &amp; registration number...</p>
                    </div>
                    <div class="ws-quick-actions">
                        <a href="#academics" class="btn ws-btn-gold">${icon('bookOpen', 16)} Register Courses</a>
                        <a href="#finance?tab=pay" class="btn ws-btn-glass">${icon('creditCard', 16)} Pay Fees</a>
                        <a href="#finance" class="btn ws-btn-glass">${icon('wallet', 16)} Fee Statement</a>
                        <a href="#profile" class="btn ws-btn-glass">${icon('idCard', 16)} Digital ID</a>
                    </div>
                </div>

                <div id="portalSnapshotArea">
                    <div class="kpi-grid">
                        <div class="kpi-card"><span class="kpi-label">Registered Courses</span><strong class="kpi-value">&mdash;</strong><span class="kpi-meta">Loading semester load...</span></div>
                        <div class="kpi-card"><span class="kpi-label">Cumulative GPA</span><strong class="kpi-value">&mdash;</strong><span class="kpi-meta">Standard 4.0 scale</span></div>
                        <div class="kpi-card"><span class="kpi-label">Fee Balance (KES)</span><strong class="kpi-value">&mdash;</strong><span class="kpi-meta">Loading statement...</span></div>
                        <div class="kpi-card"><span class="kpi-label">Financial Clearance</span><strong class="kpi-value">&mdash;</strong><span class="kpi-meta">Student Finance status</span></div>
                    </div>
                </div>

                <div class="portal-card" style="margin-top:1.15rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;">
                    <div>
                        <h3 class="card-title" style="margin:0;">Official Student Documents</h3>
                        <p class="card-subtitle" style="margin:0.15rem 0 0;">Download or print your official university records anytime.</p>
                    </div>
                    <div class="admin-row-actions">
                        <button type="button" class="btn btn-primary btn-sm" id="portalPrintDatasheetBtn" disabled>${icon('printer', 14)} Course &amp; Fee Datasheet (PDF)</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="portalRequestOfficialTrBtn">${icon('mail', 14)} Request Official Transcript</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="portalUnofficialTrBtn" disabled>${icon('fileText', 14)} Unofficial Transcript</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="portalRequestFeePdfBtn">${icon('mail', 14)} Email Fee Balance PDF</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="portalCsvBtn" disabled>${icon('download', 14)} Datasheet Excel (.xlsx)</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="portalAdmissionBtn" disabled>${icon('bookOpen', 14)} Admission Letter</button>
                        <button type="button" class="btn btn-secondary btn-sm hidden" id="portalFeeStructBtn">${icon('wallet', 14)} Fee Structure</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="portalOrientationBtn" disabled>${icon('clipboardList', 14)} 5-Day Orientation (PDF)</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="portalCalendarBtn" disabled>${icon('calendar', 14)} Academic Calendar (PDF)</button>
                        <button type="button" class="btn btn-secondary btn-sm" id="portalIdBtn" disabled>${icon('idCard', 14)} Print ID Card</button>
                    </div>
                </div>

                <div id="portalMessagesArea" style="margin-top:1.15rem;"></div>

                <h3 style="margin:1.5rem 0 0.1rem;font-size:1.05rem;font-weight:800;color:var(--color-text);">Core University Services</h3>
                <p class="portal-subtitle" style="margin:0;">Quick access to every academic, financial, and campus service.</p>

                <div class="portal-services-grid">
                    ${services.map((s) => `
                        <a href="#${s.route}" class="portal-service-tile">
                            <span class="portal-service-icon">${icon(s.iconName, 20)}</span>
                            <strong>${escapeHtml(s.title)}</strong>
                            <span>${escapeHtml(s.desc)}</span>
                        </a>
                    `).join('')}
                </div>
            </div>
        `;
    }

    async init() {
        this.isDestroyed = false;
        await this.loadPortalData();
    }

    async loadPortalData() {
        try {
            const [enrollRes, transcriptRes, profileRes, calOriRes, oriRes, msgRes] = await Promise.all([
                academicsService.getEnrollments().catch(() => null),
                academicsService.getTranscript().catch(() => null),
                profileService.getProfile().catch(() => null),
                catalogService.getCalendarAndOrientation().catch(() => null),
                academicsService.getOrientationProgram().catch(() => null),
                messagesService.getStudentMessages().catch(() => null)
            ]);

            if (this.isDestroyed) return;

            this.enrollmentData = enrollRes?.success ? enrollRes : null;
            this.transcriptData = transcriptRes?.success ? transcriptRes : null;
            this.profileData = profileRes?.profile || null;
            this.admission = profileRes?.admission || null;
            this.feeStructure = profileRes?.feeStructure || null;
            this.clearance = profileRes?.clearance || null;
            this.academicCalendar = calOriRes?.calendar || null;
            this.orientationProgram = oriRes?.orientation || null;
            this.studentMessages = msgRes?.messages || [];
            this.unreadMessagesCount = Number(msgRes?.unreadCount) || 0;
            if (this.admission && this.feeStructure) {
                this.admission.feeStructure = this.feeStructure;
            }

            const metaEl = document.getElementById('portalStudentMeta');
            if (metaEl && this.profileData) {
                const parts = [];
                if (this.profileData.studentId) parts.push(`Reg No: ${this.profileData.studentId}`);
                if (this.profileData.program) parts.push(this.profileData.program);
                if (this.profileData.email) parts.push(this.profileData.email);
                metaEl.textContent = parts.join(' · ');
            }

            if (this.enrollmentData) {
                document.getElementById('portalPrintDatasheetBtn')?.removeAttribute('disabled');
                document.getElementById('portalCsvBtn')?.removeAttribute('disabled');
            }
            if (this.transcriptData) {
                document.getElementById('portalUnofficialTrBtn')?.removeAttribute('disabled');
            }
            if (this.admission) document.getElementById('portalAdmissionBtn')?.removeAttribute('disabled');
            if (this.feeStructure) document.getElementById('portalFeeStructBtn')?.classList.remove('hidden');
            if (this.orientationProgram) document.getElementById('portalOrientationBtn')?.removeAttribute('disabled');
            if (this.academicCalendar) document.getElementById('portalCalendarBtn')?.removeAttribute('disabled');
            if (this.profileData) document.getElementById('portalIdBtn')?.removeAttribute('disabled');

            this.renderSnapshot();
            this.renderMessagesInbox();
        } catch (err) {
            if (this.isDestroyed) return;
            showToast(err.message || 'Some portal data could not be loaded.', 'info');
        }
    }

    renderSnapshot() {
        const host = document.getElementById('portalSnapshotArea');
        if (!host) return;

        const courses = this.enrollmentData?.courses || [];
        const maxCourses = Number(this.enrollmentData?.maxCourses) || 5;
        const totalCredits = Number(this.enrollmentData?.totalCredits) || 0;
        const maxCredits = Number(this.enrollmentData?.maxCredits) || 15;
        const semester = this.enrollmentData?.semester || 'Current Term';

        const cgpa = Number(this.transcriptData?.cgpa ?? this.profileData?.cgpa ?? 0).toFixed(2);
        const standing = this.transcriptData?.standing || 'Good Standing';
        const earnedUnits = Number(this.transcriptData?.totalCredits) || 0;

        const fees = this.enrollmentData?.fees || {};
        const totalBilled = Number(fees.totalBilled) || 0;
        const totalPaid = Number(fees.totalPaid) || 0;
        const balance = Number(fees.balance) || 0;
        const noCoursesYet = courses.length === 0 && totalBilled === 0;
        const paidPct = noCoursesYet ? 0 : (totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 0);
        const feeValText = noCoursesYet ? 'KES 0' : (balance === 0 ? 'Cleared' : formatKES(balance));
        const feeMetaText = noCoursesYet
            ? (totalPaid > 0 ? `Credit: ${formatKES(totalPaid)} · Register courses to apply` : 'Register courses to generate semester fees')
            : `Paid ${formatKES(totalPaid)} of ${formatKES(totalBilled)} (${paidPct}%)`;

        const clrObj = this.enrollmentData?.clearance || this.clearance || {};
        const clearStatus = String(clrObj.status || (balance === 0 && totalBilled > 0 ? 'cleared' : (clrObj.canRegister ? 'cleared' : 'pending'))).toUpperCase();
        const clearClass = clearStatus === 'CLEARED' ? 'status-pill-verified' : (clearStatus === 'HOLD' ? 'status-pill-rejected' : 'status-pill-pending');
        let clearMeta = this.clearance?.note || 'Updated by Office of the Finance Director';
        if (clrObj.isHold) {
            clearMeta = 'Financial hold · Contact Finance';
        } else if (clrObj.isIncomingStudent && clrObj.canRegister && !clrObj.meets50Percent && !clrObj.isManualCleared) {
            clearMeta = 'Incoming student · First semester open';
        } else if (clrObj.verifiedPercent !== undefined) {
            clearMeta = `${clrObj.verifiedPercent}% verified (50% min required)`;
        }

        host.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card">
                    <span class="kpi-label">Registered Courses</span>
                    <strong class="kpi-value">${escapeHtml(String(courses.length))} / ${escapeHtml(String(maxCourses))}</strong>
                    <span class="kpi-meta">${escapeHtml(String(totalCredits))} / ${escapeHtml(String(maxCredits))} units &middot; ${escapeHtml(semester)}</span>
                </div>
                <div class="kpi-card kpi-card-highlight">
                    <span class="kpi-label">Cumulative GPA</span>
                    <strong class="kpi-value">${escapeHtml(cgpa)} / 4.00</strong>
                    <span class="kpi-meta">${escapeHtml(standing)} &middot; <a href="#academics?tab=transcript" style="color:#fde68a;font-weight:700;">View Transcripts &rarr;</a></span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Fee Balance (KES)</span>
                    <strong class="kpi-value">${escapeHtml(feeValText)}</strong>
                    <span class="kpi-meta">${escapeHtml(feeMetaText)}</span>
                    <div class="es-snapshot-progress" style="margin-top:0.45rem;" role="progressbar" aria-valuenow="${paidPct}" aria-valuemin="0" aria-valuemax="100">
                        <span class="es-snapshot-progress-fill" style="width:${paidPct}%;"></span>
                    </div>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Financial Clearance</span>
                    <div style="margin:0.35rem 0;"><span class="${clearClass}" style="font-size:0.86rem;padding:0.28rem 0.7rem;">${escapeHtml(clearStatus)}</span></div>
                    <span class="kpi-meta">${escapeHtml(clearMeta)}</span>
                </div>
            </div>
        `;
    }

    renderMessagesInbox() {
        const host = document.getElementById('portalMessagesArea');
        if (!host) return;
        const msgs = this.studentMessages || [];
        if (!msgs.length) {
            host.innerHTML = '';
            return;
        }
        host.innerHTML = `
            <div class="portal-card">
                <div class="card-head" style="margin-bottom:0.75rem;">
                    <div>
                        <h3 class="card-title" style="margin:0;">${icon('mail', 16)} Messages from Your Lecturers</h3>
                        <p class="card-subtitle" style="margin:0.15rem 0 0;">Direct personal feedback &amp; announcements for your registered classes</p>
                    </div>
                    <span class="${this.unreadMessagesCount > 0 ? 'status-pill-pending' : 'status-pill-verified'}">${this.unreadMessagesCount > 0 ? `${this.unreadMessagesCount} Unread` : 'All Read'}</span>
                </div>
                <div class="ticket-list">
                    ${msgs.slice(0, 6).map((m) => `
                        <article class="ticket-card" style="${!m.isRead ? 'border-left:4px solid #f59e0b;' : ''}">
                            <div class="ticket-card-top">
                                <div>
                                    <div class="ticket-meta-row">
                                        <span class="ticket-cat">${escapeHtml(m.courseCode)}</span>
                                        <span class="${m.targetType === 'direct' ? 'status-pill-pending' : 'status-pill-verified'}">${m.targetType === 'direct' ? 'Personal Message' : 'Class Announcement'}</span>
                                        ${!m.isRead ? '<strong style="font-size:0.72rem;color:#b45309;">NEW</strong>' : ''}
                                    </div>
                                    <h4 class="ticket-subject" style="margin-top:0.3rem;">${escapeHtml(m.subject)}</h4>
                                    <small class="muted-cell">From ${escapeHtml(m.senderName)}${m.senderStaffNumber ? ` (${escapeHtml(m.senderStaffNumber)})` : ''} &middot; ${escapeHtml((m.createdAt || '').slice(0, 10))}</small>
                                </div>
                                ${!m.isRead ? `<button type="button" class="btn btn-secondary btn-sm" data-mark-read="${escapeHtml(m.id)}">Mark Read</button>` : ''}
                            </div>
                            <p class="ticket-desc" style="white-space:pre-line;">${escapeHtml(m.body)}</p>
                        </article>
                    `).join('')}
                </div>
            </div>
        `;
        host.querySelectorAll('[data-mark-read]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await messagesService.markMessageRead(btn.dataset.markRead);
                    const target = this.studentMessages.find((x) => x.id === btn.dataset.markRead);
                    if (target) target.isRead = true;
                    this.unreadMessagesCount = this.studentMessages.filter((x) => !x.isRead).length;
                    this.renderMessagesInbox();
                } catch (err) {
                    showToast(err.message || 'Could not mark message read.', 'error');
                }
            });
        });
    }

    attachEventListeners() {
        document.getElementById('portalPrintDatasheetBtn')?.addEventListener('click', () => {
            if (this.enrollmentData) printCourseDatasheet(this.enrollmentData);
        });
        document.getElementById('portalRequestOfficialTrBtn')?.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            btn.disabled = true;
            try {
                const res = await requestsService.requestOfficialTranscript();
                showToast(res.message || 'Official Transcript request sent to the Registrar!', 'success', 4500);
            } catch (err) {
                showToast(err.message || 'Could not request official transcript.', 'error');
            } finally {
                btn.disabled = false;
            }
        });
        document.getElementById('portalRequestFeePdfBtn')?.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            btn.disabled = true;
            try {
                const res = await requestsService.requestFeeStatement();
                showToast(res.message || 'Fee Balance PDF request sent to Student Finance!', 'success', 4500);
            } catch (err) {
                showToast(err.message || 'Could not request fee balance PDF.', 'error');
            } finally {
                btn.disabled = false;
            }
        });
        document.getElementById('portalUnofficialTrBtn')?.addEventListener('click', () => {
            if (this.transcriptData) printUnofficialTranscript(this.transcriptData);
        });
        document.getElementById('portalCsvBtn')?.addEventListener('click', async () => {
            try {
                await academicsService.downloadDatasheetExcel(this.profileData?.studentId || 'SVU');
                showToast('Branded course & fee datasheet (.xlsx) downloaded.', 'success');
            } catch (err) {
                showToast(err.message || 'Could not download Excel datasheet.', 'error');
            }
        });
        document.getElementById('portalAdmissionBtn')?.addEventListener('click', () => {
            if (this.admission) printAdmissionLetter(this.admission);
        });
        document.getElementById('portalFeeStructBtn')?.addEventListener('click', () => {
            if (this.feeStructure) printFeeStructure(this.feeStructure, this.admission);
        });
        document.getElementById('portalOrientationBtn')?.addEventListener('click', () => {
            if (this.orientationProgram) printOrientationProgram(this.orientationProgram, this.admission);
        });
        document.getElementById('portalCalendarBtn')?.addEventListener('click', () => {
            if (this.academicCalendar) printAcademicCalendar(this.academicCalendar);
        });
        document.getElementById('portalIdBtn')?.addEventListener('click', () => {
            if (this.profileData) printStudentIdCard(this.profileData, { semester: this.enrollmentData?.semester });
        });
    }

    destroy() {
        this.isDestroyed = true;
    }
}

export default PortalView;
