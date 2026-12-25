/* ===========================
   SCHOOL CREDENTIAL MAILER SERVICE
   Sends issued @svu.ac.ke usernames & passwords directly from Express via SMTP.
   Supports live configuration from the Admin Console (saved to .env).
   =========================== */

const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const {
    getIntakeDetails,
    getOrientationWeekDates
} = require('../utils/admissions');
const {
    generateAdmissionLetterPdf,
    generateFeeStructurePdf,
    generateOrientationProgramPdf,
    generateAcademicCalendarPdf
} = require('../utils/pdf-generator');

const ENV_FILE = path.join(__dirname, '..', '..', '.env');
const SEAL_SVG_FILE = path.join(__dirname, '..', '..', 'client', 'assets', 'images', 'svu-seal.svg');
let cachedSealSvg = '';
try {
    if (fs.existsSync(SEAL_SVG_FILE)) {
        cachedSealSvg = fs.readFileSync(SEAL_SVG_FILE, 'utf8');
    }
} catch {
    cachedSealSvg = '';
}

function isMailerConfigured() {
    return Boolean(
        process.env.SMTP_HOST &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS
    );
}

function getMailerConfigSummary() {
    return {
        configured: isMailerConfigured(),
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: Number(process.env.SMTP_PORT) || 587,
        user: process.env.SMTP_USER || '',
        from: process.env.SMTP_FROM || 'Savannah Valley University <admissions@svu.ac.ke>'
    };
}

function createTransporter(override = null) {
    const host = override?.host || process.env.SMTP_HOST;
    const port = Number(override?.port || process.env.SMTP_PORT) || 587;
    const user = override?.user || process.env.SMTP_USER;
    const pass = override?.pass || process.env.SMTP_PASS;

    return nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass }
    });
}

async function verifyMailerConnection(override = null) {
    const transporter = createTransporter(override);
    await transporter.verify();
    return true;
}

function formatEnvValue(value) {
    const str = String(value ?? '').replace(/[\r\n]/g, '').trim();
    if (/[ #"]/.test(str)) {
        return `"${str.replace(/"/g, '\\"')}"`;
    }
    return str;
}

function saveMailerConfig({ host, port, user, pass, from }) {
    const cleanHost = String(host || 'smtp.gmail.com').trim();
    const cleanPort = String(Number(port) || 587);
    const cleanUser = String(user || '').trim();
    const cleanPass = pass !== undefined && String(pass).length > 0
        ? String(pass).replace(/\s+/g, '')
        : (process.env.SMTP_PASS || '');
    const cleanFrom = String(from || `Savannah Valley University <${cleanUser}>`).trim();

    let lines = [];
    if (fs.existsSync(ENV_FILE)) {
        lines = fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/);
    }

    const updates = {
        SMTP_HOST: cleanHost,
        SMTP_PORT: cleanPort,
        SMTP_USER: cleanUser,
        SMTP_PASS: cleanPass,
        SMTP_FROM: cleanFrom
    };

    const seen = new Set();
    const nextLines = lines.map((line) => {
        const match = line.match(/^\s*([A-Z0-9_]+)\s*=/);
        if (match && Object.prototype.hasOwnProperty.call(updates, match[1])) {
            const key = match[1];
            seen.add(key);
            return `${key}=${formatEnvValue(updates[key])}`;
        }
        return line;
    });

    // Remove trailing empty line before appending missing keys cleanly
    while (nextLines.length > 0 && nextLines[nextLines.length - 1] === '') {
        nextLines.pop();
    }

    for (const [key, val] of Object.entries(updates)) {
        if (!seen.has(key)) {
            nextLines.push(`${key}=${formatEnvValue(val)}`);
        }
    }

    fs.writeFileSync(ENV_FILE, `${nextLines.join('\n')}\n`, 'utf8');

    // Apply immediately in memory (no server restart needed)
    process.env.SMTP_HOST = cleanHost;
    process.env.SMTP_PORT = cleanPort;
    process.env.SMTP_USER = cleanUser;
    process.env.SMTP_PASS = cleanPass;
    process.env.SMTP_FROM = cleanFrom;

    return getMailerConfigSummary();
}

