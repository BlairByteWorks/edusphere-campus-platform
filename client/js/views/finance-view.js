/* ===========================
   STUDENT FINANCE & FEE PAYMENT VIEW
   - Fee Statement & 50% Financial Clearance Progress
   - Dedicated Pay Fees / Submit Transaction Page (M-Pesa, Bank, Card, Mobile Banking, HELB, Other)
   - Live Verified Balance, Pending Transactions & Receipts
   Savannah Valley University — Powered by EduSphere
   =========================== */

import financeService from '../services/finance-service.js';
import requestsService from '../services/requests-service.js';
import { escapeHtml, showToast } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';
import { printFeeStatement, printFeeStructure, printAllSchoolsFeeStructure } from '../utils/document-printer.js';

function formatKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

const PAYMENT_METHODS = [
    {
        id: 'M-Pesa',
        label: 'M-Pesa Paybill',
        short: 'M-Pesa',
        icon: 'phone',
        refLabel: 'M-Pesa Transaction Code',
        refPlaceholder: 'e.g. THK84M9P2Q',
        hint: 'Use Paybill <strong>400222</strong>, Account Number: <strong>your Registration Number</strong>.'
    },
    {
        id: 'Bank Deposit / EFT',
        label: 'Bank Deposit / EFT',
        short: 'Bank / EFT',
        icon: 'building',
        refLabel: 'Bank Slip / EFT Reference No.',
        refPlaceholder: 'e.g. KCB-9948210',
        hint: 'Deposit to <strong>KCB Bank Kenya (Nairobi)</strong>, A/C: <strong>1104829510</strong> (SVU Fees Collection Account).'
    },
    {
        id: 'Debit / Credit Card',
        label: 'Debit / Credit Card',
        short: 'Card',
        icon: 'creditCard',
        refLabel: 'Card Authorization / Ref No.',
        refPlaceholder: 'e.g. VISA-849201',
        hint: 'Enter the authorization reference shown on your Visa / Mastercard payment receipt.'
    },
    {
        id: 'Mobile Banking',
        label: 'Mobile Banking / PesaLink',
        short: 'Mobile Bank',
        icon: 'globe',
        refLabel: 'PesaLink / Banking Ref Code',
        refPlaceholder: 'e.g. PLK4829104',
        hint: 'Send via PesaLink or bank app to KCB A/C <strong>1104829510</strong> quoting your Reg. No.'
    },
    {
        id: 'HELB / Sponsor Cheque',
        label: 'HELB / Sponsor / Scholarship',
        short: 'HELB / Sponsor',
        icon: 'award',
        refLabel: 'Cheque / Disbursement Reference',
        refPlaceholder: 'e.g. HELB-2026-4419',
        hint: 'Enter the HELB batch number, county bursary ref, or corporate sponsor cheque number.'
    },
    {
        id: 'Other',
        label: 'Other Payment Channel',
        short: 'Other',
        icon: 'wallet',
        refLabel: 'Transaction / Receipt Reference',
        refPlaceholder: 'e.g. RCP-2026-0091',
        hint: 'Provide the official reference and explain the payment channel in the notes below.'
    }
];

function formatPayStatus(status) {
    const s = String(status || 'pending').toLowerCase();
    if (s === 'verified') return { cls: 'pay-pill-verified', label: 'Verified ✓' };
    if (s === 'rejected') return { cls: 'pay-pill-rejected', label: 'Rejected' };
    return { cls: 'pay-pill-pending', label: 'Pending Verification' };
}

class FinanceView {
    constructor() {
        this.summary = null;
        this.myRequests = [];
        this.personalEmail = '';
        this.activeTab = 'overview'; // overview | pay
        this.selectedMethod = 'M-Pesa';
        this.lastReceipt = null;
    }