function escapeHtml(val) {
    return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function buildCredentialEmail({
    fullName,
    role,
    personalEmail,
    schoolEmail,
    issuedPassword,
    studentId = '',
    referenceNo = '',
    assignedCourses = []
}) {
    const portalUrl = process.env.PORTAL_URL || `http://localhost:${process.env.PORT || 8000}/#portal`;
    const roleTitleMap = {
        faculty: 'Faculty Member',
        staff: 'University Staff',
        student: 'Student'
    };
    const roleTitle = roleTitleMap[role] || 'Student';
    const idLabel = role === 'student' ? 'Registration Number' : (role === 'faculty' ? 'Faculty / Staff Number' : 'Staff ID Number');
    const usesSvPattern = (role === 'student' || role === 'faculty') && /^\d{10}$/.test(String(studentId || '').trim());
    const courseLines = Array.isArray(assignedCourses) && assignedCourses.length > 0
        ? [
            '',
            'Assigned Classes for This Semester:',
            ...assignedCourses.map((c) => `  • ${c.code} — ${c.title} (${(c.days || []).join(', ')} ${c.startTime || ''}–${c.endTime || ''}, ${c.room || 'TBA'})`)
        ]
        : [];
    const subject = `Your Savannah Valley University Portal Login Credentials (${schoolEmail})`;

    const lines = [
        `Dear ${fullName},`,
        '',
        role === 'faculty'
            ? `The Office of the Registrar & ICT Services have provisioned your official Savannah Valley University Faculty Portal account${referenceNo ? ` (${referenceNo})` : ''}.`
            : `ICT & Digital Services has provisioned your official Savannah Valley University portal account${referenceNo ? ` (${referenceNo})` : ''}.`,
        '',
        'Below are your official university login credentials:',
        `  University Email / Username: ${schoolEmail}`,
        `  Temporary Password:          ${issuedPassword}`
    ];

    if (studentId) {
        lines.push(`  ${idLabel}:        ${studentId}`);
    }

    lines.push(
        ...courseLines,
        '',
        `  Portal Login URL:            ${portalUrl}`,
        '',
        'Please sign in with your @svu.ac.ke university email address and change your password after signing in.',
        '',
        'Regards,',
        role === 'faculty' ? 'Office of the Registrar & ICT Services' : 'ICT & Digital Services',
        'Savannah Valley University',
        'Powered by EduSphere'
    );

    const text = lines.join('\n');

    const assignedHtml = Array.isArray(assignedCourses) && assignedCourses.length > 0
        ? `
            <div style="background:#eef2fa;border:1px solid #cbd5e1;border-radius:8px;padding:12px 16px;margin-bottom:16px;">
                <div style="font-size:12px;font-weight:bold;text-transform:uppercase;color:#1e3a8a;margin-bottom:6px;">Assigned Classes This Semester</div>
                <ul style="margin:0;padding-left:18px;font-size:13px;color:#0f1b3d;">
                    ${assignedCourses.map((c) => `<li><strong>${escapeHtml(c.code)}</strong> — ${escapeHtml(c.title)} <span style="color:#475569;">(${escapeHtml((c.days || []).join(', '))} ${escapeHtml(c.startTime || '')}&ndash;${escapeHtml(c.endTime || '')}, ${escapeHtml(c.room || 'TBA')})</span></li>`).join('')}
                </ul>
            </div>
        `
        : '';

    const html = `
        <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#0f1b3d;">
            <div style="background:linear-gradient(135deg,#0f1b3d 0%,#1e3a8a 100%);color:#ffffff;padding:22px 26px;">
                <div style="font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:#fde68a;font-weight:bold;">Savannah Valley University</div>
                <h2 style="margin:6px 0 0;font-size:20px;">Your ${escapeHtml(roleTitle)} Account is Ready</h2>
            </div>
            <div style="padding:24px 26px;font-size:14px;line-height:1.6;">
                <p style="margin:0 0 12px;">Dear <strong>${escapeHtml(fullName)}</strong>,</p>
                <p style="margin:0 0 16px;">Your ${escapeHtml(roleTitle)} account${referenceNo ? ` (<strong>${escapeHtml(referenceNo)}</strong>)` : ''} is active. Use the official university credentials below to sign in:</p>
                <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #f59e0b;border-radius:8px;padding:14px 16px;margin-bottom:16px;">
                    <div style="margin-bottom:6px;"><strong>University Email (Username):</strong> <code style="color:#1e3a8a;font-size:14px;">${escapeHtml(schoolEmail)}</code></div>
                    <div style="margin-bottom:${studentId ? '6px' : '0'};"><strong>Default Password:</strong> <code style="color:#1e3a8a;font-size:14px;">${escapeHtml(issuedPassword)}</code></div>
                    ${studentId ? `<div><strong>${escapeHtml(idLabel)}:</strong> ${escapeHtml(studentId)}</div>` : ''}
                </div>
                ${assignedHtml}
                <p style="margin:0 0 14px;font-size:13px;color:#475569;">
                    Please sign in with your <strong>@svu.ac.ke</strong> university email and change your password after signing in.
                </p>
                <a href="${escapeHtml(portalUrl)}" style="display:inline-block;background:#f59e0b;color:#0f1b3d;text-decoration:none;font-weight:bold;padding:10px 20px;border-radius:8px;">Sign In to ${role === 'faculty' ? 'Faculty Portal' : 'Campus Portal'}</a>
                <p style="margin:20px 0 0;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">
                    Office of the Registrar &amp; ICT Services &middot; Savannah Valley University &middot; Powered by EduSphere
                </p>
            </div>
        </div>
    `;

    return {
        to: personalEmail,
        subject,
        text,
        html
    };
}

function buildAdmissionOfferEmail(reg = {}, feeStructure = null, allFeeStructures = [], extras = {}) {
    const isStudent = reg.role === 'student';
    const roleTitleMap = { faculty: 'Faculty Member', staff: 'University Staff', student: 'Student' };
    const roleTitle = roleTitleMap[reg.role] || 'Student';
    const regNo = reg.studentId || (isStudent ? 'Pending Assignment' : (reg.referenceNo || ''));
    const refNo = reg.referenceNo || 'SVU-REG-2026';
    const intakeInfo = isStudent ? getIntakeDetails(reg.intake || '', reg.program || '') : null;
    const orientationWeek = intakeInfo ? getOrientationWeekDates(intakeInfo) : null;
    const orientation = extras?.orientation || null;
    const calendar = extras?.calendar || null;
    const liveFee = feeStructure || reg.feeStructure || null;
    const hasFeeDoc = isStudent && liveFee && Number(liveFee.totalPerSemester) > 0;
    const hasOriDoc = isStudent && orientation && Array.isArray(orientation.days) && orientation.days.length === 5;
    const hasCalDoc = isStudent && calendar && Array.isArray(calendar.events) && calendar.events.length > 0;
    const unitNote = hasFeeDoc && Number(liveFee.ratePerUnit) > 0
        ? ` (${Number(liveFee.unitsPerSemester) || 15} units @ KES ${Math.round(Number(liveFee.ratePerUnit)).toLocaleString('en-KE')}/unit + statutory fees)`
        : '';
    const feeSummaryText = hasFeeDoc
        ? `KES ${Math.round(Number(liveFee.totalPerSemester)).toLocaleString('en-KE')} per semester${unitNote} — Issued by the Office of the Finance Director (attached)`
        : 'To be advised (Office of the Finance Director: +254 700 100 320 / finance@svu.ac.ke)';
    const subject = isStudent
        ? `Offer of Provisional Admission — Savannah Valley University (Reg No: ${regNo})`
        : `Appointment & Application Approval — Savannah Valley University (${regNo})`;

    const lines = [
        `Dear ${reg.fullName || 'Applicant'},`,
        '',
        isStudent
            ? `Congratulations! The Office of the Registrar is pleased to inform you that you have been offered provisional admission to Savannah Valley University to pursue ${reg.program || 'your selected programme'} (${intakeInfo.intakeLabel}).`
            : `The Office of the Registrar is pleased to inform you that your ${roleTitle} application (${reg.department || 'Savannah Valley University'}) has been approved.`,
        '',
        `  ${isStudent ? 'Student Registration Number' : 'Staff ID Number'}: ${regNo}`,
        `  Application Reference:       ${refNo}`,
        ...(isStudent ? [
            `  Intake Semester:             ${intakeInfo.intakeLabel}`,
            `  Orientation Week (Mon–Fri):  ${orientationWeek.rangeLabel}`,
            `  Reporting Date:              ${intakeInfo.reportingDate}`,
            `  Semester Fees:               ${feeSummaryText}`,
            `  Student Finance Contacts:    Tel: +254 700 100 320 / +254 711 200 450 | Email: finance@svu.ac.ke`,
            '',
            'Attached Official Admission Pack (PDF Documents):',
            '  1. Offer of Provisional Admission Letter (PDF — Office of the Registrar)',
            ...(hasFeeDoc ? ['  2. Official School & All-Schools Fee Structure (PDF — Office of the Finance Director)'] : []),
            ...(hasOriDoc ? ['  3. New Students’ 5-Day Orientation Program (PDF — Mon–Fri before reporting)'] : []),
            ...(hasCalDoc ? [`  4. ${calendar.academicYear || '2026/2027'} Full-Year Trimester Academic Calendar (PDF — Sept to Aug)`] : []),
            '',
            'Please download, print, and retain these PDF documents for Orientation Week and Official Reporting.'
        ] : []),
        '',
        'Your portal login credentials will be sent to your personal email address shortly.',
        '',
        'Yours sincerely,',
        'University Registrar',
        'Office of the University Registrar',
        'Savannah Valley University',
        'registrar@svu.ac.ke'
    ];

    const packItemsHtml = [
        '<li><strong>Offer of Provisional Admission Letter (PDF)</strong> &mdash; Office of the Registrar</li>',
        ...(hasFeeDoc ? ['<li><strong>Official School &amp; All-Schools Fee Structure (PDF)</strong> &mdash; <em>Office of the Finance Director</em></li>'] : []),
        ...(hasOriDoc ? [`<li><strong>5-Day Orientation Program (PDF &middot; ${escapeHtml(orientationWeek.rangeLabel)})</strong> &mdash; Office of the Registrar</li>`] : []),
        ...(hasCalDoc ? [`<li><strong>${escapeHtml(calendar.academicYear || '2026/2027')} Full-Year Trimester Academic Calendar (PDF &middot; Sept &ndash; Aug)</strong> &mdash; Office of the Registrar</li>`] : [])
    ].join('');

    const text = lines.join('\n');
    const html = `
        <div style="font-family:Montserrat,Arial,sans-serif;max-width:580px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#0f1b3d;">
            <div style="background:linear-gradient(135deg,#0f1b3d 0%,#1e3a8a 100%);color:#ffffff;padding:22px 26px;">
                <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#fde68a;font-weight:700;">Office of the Registrar &amp; Admissions</div>
                <h2 style="margin:6px 0 0;font-size:19px;">${isStudent ? 'Offer of Provisional Admission' : 'Application Approved'}</h2>
            </div>
            <div style="padding:24px 26px;font-size:14px;line-height:1.6;">
                <p style="margin:0 0 12px;">Dear <strong>${escapeHtml(reg.fullName || 'Applicant')}</strong>,</p>
                <p style="margin:0 0 16px;">${isStudent
                    ? `We are pleased to offer you provisional admission to <strong>Savannah Valley University</strong> for <strong>${escapeHtml(reg.program || 'your selected programme')}</strong> (<strong>${escapeHtml(intakeInfo.intakeLabel)}</strong>). Your complete official admission pack is attached to this email.`
                    : `Your <strong>${escapeHtml(roleTitle)}</strong> application (${escapeHtml(reg.department || 'Savannah Valley University')}) has been approved.`}</p>
                <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #f59e0b;border-radius:8px;padding:13px 16px;margin-bottom:16px;">
                    <div><strong>${isStudent ? 'Student Registration Number' : 'Staff ID Number'}:</strong> <code style="color:#1e3a8a;font-size:15px;font-weight:800;">${escapeHtml(regNo)}</code></div>
                    <div style="margin-top:4px;font-size:12px;color:#475569;">Application Ref: ${escapeHtml(reg.referenceNo || regNo)}</div>
                    ${isStudent ? `<div style="margin-top:4px;font-size:12px;color:#475569;">Orientation Week (Mon&ndash;Fri): <strong>${escapeHtml(orientationWeek.rangeLabel)}</strong></div>` : ''}
                    ${isStudent ? `<div style="margin-top:4px;font-size:12px;color:#475569;">Reporting Date: <strong>${escapeHtml(intakeInfo.reportingDate)}</strong></div>` : ''}
                    ${isStudent ? `<div style="margin-top:4px;font-size:12px;color:#475569;">Semester Fees: <strong>${escapeHtml(feeSummaryText)}</strong></div>` : ''}
                </div>
                ${isStudent ? `
                <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:12px 16px;margin-bottom:16px;font-size:12.5px;">
                    <div style="font-weight:800;color:#0f1b3d;margin-bottom:5px;text-transform:uppercase;font-size:11px;letter-spacing:0.06em;">Attached Official Admission Pack (PDF Documents)</div>
                    <ul style="margin:0;padding-left:18px;line-height:1.65;color:#1e293b;">${packItemsHtml}</ul>
                </div>` : ''}
                <p style="margin:0 0 12px;font-size:13px;color:#334155;">
                    Your portal login credentials will be sent to your personal email address shortly.
                </p>
                <p style="margin:18px 0 0;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">
                    Office of the University Registrar<br>
                    Savannah Valley University &middot; registrar@svu.ac.ke
                </p>
            </div>
        </div>
    `;

    return {
        to: reg.personalEmail,
        subject,
        text,
        html
    };
}

async function sendAdmissionOfferEmail(reg = {}, feeStructure = null, allFeeStructures = [], extras = {}) {
    const liveFee = feeStructure || reg.feeStructure || null;
    const orientation = extras?.orientation || null;
    const calendar = extras?.calendar || null;
    const email = buildAdmissionOfferEmail(reg, liveFee, allFeeStructures, { orientation, calendar });

    if (!isMailerConfigured()) {
        return {
            sent: false,
            mode: 'not_configured',
            reason: 'System email (SMTP) is not connected yet. ICT can connect it under Account Provisioning.',
            email
        };
    }

    try {
        const transporter = createTransporter();
        const senderAddr = process.env.SMTP_USER;
        const mailOptions = {
            from: `"Office of the Registrar — SVU" <${senderAddr}>`,
            replyTo: 'registrar@svu.ac.ke',
            to: email.to,
            subject: email.subject,
            text: email.text,
            html: email.html
        };

        if (reg.role === 'student') {
            const docId = reg.studentId || reg.referenceNo || 'Offer';
            const letterPdf = generateAdmissionLetterPdf(reg, { feeStructure: liveFee });
            const attachments = [{
                filename: `SVU-Admission-Letter-${docId}.pdf`,
                content: letterPdf,
                contentType: 'application/pdf'
            }];

            if (liveFee && Number(liveFee.totalPerSemester) > 0) {
                const feePdf = generateFeeStructurePdf(liveFee, reg, { allFeeStructures });
                attachments.push({
                    filename: `SVU-Fee-Structure-${docId}.pdf`,
                    content: feePdf,
                    contentType: 'application/pdf'
                });
            }

            if (orientation && Array.isArray(orientation.days) && orientation.days.length === 5) {
                const oriPdf = generateOrientationProgramPdf(orientation, reg);
                attachments.push({
                    filename: `SVU-Orientation-Program-${docId}.pdf`,
                    content: oriPdf,
                    contentType: 'application/pdf'
                });
            }

            if (calendar && Array.isArray(calendar.events) && calendar.events.length > 0) {
                const yearSlug = String(calendar.academicYear || '2026-2027').replace(/[^\w-]+/g, '-');
                const calPdf = generateAcademicCalendarPdf(calendar);
                attachments.push({
                    filename: `SVU-Academic-Calendar-${yearSlug}.pdf`,
                    content: calPdf,
                    contentType: 'application/pdf'
                });
            }

            mailOptions.attachments = attachments;
        }

        const info = await transporter.sendMail(mailOptions);
        return { sent: true, mode: 'smtp', messageId: info.messageId, email };
    } catch (error) {
        return { sent: false, mode: 'failed', reason: error.message || 'SMTP delivery failed', email };
    }
}

async function sendCredentialEmail(payload) {
    const email = buildCredentialEmail(payload);

    if (!isMailerConfigured()) {
        return {
            sent: false,
            mode: 'not_configured',
            reason: 'System email is not connected yet. Click "Configure System Email" to connect your sender account.',
            email
        };
    }

    try {
        const transporter = createTransporter();
        const senderAddr = process.env.SMTP_USER;
        const mailOptions = {
            from: `"ICT & Digital Services — SVU" <${senderAddr}>`,
            replyTo: 'itsupport@svu.ac.ke',
            to: email.to,
            subject: email.subject,
            text: email.text,
            html: email.html
        };

        const info = await transporter.sendMail(mailOptions);

        return {
            sent: true,
            mode: 'smtp',
            messageId: info.messageId,
            email
        };
    } catch (error) {
        return {
            sent: false,
            mode: 'failed',
            reason: error.message || 'SMTP delivery failed',
            email
        };
    }
}

/* ===========================
   CROSS-DEPARTMENT EMAIL SENDERS (Finance, Registrar, ICT)
   =========================== */

async function sendFeeBalanceEmail({ recipientEmail, student = {}, feeSummary = {}, pdfBuffer = null, financeNote = '' }) {
    const cleanTo = String(recipientEmail || '').trim().toLowerCase();
    if (!cleanTo) {
        return { sent: false, mode: 'no_recipient', reason: 'No registered personal email found for this student.' };
    }
    const fmt = (amt) => `KES ${Math.round(Number(amt) || 0).toLocaleString('en-KE')}`;
    const regNo = student.studentId || 'SVU-STUDENT';
    const semester = feeSummary.semester || 'Fall 2026';
    const totalBilled = Number(feeSummary.totalBilled) || 0;
    const totalPaid = Number(feeSummary.totalPaid) || 0;
    const balance = Number(feeSummary.balance ?? Math.max(0, totalBilled - totalPaid));
    const clr = feeSummary.clearance || {};
    const clrText = clr.isHold ? 'FINANCIAL HOLD' : (clr.canRegister ? 'CLEARED FOR REGISTRATION' : `PENDING (${clr.verifiedPercent || 0}% verified — 50% minimum required)`);
    const subject = `Official Fee Balance Statement (${semester}) — Reg No: ${regNo}`;

    const text = [
        `Dear ${student.name || 'Student'},`,
        '',
        `Please find attached your official Fee Balance Breakdown PDF Statement from the Office of the Finance Director for ${semester}.`,
        '',
        `  Registration Number: ${regNo}`,
        `  Total Billed:        ${fmt(totalBilled)}`,
        `  Verified Paid:       ${fmt(totalPaid)}`,
        `  Remaining Balance:   ${fmt(balance)}`,
        `  Clearance Status:    ${clrText}`,
        ...(financeNote ? ['', `Note from Student Finance: ${financeNote}`] : []),
        '',
        'Payment Channels (quote your Registration Number):',
        `  M-Pesa Paybill: 400222 | Account: ${regNo}`,
        '  Bank Deposit / EFT: KCB Bank Kenya (Nairobi) | A/C: 1104829510',
        '',
        'Office of the Finance Director',
        'Savannah Valley University | finance@svu.ac.ke | +254 700 100 320'
    ].join('\n');

    const html = `
        <div style="font-family:Montserrat,Arial,sans-serif;max-width:580px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#0f1b3d;">
            <div style="background:linear-gradient(135deg,#0f1b3d 0%,#1e3a8a 100%);color:#ffffff;padding:22px 26px;">
                <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#fde68a;font-weight:700;">Office of the Finance Director</div>
                <h2 style="margin:6px 0 0;font-size:19px;">Official Fee Balance Statement</h2>
            </div>
            <div style="padding:24px 26px;font-size:14px;line-height:1.6;">
                <p style="margin:0 0 12px;">Dear <strong>${escapeHtml(student.name || 'Student')}</strong>,</p>
                <p style="margin:0 0 16px;">Your official <strong>Fee Balance Breakdown PDF Statement</strong> for <strong>${escapeHtml(semester)}</strong> is attached to this email.</p>
                <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #f59e0b;border-radius:8px;padding:14px 16px;margin-bottom:16px;font-size:13px;">
                    <div><strong>Registration Number:</strong> <code style="color:#1e3a8a;">${escapeHtml(regNo)}</code></div>
                    <div style="margin-top:4px;"><strong>Total Billed:</strong> ${escapeHtml(fmt(totalBilled))}</div>
                    <div style="margin-top:4px;"><strong>Verified Paid:</strong> <span style="color:#065f46;font-weight:700;">${escapeHtml(fmt(totalPaid))}</span></div>
                    <div style="margin-top:4px;"><strong>Balance Due:</strong> <span style="color:${balance > 0 ? '#991b1b' : '#065f46'};font-weight:800;">${escapeHtml(fmt(balance))}</span></div>
                    <div style="margin-top:4px;"><strong>Clearance Status:</strong> ${escapeHtml(clrText)}</div>
                </div>
                ${financeNote ? `<p style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 14px;font-size:12.5px;margin:0 0 14px;"><strong>Message from Student Finance:</strong> ${escapeHtml(financeNote)}</p>` : ''}
                <p style="font-size:12.5px;color:#334155;margin:0 0 8px;">
                    <strong>M-Pesa Paybill:</strong> <code>400222</code> (Account: <strong>${escapeHtml(regNo)}</strong>)<br>
                    <strong>Bank / EFT:</strong> KCB Bank Kenya (Nairobi) &middot; A/C: <code>1104829510</code>
                </p>
                <p style="margin:18px 0 0;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">
                    Office of the Finance Director &middot; Savannah Valley University<br>
                    +254 700 100 320 / +254 711 200 450 &middot; finance@svu.ac.ke
                </p>
            </div>
        </div>
    `;

    if (!isMailerConfigured()) {
        return {
            sent: false,
            mode: 'not_configured',
            reason: 'System email (SMTP) is not connected yet. ICT can connect it under Account Provisioning.',
            email: { to: cleanTo, subject, text, html }
        };
    }

    try {
        const transporter = createTransporter();
        const mailOptions = {
            from: `"Office of the Finance Director — SVU" <${process.env.SMTP_USER}>`,
            replyTo: 'finance@svu.ac.ke',
            to: cleanTo,
            subject,
            text,
            html,
            attachments: pdfBuffer ? [{
                filename: `SVU-Fee-Balance-${regNo}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf'
            }] : []
        };
        const info = await transporter.sendMail(mailOptions);
        return { sent: true, mode: 'smtp', messageId: info.messageId, to: cleanTo };
    } catch (error) {
        return { sent: false, mode: 'failed', reason: error.message || 'SMTP delivery failed', to: cleanTo };
    }
}

async function sendOfficialTranscriptEmail({ recipientEmail, student = {}, transcriptData = {}, pdfBuffer = null, registrarNote = '' }) {
    const cleanTo = String(recipientEmail || '').trim().toLowerCase();
    if (!cleanTo) {
        return { sent: false, mode: 'no_recipient', reason: 'No registered personal email found for this student.' };
    }
    const regNo = student.studentId || 'SVU-STUDENT';
    const cgpa = Number(transcriptData.cgpa || 0).toFixed(2);
    const totalCredits = Number(transcriptData.totalCredits || 0);
    const standing = transcriptData.standing || 'Good Standing';
    const verificationCode = transcriptData.verificationCode || '';
    const subject = `Official Academic Transcript (Signed & Sealed) — Reg No: ${regNo}`;

    const text = [
        `Dear ${student.name || 'Student'},`,
        '',
        'In response to your request, the Office of the Registrar has issued your Official Academic Transcript (signed, sealed, and stamped) as a PDF attachment to this email.',
        '',
        `  Registration Number: ${regNo}`,
        `  Programme:           ${student.program || 'Degree Programme'}`,
        `  Cumulative GPA:      ${cgpa} / 4.00`,
        `  Total Credits:       ${totalCredits}`,
        `  Academic Standing:   ${standing}`,
        `  Verification Code:   ${verificationCode}`,
        ...(registrarNote ? ['', `Note from the Office of the Registrar: ${registrarNote}`] : []),
        '',
        'Please retain this official PDF safely. For institutional verification, quote the Verification Code above.',
        '',
        'University Registrar',
        'Office of the University Registrar',
        'Savannah Valley University | registrar@svu.ac.ke | +254 700 100 300'
    ].join('\n');

    const html = `
        <div style="font-family:Montserrat,Arial,sans-serif;max-width:580px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#0f1b3d;">
            <div style="background:linear-gradient(135deg,#0f1b3d 0%,#1e3a8a 100%);color:#ffffff;padding:22px 26px;">
                <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#fde68a;font-weight:700;">Office of the Registrar &amp; Academic Affairs</div>
                <h2 style="margin:6px 0 0;font-size:19px;">Official Academic Transcript Issued</h2>
            </div>
            <div style="padding:24px 26px;font-size:14px;line-height:1.6;">
                <p style="margin:0 0 12px;">Dear <strong>${escapeHtml(student.name || 'Student')}</strong>,</p>
                <p style="margin:0 0 16px;">Your <strong>Official Academic Transcript (PDF)</strong> bearing the Savannah Valley University crest, Registrar signature, and official dated stamp is attached.</p>
                <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #f59e0b;border-radius:8px;padding:14px 16px;margin-bottom:16px;font-size:13px;">
                    <div><strong>Registration Number:</strong> <code style="color:#1e3a8a;">${escapeHtml(regNo)}</code></div>
                    <div style="margin-top:4px;"><strong>Programme:</strong> ${escapeHtml(student.program || '')}</div>
                    <div style="margin-top:4px;"><strong>Cumulative GPA (4.0 Scale):</strong> <strong>${escapeHtml(cgpa)} / 4.00</strong></div>
                    <div style="margin-top:4px;"><strong>Total Credits Earned:</strong> ${escapeHtml(String(totalCredits))}</div>
                    <div style="margin-top:4px;"><strong>Academic Standing:</strong> ${escapeHtml(standing)}</div>
                    <div style="margin-top:4px;"><strong>Verification Code:</strong> <code>${escapeHtml(verificationCode)}</code></div>
                </div>
                ${registrarNote ? `<p style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 14px;font-size:12.5px;margin:0 0 14px;"><strong>Note from the Registrar:</strong> ${escapeHtml(registrarNote)}</p>` : ''}
                <p style="margin:18px 0 0;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">
                    Office of the University Registrar<br>
                    Savannah Valley University &middot; registrar@svu.ac.ke &middot; +254 700 100 300
                </p>
            </div>
        </div>
    `;

    if (!isMailerConfigured()) {
        return {
            sent: false,
            mode: 'not_configured',
            reason: 'System email (SMTP) is not connected yet. ICT can connect it under Account Provisioning.',
            email: { to: cleanTo, subject, text, html }
        };
    }

    try {
        const transporter = createTransporter();
        const mailOptions = {
            from: `"Office of the University Registrar — SVU" <${process.env.SMTP_USER}>`,
            replyTo: 'registrar@svu.ac.ke',
            to: cleanTo,
            subject,
            text,
            html,
            attachments: pdfBuffer ? [{
                filename: `SVU-Official-Transcript-${regNo}.pdf`,
                content: pdfBuffer,
                contentType: 'application/pdf'
            }] : []
        };
        const info = await transporter.sendMail(mailOptions);
        return { sent: true, mode: 'smtp', messageId: info.messageId, to: cleanTo };
    } catch (error) {
        return { sent: false, mode: 'failed', reason: error.message || 'SMTP delivery failed', to: cleanTo };
    }
}

async function sendPasswordResetCredentialsEmail({ recipientEmail, fullName = 'Portal User', role = 'student', schoolEmail = '', newPassword = '', studentId = '', resetBy = 'ICT & Digital Services', note = '' }) {
    const cleanTo = String(recipientEmail || '').trim().toLowerCase();
    if (!cleanTo) {
        return { sent: false, mode: 'no_recipient', reason: 'No registered personal email found for this account.' };
    }
    const portalUrl = process.env.PORTAL_URL || `http://localhost:${process.env.PORT || 8000}/#portal`;
    const subject = `Your SVU Portal Password Has Been Reset (${schoolEmail})`;

    const text = [
        `Dear ${fullName},`,
        '',
        `ICT & Digital Services has reset your Savannah Valley University portal password (processed by ${resetBy}).`,
        '',
        `  University Email / Username: ${schoolEmail}`,
        `  New Temporary Password:      ${newPassword}`,
        ...(studentId ? [`  ${role === 'student' ? 'Registration Number' : 'Staff ID'}:          ${studentId}`] : []),
        `  Portal Login URL:            ${portalUrl}`,
        ...(note ? ['', `ICT Note: ${note}`] : []),
        '',
        'All previous active sessions have been signed out for security. Always sign in using your @svu.ac.ke email address.',
        '',
        'ICT & Digital Services',
        'Savannah Valley University | itsupport@svu.ac.ke | +254 700 100 360'
    ].join('\n');

    const html = `
        <div style="font-family:Montserrat,Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#0f1b3d;">
            <div style="background:linear-gradient(135deg,#0f1b3d 0%,#1e3a8a 100%);color:#ffffff;padding:22px 26px;">
                <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#fde68a;font-weight:700;">ICT &amp; Digital Services</div>
                <h2 style="margin:6px 0 0;font-size:19px;">Portal Password Reset Completed</h2>
            </div>
            <div style="padding:24px 26px;font-size:14px;line-height:1.6;">
                <p style="margin:0 0 12px;">Dear <strong>${escapeHtml(fullName)}</strong>,</p>
                <p style="margin:0 0 16px;">Your Savannah Valley University portal password has been reset. Use the updated credentials below to sign back in:</p>
                <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #f59e0b;border-radius:8px;padding:14px 16px;margin-bottom:16px;">
                    <div style="margin-bottom:6px;"><strong>University Email (Username):</strong> <code style="color:#1e3a8a;font-size:14px;">${escapeHtml(schoolEmail)}</code></div>
                    <div style="margin-bottom:${studentId ? '6px' : '0'};"><strong>New Temporary Password:</strong> <code style="color:#1e3a8a;font-size:14px;">${escapeHtml(newPassword)}</code></div>
                    ${studentId ? `<div><strong>${role === 'student' ? 'Registration Number' : 'Staff ID'}:</strong> ${escapeHtml(studentId)}</div>` : ''}
                </div>
                ${note ? `<p style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 14px;font-size:12.5px;margin:0 0 14px;"><strong>Note from ICT:</strong> ${escapeHtml(note)}</p>` : ''}
                <p style="margin:0 0 14px;font-size:12.5px;color:#475569;">For security, all prior active sessions were signed out. Sign in with your <strong>@svu.ac.ke</strong> email above — not your personal email.</p>
                <a href="${escapeHtml(portalUrl)}" style="display:inline-block;background:#f59e0b;color:#0f1b3d;text-decoration:none;font-weight:bold;padding:10px 20px;border-radius:8px;">Sign In to Campus Portal</a>
                <p style="margin:20px 0 0;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">
                    ICT &amp; Digital Services &middot; Savannah Valley University &middot; itsupport@svu.ac.ke
                </p>
            </div>
        </div>
    `;

    if (!isMailerConfigured()) {
        return {
            sent: false,
            mode: 'not_configured',
            reason: 'System email (SMTP) is not connected yet.',
            email: { to: cleanTo, subject, text, html }
        };
    }

    try {
        const transporter = createTransporter();
        const info = await transporter.sendMail({
            from: `"ICT & Digital Services — SVU" <${process.env.SMTP_USER}>`,
            replyTo: 'itsupport@svu.ac.ke',
            to: cleanTo,
            subject,
            text,
            html
        });
        return { sent: true, mode: 'smtp', messageId: info.messageId, to: cleanTo };
    } catch (error) {
        return { sent: false, mode: 'failed', reason: error.message || 'SMTP delivery failed', to: cleanTo };
    }
}

async function sendClassMessageEmail({
    to,
    studentName = 'Student',
    lecturerName = 'Lecturer',
    lecturerStaffNumber = '',
    courseCode = '',
    courseTitle = '',
    targetType = 'class',
    subject = '',
    body = ''
}) {
    const cleanTo = String(to || '').trim().toLowerCase();
    if (!cleanTo || !isMailerConfigured()) {
        return { sent: false, mode: 'not_configured' };
    }
    const label = targetType === 'direct' ? 'Personal Message from Your Lecturer' : 'Class Announcement';
    const fullSubject = `[${courseCode}] ${subject}`;
    const portalUrl = process.env.PORTAL_URL || `http://localhost:${process.env.PORT || 8000}/#portal`;
    const text = [
        `Dear ${studentName},`,
        '',
        `${label} — ${courseCode}${courseTitle ? ` (${courseTitle})` : ''}`,
        `From: ${lecturerName}${lecturerStaffNumber ? ` (Staff No: ${lecturerStaffNumber})` : ''}`,
        '',
        body,
        '',
        `View in Student Portal: ${portalUrl}`,
        'Savannah Valley University — Powered by EduSphere'
    ].join('\n');

    const html = `
        <div style="font-family:Montserrat,Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;color:#0f1b3d;">
            <div style="background:linear-gradient(135deg,#0f1b3d 0%,#1e3a8a 100%);color:#ffffff;padding:20px 24px;">
                <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#fde68a;font-weight:bold;">${escapeHtml(label)} &middot; ${escapeHtml(courseCode)}</div>
                <h2 style="margin:6px 0 0;font-size:18px;">${escapeHtml(subject)}</h2>
            </div>
            <div style="padding:22px 24px;font-size:14px;line-height:1.6;">
                <p style="margin:0 0 10px;">Dear <strong>${escapeHtml(studentName)}</strong>,</p>
                <p style="margin:0 0 12px;font-size:12.5px;color:#475569;"><strong>Course:</strong> ${escapeHtml(courseCode)} — ${escapeHtml(courseTitle)}<br><strong>From:</strong> ${escapeHtml(lecturerName)}${lecturerStaffNumber ? ` (Staff No: ${escapeHtml(lecturerStaffNumber)})` : ''}</p>
                <div style="background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #f59e0b;border-radius:8px;padding:14px 16px;white-space:pre-line;margin-bottom:16px;">${escapeHtml(body)}</div>
                <a href="${escapeHtml(portalUrl)}" style="display:inline-block;background:#f59e0b;color:#0f1b3d;text-decoration:none;font-weight:bold;padding:10px 18px;border-radius:8px;">Open Student Portal</a>
            </div>
        </div>
    `;

    try {
        const transporter = createTransporter();
        const info = await transporter.sendMail({
            from: `"${lecturerName} — SVU" <${process.env.SMTP_USER}>`,
            to: cleanTo,
            subject: fullSubject,
            text,
            html
        });
        return { sent: true, mode: 'smtp', messageId: info.messageId };
    } catch (error) {
        return { sent: false, mode: 'failed', reason: error.message };
    }
}

module.exports = {
    isMailerConfigured,
    getMailerConfigSummary,
    saveMailerConfig,
    verifyMailerConnection,
    buildAdmissionOfferEmail,
    sendAdmissionOfferEmail,
    buildCredentialEmail,
    sendCredentialEmail,
    sendFeeBalanceEmail,
    sendOfficialTranscriptEmail,
    sendPasswordResetCredentialsEmail,
    sendClassMessageEmail
};