    render() {
        return `
            <div class="portal-page">
                <header class="portal-hero">
                    <div>
                        <span class="portal-kicker">Student Finance &middot; Kenyan Shillings (KES)</span>
                        <h1 class="portal-title">Fee Balance &amp; Payments</h1>
                        <p class="portal-subtitle">Submit fee payment transactions for Finance verification, monitor your 50% clearance threshold, and download receipts.</p>
                    </div>
                    <div class="portal-actions">
                        <button type="button" class="btn btn-gold" id="btnHeaderPayTab">
                            ${icon('creditCard', 16)} Pay Fees / Submit Payment
                        </button>
                        <button type="button" class="btn btn-secondary" id="btnRequestFeeEmail">
                            ${icon('mail', 16)} Request Balance PDF (Email)
                        </button>
                        <button type="button" class="btn btn-secondary" id="btnDownloadSchoolFeePdf">
                            ${icon('fileText', 16)} School Fee Structure (PDF)
                        </button>
                        <button type="button" class="btn btn-secondary" id="btnDownloadFeePdf">
                            ${icon('printer', 16)} Fee Statement (PDF)
                        </button>
                    </div>
                </header>

                <nav class="portal-tabs" role="tablist" aria-label="Finance sections">
                    <button type="button" class="portal-tab active" data-fin-tab="overview" role="tab">${icon('receipt', 16)} Fee Statement &amp; Clearance</button>
                    <button type="button" class="portal-tab" data-fin-tab="pay" role="tab">${icon('creditCard', 16)} Pay Fees / Submit Transaction</button>
                </nav>

                <div id="financeContent">
                    <div class="loading-container">
                        <div class="loading-spinner"></div>
                        <p>Loading your fee statement...</p>
                    </div>
                </div>
            </div>
        `;
    }

    async init() {
        const query = (window.location.hash.split('?')[1] || '');
        const tabParam = new URLSearchParams(query).get('tab');
        if (tabParam === 'pay' || tabParam === 'overview') {
            this.activeTab = tabParam;
        }
        this.syncTabButtons();
        this.bindHeaderEvents();
        await this.loadSummary();
    }

    syncTabButtons() {
        document.querySelectorAll('[data-fin-tab]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.finTab === this.activeTab);
        });
    }

    switchTab(tab) {
        this.activeTab = tab;
        this.lastReceipt = null;
        this.syncTabButtons();
        this.renderActiveTab();
    }

    bindHeaderEvents() {
        document.querySelectorAll('[data-fin-tab]').forEach((btn) => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.finTab));
        });

        document.getElementById('btnHeaderPayTab')?.addEventListener('click', () => {
            this.switchTab('pay');
        });

        document.getElementById('btnRequestFeeEmail')?.addEventListener('click', async (e) => {
            const btn = e.currentTarget;
            btn.disabled = true;
            try {
                const res = await requestsService.requestFeeStatement();
                showToast(res.message || 'Fee Balance PDF request sent to Student Finance!', 'success', 4500);
                await this.loadSummary();
            } catch (err) {
                showToast(err.message || 'Could not submit fee statement request.', 'error');
            } finally {
                btn.disabled = false;
            }
        });

        document.getElementById('btnDownloadSchoolFeePdf')?.addEventListener('click', () => {
            if (!this.summary) return;
            if (this.summary.schoolFeeStructure) {
                printFeeStructure(this.summary.schoolFeeStructure, {
                    fullName: this.summary.student?.name,
                    studentId: this.summary.student?.studentId,
                    program: this.summary.student?.program,
                    department: this.summary.studentSchool?.name || this.summary.student?.department
                }, this.summary.allFeeStructures || []);
            } else if ((this.summary.allFeeStructures || []).length > 0) {
                printAllSchoolsFeeStructure({ feeStructures: this.summary.allFeeStructures });
            } else {
                showToast('School fee structure is not published yet.', 'info');
            }
        });

        document.getElementById('btnDownloadFeePdf')?.addEventListener('click', () => {
            if (!this.summary) return;
            printFeeStatement(this.summary);
        });
    }

    async loadSummary() {
        const container = document.getElementById('financeContent');
        try {
            const [res, reqRes] = await Promise.all([
                financeService.getSummary(),
                requestsService.getMyRequests().catch(() => ({ success: false, requests: [] }))
            ]);
            if (!res.success) {
                container.innerHTML = `<div class="card text-center"><h3>Could not load fee statement</h3><p>${escapeHtml(res.error || '')}</p></div>`;
                return;
            }
            this.summary = res;
            this.myRequests = reqRes?.requests || [];
            this.personalEmail = reqRes?.personalEmail || '';
            this.renderActiveTab();
        } catch (error) {
            container.innerHTML = `<div class="card text-center"><h3>Backend unreachable</h3><p class="text-secondary">Start the server with <code>npm start</code> and refresh.</p></div>`;
        }
    }

    renderActiveTab() {
        const container = document.getElementById('financeContent');
        if (!container || !this.summary) return;
        if (this.activeTab === 'pay') this.renderPayPage(container);
        else this.renderOverview(container);
    }

    renderOverview(container) {
        const s = this.summary;
        const clr = s.clearance || {
            canRegister: false,
            status: 'pending',
            semesterFeeTarget: s.totalBilled || 0,
            requiredMinimum50: Math.ceil((s.totalBilled || 0) * 0.5),
            verifiedPaid: s.totalPaid || 0,
            pendingPaid: s.pendingTotal || 0,
            verifiedPercent: 0,
            shortfallTo50: 0,
            reason: ''
        };
        const fc = s.financeContacts || {
            phones: ['+254 700 100 320', '+254 711 200 450'],
            emails: ['finance@svu.ac.ke']
        };
        const paidPct = s.totalBilled > 0 ? Math.min(100, Math.round((s.totalPaid / s.totalBilled) * 100)) : 0;

        const latestFeeReq = (this.myRequests || []).find((r) => r.type === 'fee_statement');
        const feeReqBanner = latestFeeReq ? `
            <div class="ws-info-note" style="margin:0 0 1rem;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;">
                <div>
                    <strong>Fee Balance PDF Email Request (${escapeHtml(latestFeeReq.referenceNo)}):</strong>
                    ${latestFeeReq.status === 'fulfilled'
                        ? `Sent by Student Finance to <strong>${escapeHtml(latestFeeReq.emailSentTo || latestFeeReq.personalEmail)}</strong> on ${escapeHtml((latestFeeReq.fulfilledAt || '').slice(0, 10))}.`
                        : (latestFeeReq.status === 'rejected'
                            ? `Rejected${latestFeeReq.rejectReason ? `: ${escapeHtml(latestFeeReq.rejectReason)}` : '.'}`
                            : `Pending with <strong>Office of the Finance Director</strong> (will be emailed to <strong>${escapeHtml(latestFeeReq.personalEmail || this.personalEmail)}</strong>).`)}
                </div>
                <span class="${latestFeeReq.status === 'fulfilled' ? 'status-pill-verified' : (latestFeeReq.status === 'rejected' ? 'status-pill-rejected' : 'status-pill-pending')}">
                    ${latestFeeReq.status === 'fulfilled' ? 'Emailed ✓' : (latestFeeReq.status === 'rejected' ? 'Rejected' : 'Pending Finance')}
                </span>
            </div>
        ` : '';

        const clearanceBanner = clr.canRegister
            ? `
                <div class="clearance-gate-card is-cleared">
                    <div>
                        <span class="clearance-gate-kicker">${icon('check', 14)} ${clr.isIncomingStudent && !clr.meets50Percent && !clr.isManualCleared ? 'First-Semester Registration Open' : 'Financially Cleared for Course Registration'}</span>
                        <h3>${clr.meets50Percent ? `${clr.verifiedPercent}% of Semester Fees Verified` : (clr.isIncomingStudent && !clr.isManualCleared ? 'First-Semester Registration Open (Incoming Student)' : 'Special Clearance Granted by the Office of the Finance Director')}</h3>
                        <p>${escapeHtml(clr.reason)}</p>
                    </div>
                    <div class="clearance-gate-actions">
                        <a href="#academics?tab=register" class="btn btn-primary btn-sm">Register Courses &rarr;</a>
                    </div>
                </div>
            `
            : `
                <div class="clearance-gate-card is-blocked">
                    <div>
                        <span class="clearance-gate-kicker">${icon('lock', 14)} ${clr.isHold ? 'Financial Hold Active' : 'Financial Clearance Required (50% Rule)'}</span>
                        <h3>${clr.isHold ? 'Course Registration Temporarily Blocked' : `Pay ${escapeHtml(formatKES(clr.shortfallTo50))} more to reach 50% clearance`}</h3>
                        <p>${escapeHtml(clr.reason)}</p>
                        <small style="display:block;margin-top:0.35rem;opacity:0.85;">
                            Need to discuss a payment plan? Contact Student Finance: <strong>${escapeHtml((fc.phones || []).join(' / '))}</strong> &middot; <strong>${escapeHtml((fc.emails || []).join(' / '))}</strong>
                        </small>
                    </div>
                    <div class="clearance-gate-actions">
                        <button type="button" class="btn btn-gold btn-sm" id="btnBannerGoPay">${icon('creditCard', 14)} Pay Fees Now &rarr;</button>
                    </div>
                </div>
            `;

        const chargeRows = [
            ...(s.tuitionItems || []).map((t) => `
                <tr>
                    <td><span class="course-code-pill">${escapeHtml(t.code)}</span> ${escapeHtml(t.label.replace(`${t.code} — `, ''))}</td>
                    <td>Tuition (${escapeHtml(t.credits)} units${t.unitRate ? ` @ ${escapeHtml(formatKES(t.unitRate))}` : ''})</td>
                    <td class="num"><strong>${escapeHtml(formatKES(t.amount))}</strong></td>
                </tr>
            `),
            ...(s.mandatoryFees || []).map((f) => `
                <tr>
                    <td>${escapeHtml(f.label)}</td>
                    <td>Statutory Fee</td>
                    <td class="num"><strong>${escapeHtml(formatKES(f.amount))}</strong></td>
                </tr>
            `)
        ].join('');

        const paymentRows = (s.payments || []).map((p) => {
            const st = formatPayStatus(p.status);
            const metaParts = [];
            if (p.payerPhone) metaParts.push(`Phone: ${escapeHtml(p.payerPhone)}`);
            if (p.bankName) metaParts.push(escapeHtml(p.bankName));
            if (p.payerName && p.payerName !== s.student?.name) metaParts.push(`Payer: ${escapeHtml(p.payerName)}`);
            return `
                <tr>
                    <td><span class="course-code-pill">${escapeHtml(p.receiptNo)}</span></td>
                    <td>${escapeHtml(p.date)}</td>
                    <td><strong>${escapeHtml(p.method)}</strong>${metaParts.length ? `<br><small class="text-muted">${metaParts.join(' · ')}</small>` : ''}</td>
                    <td><code>${escapeHtml(p.reference)}</code></td>
                    <td>
                        <span class="pay-pill ${st.cls}">${st.label}</span>
                        ${p.verificationNote ? `<br><small class="text-muted">${escapeHtml(p.verificationNote)}</small>` : ''}
                    </td>
                    <td class="num"><strong>${escapeHtml(formatKES(p.amount))}</strong></td>
                </tr>
            `;
        }).join('');

        container.innerHTML = `
            ${feeReqBanner}
            ${clearanceBanner}

            <div class="kpi-grid">
                <div class="kpi-card">
                    <span class="kpi-label">Semester Billed</span>
                    <span class="kpi-value">${escapeHtml(formatKES(s.totalBilled))}</span>
                    <span class="kpi-meta">${escapeHtml(s.semester)} &middot; 50% min: ${escapeHtml(formatKES(clr.requiredMinimum50))}</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Verified Paid</span>
                    <span class="kpi-value" style="color:var(--color-success)">${escapeHtml(formatKES(s.totalPaid))}</span>
                    <span class="kpi-meta">${clr.verifiedPercent}% of incoming semester fee</span>
                </div>
                <div class="kpi-card">
                    <span class="kpi-label">Pending Verification</span>
                    <span class="kpi-value" style="color:#d97706">${escapeHtml(formatKES(s.pendingTotal || 0))}</span>
                    <span class="kpi-meta">Awaiting Finance confirmation</span>
                </div>
                <div class="kpi-card kpi-card-highlight">
                    <span class="kpi-label">Current Fee Balance</span>
                    <span class="kpi-value">${escapeHtml(formatKES(s.balance))}</span>
                    <span class="kpi-meta">${s.totalBilled === 0 ? 'Register courses to generate fees' : (s.balance === 0 ? 'Cleared in full ✓' : `Due ${escapeHtml(s.dueDate)}`)}</span>
                </div>
            </div>

            <div class="meter-card">
                <div class="meter-header">
                    <span>Verified Payment Progress &mdash; <strong>50% Clearance Threshold (${escapeHtml(formatKES(clr.requiredMinimum50))})</strong></span>
                    <span><strong>${paidPct}%</strong> Verified</span>
                </div>
                <div class="meter-track" style="position:relative;overflow:visible;">
                    <div style="width:100%;height:100%;border-radius:inherit;overflow:hidden;">
                        <div class="meter-fill" style="width:${paidPct}%"></div>
                    </div>
                    <span class="meter-threshold-mark" title="50% Financial Clearance Threshold"><span>50% min</span></span>
                </div>
            </div>

            <div class="data-card">
                <div class="data-card-header">
                    <h2 class="data-card-title">Itemized Semester Charges (${escapeHtml(s.semester)})</h2>
                    <a href="#academics" class="btn btn-secondary btn-sm">Manage Courses &rarr;</a>
                </div>
                <div class="table-wrap">
                    <table class="svu-table">
                        <thead>
                            <tr>
                                <th>Description</th>
                                <th>Category</th>
                                <th class="num">Amount (KES)</th>
                            </tr>
                        </thead>
                        <tbody>${chargeRows || '<tr><td colspan="3" class="text-center text-secondary">No fees billed yet &mdash; add your first course under Academics to generate your semester tuition and statutory fees.</td></tr>'}</tbody>
                    </table>
                </div>
            </div>

            <div class="data-card">
                <div class="data-card-header">
                    <h2 class="data-card-title">${icon('receipt', 18)} Payment History &amp; Receipts</h2>
                    <button type="button" class="btn btn-primary btn-sm" id="btnHistSubmitNew">${icon('plus', 14)} Submit Payment</button>
                </div>
                <div class="table-wrap">
                    <table class="svu-table">
                        <thead>
                            <tr>
                                <th>Receipt No.</th>
                                <th>Date</th>
                                <th>Channel &amp; Details</th>
                                <th>Transaction Ref</th>
                                <th>Status</th>
                                <th class="num">Amount (KES)</th>
                            </tr>
                        </thead>
                        <tbody>${paymentRows || '<tr><td colspan="6" class="text-center text-secondary">No fee transactions submitted yet. Click "Submit Payment" above after paying via M-Pesa, Bank or Card.</td></tr>'}</tbody>
                    </table>
                </div>
            </div>
        `;

        document.getElementById('btnBannerGoPay')?.addEventListener('click', () => this.switchTab('pay'));
        document.getElementById('btnHistSubmitNew')?.addEventListener('click', () => this.switchTab('pay'));
    }

    renderPayPage(container) {
        const s = this.summary;
        const clr = s.clearance || {};
        const methodCfg = PAYMENT_METHODS.find((m) => m.id === this.selectedMethod) || PAYMENT_METHODS[0];
        const fc = s.financeContacts || {
            phones: ['+254 700 100 320', '+254 711 200 450'],
            emails: ['finance@svu.ac.ke'],
            mpesaPaybill: '400222',
            bankName: 'KCB Bank Kenya — Nairobi Branch',
            bankAccountName: 'Savannah Valley University Fees Collection Account',
            bankAccountNo: '1104829510'
        };
        const today = new Date().toISOString().split('T')[0];

        if (this.lastReceipt) {
            const p = this.lastReceipt;
            container.innerHTML = `
                <div class="data-card" style="max-width:680px;margin:0 auto;padding:2rem;text-align:center;">
                    <div style="width:58px;height:58px;border-radius:50%;background:rgba(5,150,105,0.14);color:#047857;display:inline-flex;align-items:center;justify-content:center;margin-bottom:0.85rem;">
                        ${icon('check', 28)}
                    </div>
                    <h2 style="margin:0 0 0.35rem;font-family:var(--font-display);">Payment Submitted to Student Finance!</h2>
                    <p class="text-secondary" style="margin:0 0 1.25rem;">Your transaction details have been forwarded to the Finance Office for authentication and verification. Once verified, your balance will automatically reduce and clearance updates immediately.</p>
                    <div style="background:var(--color-surface);border:1px solid var(--color-border-light);border-radius:12px;padding:1rem 1.25rem;text-align:left;display:grid;grid-template-columns:1fr 1fr;gap:0.65rem;font-size:0.86rem;margin-bottom:1.25rem;">
                        <div><span class="text-muted">Receipt No.</span><br><strong>${escapeHtml(p.receiptNo)}</strong></div>
                        <div><span class="text-muted">Amount (KES)</span><br><strong>${escapeHtml(formatKES(p.amount))}</strong></div>
                        <div><span class="text-muted">Payment Channel</span><br><strong>${escapeHtml(p.method)}</strong></div>
                        <div><span class="text-muted">Transaction Ref</span><br><code><strong>${escapeHtml(p.reference)}</strong></code></div>
                        <div><span class="text-muted">Status</span><br><span class="pay-pill pay-pill-pending">Pending Verification</span></div>
                        <div><span class="text-muted">Payment Date</span><br><strong>${escapeHtml(p.date)}</strong></div>
                    </div>
                    <div style="display:flex;justify-content:center;gap:0.75rem;flex-wrap:wrap;">
                        <button type="button" class="btn btn-primary" id="btnBackToStatement">View Fee Statement &amp; Receipts</button>
                        <button type="button" class="btn btn-secondary" id="btnSubmitAnother">Submit Another Payment</button>
                    </div>
                </div>
            `;
            document.getElementById('btnBackToStatement')?.addEventListener('click', () => this.switchTab('overview'));
            document.getElementById('btnSubmitAnother')?.addEventListener('click', () => {
                this.lastReceipt = null;
                this.renderPayPage(container);
            });
            return;
        }

        const showPhone = this.selectedMethod === 'M-Pesa' || this.selectedMethod === 'Mobile Banking';
        const showBank = this.selectedMethod === 'Bank Deposit / EFT' || this.selectedMethod === 'Mobile Banking';

        container.innerHTML = `
            <div class="data-card" style="padding:1.5rem;">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:0.75rem;margin-bottom:1.15rem;">
                    <div>
                        <h2 class="data-card-title" style="font-size:1.25rem;">Submit Fee Payment Transaction</h2>
                        <p class="text-secondary" style="margin:0.2rem 0 0;font-size:0.86rem;">Choose your payment channel, enter the exact transaction code/slip reference, and send to Student Finance for verification.</p>
                    </div>
                    <div style="text-align:right;font-size:0.82rem;">
                        <div>Balance Due: <strong style="color:var(--color-primary);">${escapeHtml(formatKES(s.balance))}</strong></div>
                        ${clr.shortfallTo50 > 0 ? `<div style="color:#b45309;">50% Clearance Shortfall: <strong>${escapeHtml(formatKES(clr.shortfallTo50))}</strong></div>` : `<div style="color:#047857;"><strong>50% Clearance Met ✓</strong></div>`}
                    </div>
                </div>

                <label class="form-label" style="margin-bottom:0.5rem;">1. Select Payment Method</label>
                <div class="pay-methods-grid" role="radiogroup" aria-label="Payment method">
                    ${PAYMENT_METHODS.map((m) => `
                        <button type="button" class="pay-method-card ${m.id === this.selectedMethod ? 'active' : ''}" data-pay-method="${escapeHtml(m.id)}">
                            <span class="pay-method-icon">${icon(m.icon, 18)}</span>
                            <strong>${escapeHtml(m.short)}</strong>
                        </button>
                    `).join('')}
                </div>

                <div class="ws-info-note" style="margin:0.95rem 0 1.25rem;">
                    <strong>${escapeHtml(methodCfg.label)} Instructions:</strong> ${methodCfg.hint}
                    &nbsp;|&nbsp; Always quote Reg No. <strong>${escapeHtml(s.student?.studentId || '')}</strong>.
                    <br><small style="opacity:0.85;">Finance Desk: <strong>${escapeHtml((fc.phones || []).join(' / '))}</strong> &middot; <strong>${escapeHtml((fc.emails || []).join(' / '))}</strong></small>
                </div>

                <form id="studentPayForm" class="admin-form-grid">
                    <div class="form-group admin-col-span-2">
                        <label class="form-label" for="spAmount">2. Amount Paid (KES)</label>
                        <input type="number" id="spAmount" class="form-input" min="100" step="1" max="2000000" required value="${escapeHtml(String(clr.shortfallTo50 > 0 ? clr.shortfallTo50 : (s.balance > 0 ? s.balance : '')))}" placeholder="e.g. 161500">
                        <div class="pay-presets">
                            ${clr.shortfallTo50 > 0 ? `<button type="button" class="pay-preset-btn" data-preset="${clr.shortfallTo50}">50% Clearance Shortfall (${escapeHtml(formatKES(clr.shortfallTo50))})</button>` : ''}
                            ${s.balance > 0 ? `<button type="button" class="pay-preset-btn" data-preset="${s.balance}">Full Balance (${escapeHtml(formatKES(s.balance))})</button>` : ''}
                        </div>
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="spRef">${escapeHtml(methodCfg.refLabel)} *</label>
                        <input type="text" id="spRef" class="form-input" required minlength="4" placeholder="${escapeHtml(methodCfg.refPlaceholder)}" autocomplete="off">
                    </div>

                    <div class="form-group">
                        <label class="form-label" for="spDate">Payment Date *</label>
                        <input type="date" id="spDate" class="form-input" required value="${today}">
                    </div>

                    ${showPhone ? `
                        <div class="form-group">
                            <label class="form-label" for="spPhone">Phone Number Used</label>
                            <input type="tel" id="spPhone" class="form-input" placeholder="+254 7XX XXX XXX" value="${escapeHtml(s.student?.phone || '')}">
                        </div>
                    ` : ''}

                    ${showBank ? `
                        <div class="form-group">
                            <label class="form-label" for="spBank">Bank Name &amp; Branch</label>
                            <input type="text" id="spBank" class="form-input" placeholder="e.g. KCB Bank — Nairobi / Equity Bank">
                        </div>
                    ` : ''}

                    <div class="form-group">
                        <label class="form-label" for="spPayerName">Payer Full Name</label>
                        <input type="text" id="spPayerName" class="form-input" placeholder="Name on receipt / M-Pesa account" value="${escapeHtml(s.student?.name || '')}">
                    </div>

                    <div class="form-group admin-col-span-2">
                        <label class="form-label" for="spNotes">Additional Notes to Student Finance (Optional)</label>
                        <textarea id="spNotes" class="form-input" rows="2" placeholder="e.g. Paid via parent's M-Pesa line, or requesting temporary clearance under payment plan..."></textarea>
                    </div>

                    <div class="admin-col-span-2" style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap;padding-top:0.5rem;">
                        <button type="button" class="btn btn-secondary" id="btnCancelPayPage">&larr; Back to Statement</button>
                        <button type="submit" class="btn btn-primary" id="btnSendPaymentToFinance">
                            ${icon('check', 16)} Send Payment to Finance Office
                        </button>
                    </div>
                </form>
            </div>
        `;

        container.querySelectorAll('[data-pay-method]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.selectedMethod = btn.dataset.payMethod;
                this.renderPayPage(container);
            });
        });

        container.querySelectorAll('[data-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const inp = document.getElementById('spAmount');
                if (inp) inp.value = btn.dataset.preset;
            });
        });

        document.getElementById('btnCancelPayPage')?.addEventListener('click', () => this.switchTab('overview'));

        document.getElementById('studentPayForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('btnSendPaymentToFinance');
            const payload = {
                amount: Number(document.getElementById('spAmount').value),
                method: this.selectedMethod,
                reference: document.getElementById('spRef').value.trim(),
                paymentDate: document.getElementById('spDate').value,
                payerPhone: document.getElementById('spPhone')?.value.trim() || '',
                bankName: document.getElementById('spBank')?.value.trim() || '',
                payerName: document.getElementById('spPayerName')?.value.trim() || '',
                notes: document.getElementById('spNotes')?.value.trim() || ''
            };

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Sending to Finance...';
            }

            try {
                const res = await financeService.recordPayment(payload);
                if (res.success) {
                    showToast(res.message, 'success', 5000);
                    this.lastReceipt = res.payment;
                    const refreshed = await financeService.getSummary();
                    if (refreshed.success) this.summary = refreshed;
                    this.renderPayPage(container);
                } else {
                    showToast(res.error || 'Could not submit payment.', 'error', 5000);
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = `${icon('check', 16)} Send Payment to Finance Office`;
                    }
                }
            } catch (error) {
                showToast(error.message || 'Could not submit payment.', 'error', 5000);
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = `${icon('check', 16)} Send Payment to Finance Office`;
                }
            }
        });
    }

    destroy() {}
}

export default FinanceView;
