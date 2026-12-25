/* ===========================
   OFFICIAL PRINTABLE DOCUMENT / PDF GENERATOR
   Savannah Valley University — Powered by EduSphere
   =========================== */

import { escapeHtml } from './ui-utils.js';

function formatKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

function isSafePhotoDataUrl(val = '') {
    return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(String(val || '').trim());
}

function renderPassportPhotoBox(photoUrl, { width = 76, height = 98, caption = 'Passport Photo' } = {}) {
    if (!isSafePhotoDataUrl(photoUrl)) return '';
    return `<div style="flex-shrink:0;text-align:center;">
        <img src="${escapeHtml(photoUrl)}" alt="Student Passport Photograph" style="width:${width}px;height:${height}px;object-fit:cover;display:block;border:2px solid #0f1b3d;outline:1.5px solid #f59e0b;outline-offset:1px;border-radius:4px;background:#ffffff;">
        ${caption ? `<div style="font-size:6.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#475569;margin-top:3px;">${escapeHtml(caption)}</div>` : ''}
    </div>`;
}

function openPrintWindow(title, bodyHtml) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=960,height=780');
    if (!printWin) {
        alert('Please allow pop-ups for this site to download or print your official PDF.');
        return;
    }

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>${escapeHtml(title)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Montserrat', system-ui, sans-serif;
            color: #0f1b3d;
            background: #ffffff;
            padding: 32px 36px;
            font-size: 12.5px;
            line-height: 1.5;
        }
        .doc-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding-bottom: 16px;
            border-bottom: 3px solid #0f1b3d;
            margin-bottom: 20px;
        }
        .doc-brand {
            display: flex;
            align-items: center;
            gap: 14px;
        }
        .doc-seal { width: 68px; height: 68px; }
        .doc-uni { font-size: 20px; font-weight: 800; color: #0f1b3d; letter-spacing: -0.02em; }
        .doc-sub { font-size: 11px; font-weight: 700; color: #b45309; text-transform: uppercase; letter-spacing: 0.08em; }
        .doc-badge { text-align: right; }
        .doc-title { font-size: 15px; font-weight: 800; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.04em; }
        .doc-date { font-size: 11px; color: #57534e; margin-top: 2px; }
        .student-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            background: #f5f5f4;
            border: 1px solid #e7e5e4;
            border-radius: 10px;
            padding: 14px 16px;
            margin-bottom: 20px;
        }
        .meta-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #78716c; font-weight: 700; }
        .meta-val { font-size: 13px; font-weight: 700; color: #0f1b3d; margin-top: 2px; }
        .section-heading {
            font-size: 12px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #1e3a8a;
            margin: 18px 0 8px;
            padding-bottom: 4px;
            border-bottom: 1.5px solid #e7e5e4;
        }
        table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        th {
            background: #0f1b3d;
            color: #ffffff;
            text-align: left;
            padding: 8px 10px;
            font-size: 10.5px;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }
        th.num, td.num { text-align: right; }
        td { padding: 8px 10px; border-bottom: 1px solid #e7e5e4; font-size: 12px; vertical-align: top; }
        tr:nth-child(even) td { background: #fafaf9; }
        .summary-box {
            margin-top: 16px;
            margin-left: auto;
            width: 340px;
            border: 1.5px solid #0f1b3d;
            border-radius: 10px;
            overflow: hidden;
        }
        .summary-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 14px;
            border-bottom: 1px solid #e7e5e4;
            font-size: 12px;
        }
        .summary-row.total {
            background: #0f1b3d;
            color: #ffffff;
            font-weight: 800;
            font-size: 13.5px;
            border-bottom: none;
        }
        .summary-row.balance {
            background: #fef3c7;
            color: #78350f;
            font-weight: 800;
            font-size: 14px;
            border-bottom: none;
        }
        .kpi-row {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            margin: 16px 0;
        }
        .kpi-box {
            border: 1.5px solid #1e3a8a;
            border-radius: 10px;
            padding: 12px 14px;
            text-align: center;
        }
        .kpi-val { font-size: 22px; font-weight: 800; color: #0f1b3d; }
        .term-head {
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #eff6ff;
            border-left: 4px solid #1e3a8a;
            padding: 7px 12px;
            margin-top: 14px;
            font-weight: 700;
            font-size: 12.5px;
        }
        .doc-footer {
            margin-top: 32px;
            padding-top: 12px;
            border-top: 1px solid #d6d3d1;
            display: flex;
            justify-content: space-between;
            font-size: 10.5px;
            color: #78716c;
        }
        .print-bar {
            position: fixed;
            top: 14px;
            right: 14px;
            display: flex;
            gap: 8px;
        }
        .print-btn {
            background: #1e3a8a;
            color: #fff;
            border: none;
            padding: 8px 16px;
            border-radius: 999px;
            font-weight: 700;
            cursor: pointer;
            font-size: 12px;
        }
        .close-btn {
            background: #e7e5e4;
            color: #0f1b3d;
            border: none;
            padding: 8px 14px;
            border-radius: 999px;
            font-weight: 600;
            cursor: pointer;
            font-size: 12px;
        }
        @media print {
            .print-bar { display: none; }
            body { padding: 12px 16px; }
        }
    </style>
</head>
<body>
    <div class="print-bar">
        <button class="print-btn" onclick="window.print()">Download / Print PDF</button>
        <button class="close-btn" onclick="window.close()">Close</button>
    </div>
    ${bodyHtml.replace(/__SEAL_URL__/g, `${origin}/assets/images/svu-seal.svg`)}
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printCourseDatasheet(data) {
    const { student = {}, semester = 'Current Semester', totalCredits = 0, courses = [], fees = {} } = data;
    const today = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const fc = fees.financeContacts || {
        phones: ['+254 700 100 320', '+254 711 200 450'],
        emails: ['finance@svu.ac.ke'],
        mpesaPaybill: '400222',
        bankName: 'KCB Bank Kenya — Nairobi Branch',
        bankAccountName: 'Savannah Valley University Fees Collection Account',
        bankAccountNo: '1104829510'
    };

    const courseRows = (courses || []).map((c, idx) => `
        <tr>
            <td>${idx + 1}</td>
            <td><strong>${escapeHtml(c.code)}</strong></td>
            <td>${escapeHtml(c.title)}${c.schoolCode ? `<br><small style="color:#64748b;">School: ${escapeHtml(c.schoolCode)}</small>` : ''}</td>
            <td class="num">${escapeHtml(c.credits || 3)}</td>
            <td>${escapeHtml((c.days || []).join(', '))}<br><small style="color:#475569">${escapeHtml(c.startTime)} – ${escapeHtml(c.endTime)}</small></td>
            <td>${c.roomCode ? `<strong>${escapeHtml(c.roomCode)}</strong><br>` : ''}${escapeHtml(c.room || 'TBA')}${c.roomType ? `<br><small style="color:#64748b;">${escapeHtml(c.roomType)}</small>` : ''}</td>
            <td>${escapeHtml(c.lecturer || 'TBA')}<br><small style="color:#64748b;">${c.lecturerType === 'adjunct' ? 'Adjunct Lecturer' : 'Full-Time Faculty'}</small></td>
        </tr>
    `).join('');

    const tuitionItems = (fees.tuitionItems && fees.tuitionItems.length > 0)
        ? fees.tuitionItems
        : (courses || []).map((c) => {
            const credits = Number(c.credits) || 3;
            const amt = Number(c.tuitionFee) || 0;
            return {
                code: c.code,
                title: c.title,
                credits,
                unitRate: Number(c.unitRate) || (credits > 0 ? Math.round(amt / credits) : 0),
                amount: amt
            };
        });

    const tuitionRows = tuitionItems.map((item) => `
        <tr>
            <td><strong>${escapeHtml(item.code)}</strong> &mdash; ${escapeHtml(item.title || item.label || '')}</td>
            <td class="num">${escapeHtml(item.credits || 3)} units @ ${escapeHtml(formatKES(item.unitRate || 0))}</td>
            <td class="num"><strong>${escapeHtml(formatKES(item.amount))}</strong></td>
        </tr>
    `).join('');

    const feeRows = (fees.mandatoryFees || []).map((f) => `
        <tr>
            <td>${escapeHtml(f.label)}</td>
            <td>Statutory / Common Levy</td>
            <td class="num">${escapeHtml(formatKES(f.amount))}</td>
        </tr>
    `).join('');

    openPrintWindow(`SVU Course Registration & Fee Datasheet — ${student.studentId || 'Student'}`, `
        <div style="height:4px;background:linear-gradient(90deg,#0f1b3d 0%,#1e3a8a 58%,#f59e0b 100%);margin-bottom:12px;"></div>
        <div class="doc-header">
            <div class="doc-brand">
                <img src="__SEAL_URL__" alt="SVU Seal" class="doc-seal">
                <div>
                    <div class="doc-uni">Savannah Valley University</div>
                    <div class="doc-sub">Office of the Registrar &amp; Student Finance</div>
                    <div style="font-size:10px;color:#475569;margin-top:2px;">Finance Tel: ${escapeHtml((fc.phones || []).join(' / '))} &middot; ${escapeHtml((fc.emails || []).join(' / '))}</div>
                </div>
            </div>
            <div class="doc-badge">
                <div class="doc-title">Course &amp; Fee Datasheet</div>
                <div class="doc-date">Issued: ${escapeHtml(today)}</div>
                <div class="doc-date">Semester: <strong>${escapeHtml(semester)}</strong></div>
            </div>
        </div>

        <div class="student-grid" style="${isSafePhotoDataUrl(student.passportPhoto) ? 'display:flex;justify-content:space-between;align-items:center;gap:16px;' : ''}">
            <div style="${isSafePhotoDataUrl(student.passportPhoto) ? 'display:grid;grid-template-columns:repeat(3,1fr);gap:10px 16px;flex:1;' : 'display:contents;'}">
            <div><div class="meta-label">Student Name</div><div class="meta-val">${escapeHtml(student.name || 'Student')}</div></div>
            <div><div class="meta-label">Registration Number</div><div class="meta-val">${escapeHtml(student.studentId || '—')}</div></div>
            <div><div class="meta-label">Semester</div><div class="meta-val">${escapeHtml(semester)}</div></div>
            <div><div class="meta-label">Degree Programme</div><div class="meta-val">${escapeHtml(student.program || '—')}</div></div>
            <div><div class="meta-label">Registered Courses</div><div class="meta-val">${(courses || []).length} Course${(courses || []).length === 1 ? '' : 's'}</div></div>
            <div><div class="meta-label">Total Credit Units</div><div class="meta-val">${escapeHtml(totalCredits)} Units</div></div>
            </div>
            ${renderPassportPhotoBox(student.passportPhoto, { width: 62, height: 80, caption: '' })}
        </div>

        <div class="section-heading">Section 1: Registered Courses, Time, Venue &amp; Lecturer (${escapeHtml(semester)})</div>
        <table>
            <thead>
                <tr>
                    <th style="width:28px;">#</th>
                    <th style="width:76px;">Code</th>
                    <th>Course Title</th>
                    <th class="num" style="width:46px;">Units</th>
                    <th style="width:120px;">Day &amp; Time</th>
                    <th style="width:140px;">Venue / Room</th>
                    <th style="width:135px;">Lecturer</th>
                </tr>
            </thead>
            <tbody>${courseRows || '<tr><td colspan="7">No courses registered for this semester yet.</td></tr>'}</tbody>
        </table>

        <div class="section-heading">Section 2: Semester Fee Breakdown (KES) &mdash; Part A: Registered Course Tuition (By Unit Rate)</div>
        <table>
            <thead>
                <tr>
                    <th>Registered Course</th>
                    <th class="num" style="width:190px;">Unit Calculation</th>
                    <th class="num" style="width:130px;">Amount (KES)</th>
                </tr>
            </thead>
            <tbody>
                ${tuitionRows || '<tr><td colspan="3">No course tuition charges yet.</td></tr>'}
                <tr style="background:#eff6ff;font-weight:700;">
                    <td colspan="2" style="text-align:right;">Subtotal &mdash; Registered Course Tuition</td>
                    <td class="num"><strong>${escapeHtml(formatKES(fees.tuitionTotal || 0))}</strong></td>
                </tr>
            </tbody>
        </table>

        <div class="section-heading">Part B: Statutory &amp; Common Institutional Fees (${escapeHtml(semester)})</div>
        <table>
            <thead>
                <tr>
                    <th>Statutory Fee Item</th>
                    <th style="width:190px;">Category</th>
                    <th class="num" style="width:130px;">Amount (KES)</th>
                </tr>
            </thead>
            <tbody>
                ${feeRows}
                <tr style="background:#eff6ff;font-weight:700;">
                    <td colspan="2" style="text-align:right;">Subtotal &mdash; Statutory Fees</td>
                    <td class="num"><strong>${escapeHtml(formatKES(fees.mandatoryTotal || 0))}</strong></td>
                </tr>
            </tbody>
        </table>

        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:18px;margin-top:14px;break-inside:avoid;">
            <div style="flex:1;background:#f8fafc;border:1px solid #cbd5e1;border-left:4px solid #1e3a8a;border-radius:8px;padding:11px 14px;font-size:11px;line-height:1.55;">
                <div style="font-weight:800;text-transform:uppercase;color:#1e3a8a;font-size:10.5px;margin-bottom:4px;">Student Finance Payment Channels &amp; Contacts</div>
                <div><strong>M-Pesa Paybill:</strong> <code>${escapeHtml(fc.mpesaPaybill || '400222')}</code> &middot; Account: <strong>${escapeHtml(student.studentId || 'Reg. No.')}</strong></div>
                <div><strong>Bank:</strong> ${escapeHtml(fc.bankName || '')} &middot; A/C: <code>${escapeHtml(fc.bankAccountNo || '')}</code></div>
                <div><strong>Phone:</strong> ${escapeHtml((fc.phones || []).join(' / '))}</div>
                <div><strong>Email:</strong> ${escapeHtml((fc.emails || []).join(' / '))}</div>
            </div>
            <div class="summary-box" style="margin:0;width:320px;flex-shrink:0;">
                <div class="summary-row"><span>Course Tuition (${escapeHtml(totalCredits)} units)</span><strong>${escapeHtml(formatKES(fees.tuitionTotal || 0))}</strong></div>
                <div class="summary-row"><span>Statutory Fees</span><strong>${escapeHtml(formatKES(fees.mandatoryTotal || 0))}</strong></div>
                <div class="summary-row total"><span>Total Semester Fees</span><span>${escapeHtml(formatKES(fees.totalBilled || 0))}</span></div>
                <div class="summary-row"><span>Payments Received</span><strong>${escapeHtml(formatKES(fees.totalPaid || 0))}</strong></div>
                <div class="summary-row balance"><span>Balance Due (${escapeHtml(fees.dueDate || 'TBA')})</span><span>${escapeHtml(formatKES(fees.balance || 0))}</span></div>
            </div>
        </div>

        <div class="doc-footer">
            <span>Savannah Valley University &middot; Office of the Registrar &amp; Student Finance</span>
            <span>Course Registration &amp; Fee Datasheet</span>
        </div>
    `);
}

function buildTranscriptTermBlocks(terms = []) {
    return (terms || []).map((term) => {
        const termCourses = term.courses || [];
        const termPts = term.qualityPoints !== undefined
            ? Number(term.qualityPoints)
            : termCourses.reduce((sum, c) => sum + ((Number(c.credits) || 0) * (Number(c.gradePoints) || 0)), 0);
        const termCr = Number(term.termCredits || termCourses.reduce((sum, c) => sum + (Number(c.credits) || 0), 0));
        return `
        <div class="term-head">
            <span>${escapeHtml(term.semester)}</span>
            <span>Units: ${escapeHtml(termCr)} &nbsp;|&nbsp; Quality Pts: ${termPts.toFixed(1)} &nbsp;|&nbsp; Term GPA: ${Number(term.termGPA || 0).toFixed(2)} / 4.00</span>
        </div>
        <table>
            <thead>
                <tr>
                    <th>Code</th>
                    <th>Course Title</th>
                    <th>Lecturer</th>
                    <th class="num">Units</th>
                    <th class="num">Score (%)</th>
                    <th class="num">Grade</th>
                    <th class="num">GP</th>
                    <th class="num">Quality Pts</th>
                </tr>
            </thead>
            <tbody>
                ${termCourses.map((c) => {
                    const cr = Number(c.credits) || 3;
                    const gp = Number(c.gradePoints || 0);
                    const qp = c.qualityPoints !== undefined ? Number(c.qualityPoints) : Number((gp * cr).toFixed(2));
                    return `
                    <tr>
                        <td><strong>${escapeHtml(c.code)}</strong></td>
                        <td>${escapeHtml(c.title)}</td>
                        <td>${escapeHtml(c.lecturer || 'Faculty')}</td>
                        <td class="num">${escapeHtml(cr)}</td>
                        <td class="num">${escapeHtml(c.score)}%</td>
                        <td class="num"><strong>${escapeHtml(c.grade)}</strong></td>
                        <td class="num">${gp.toFixed(1)}</td>
                        <td class="num"><strong>${qp.toFixed(1)}</strong></td>
                    </tr>
                `;
                }).join('')}
                <tr style="background:#eff6ff;font-weight:700;">
                    <td colspan="3"><strong>Term Totals</strong></td>
                    <td class="num"><strong>${escapeHtml(termCr)}</strong></td>
                    <td colspan="3" class="num"><strong>Quality Pts: ${termPts.toFixed(1)}</strong></td>
                    <td class="num"><strong>GPA: ${Number(term.termGPA || 0).toFixed(2)}</strong></td>
                </tr>
            </tbody>
        </table>
    `;
    }).join('');
}

export function printUnofficialTranscript(data = {}) {
    const { student = {}, cgpa = 0, totalCredits = 0, totalQualityPoints = null, standing = 'Good Standing', verificationCode = '', terms = [], officialStatus = null } = data;
    const computedQp = totalQualityPoints !== null && totalQualityPoints !== undefined
        ? Number(totalQualityPoints)
        : (terms || []).reduce((sum, t) => sum + (t.qualityPoints !== undefined ? Number(t.qualityPoints) : (t.courses || []).reduce((s, c) => s + ((Number(c.credits) || 0) * (Number(c.gradePoints) || 0)), 0)), 0);
    const printWin = window.open('', '_blank', 'width=940,height=960');
    if (!printWin) {
        alert('Please allow pop-ups for this site to view or print your Unofficial Transcript.');
        return;
    }

    const today = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const termBlocks = buildTranscriptTermBlocks(terms);

    const pendingCourses = (officialStatus?.courseChecklist || []).filter((c) => c.status !== 'compiled');
    const pendingHtml = pendingCourses.length > 0 ? `
        <div class="term-head pending-head">
            <span>${escapeHtml(officialStatus.semester || 'Current Semester')} &mdash; Courses In Progress / Pending Finalization</span>
            <span>${pendingCourses.length} course${pendingCourses.length === 1 ? '' : 's'} pending</span>
        </div>
        <table>
            <thead>
                <tr>
                    <th>Code</th>
                    <th>Course Title</th>
                    <th>Lecturer</th>
                    <th class="num">Units</th>
                    <th class="num">Status</th>
                </tr>
            </thead>
            <tbody>
                ${pendingCourses.map((c) => `
                    <tr>
                        <td><strong>${escapeHtml(c.code)}</strong></td>
                        <td>${escapeHtml(c.title)}</td>
                        <td>${escapeHtml(c.lecturer || 'TBA')}</td>
                        <td class="num">${escapeHtml(c.credits || 3)}</td>
                        <td class="num">${c.status === 'awaiting_registrar' ? 'Awaiting Registrar' : (c.status === 'returned' ? 'Under Review' : 'Awaiting Lecturer')}</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    ` : '';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Unofficial Transcript — ${escapeHtml(student.studentId || 'Student')}</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 12mm 14mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Montserrat', system-ui, sans-serif;
            background: #e5e7eb;
            color: #1f2937;
            font-size: 9.5pt;
            line-height: 1.45;
            padding: 16px 0 32px;
        }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 8px 16px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #334155; color: #fff; }
        .btn-close { background: #fff; color: #1f2937; border: 1px solid #cbd5e1 !important; }
        .a4-page {
            position: relative;
            overflow: hidden;
            width: 210mm;
            min-height: 297mm;
            margin: 0 auto;
            background: #ffffff;
            padding: 14mm 15mm;
            box-shadow: 0 18px 48px rgba(15,23,42,0.14);
        }
        .watermark {
            position: fixed;
            top: 46%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-32deg);
            font-size: 32pt;
            font-weight: 800;
            letter-spacing: 0.1em;
            color: rgba(148, 163, 184, 0.16);
            text-align: center;
            white-space: nowrap;
            pointer-events: none;
            z-index: 0;
        }
        .content { position: relative; z-index: 1; }
        .plain-header {
            border-bottom: 2px solid #475569;
            padding-bottom: 11px;
            margin-bottom: 14px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            gap: 12px;
        }
        .plain-title { font-size: 16pt; font-weight: 800; color: #1f2937; letter-spacing: 0.03em; }
        .plain-sub { font-size: 8.5pt; font-weight: 600; color: #64748b; margin-top: 2px; }
        .plain-meta { text-align: right; font-size: 7.8pt; color: #475569; line-height: 1.5; }
        .unofficial-note {
            background: #f8fafc;
            border: 1px dashed #94a3b8;
            border-radius: 6px;
            padding: 7px 11px;
            font-size: 7.8pt;
            color: #475569;
            margin-bottom: 14px;
        }
        .student-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 10px 12px;
            margin-bottom: 14px;
        }
        .meta-label { font-size: 6.8pt; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
        .meta-val { font-size: 9pt; font-weight: 700; color: #1f2937; margin-top: 2px; }
        .kpi-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 14px; }
        .kpi-box { border: 1px solid #cbd5e1; border-radius: 6px; padding: 9px 10px; text-align: center; background: #f8fafc; }
        .kpi-val { font-size: 14pt; font-weight: 800; color: #1f2937; margin-top: 2px; }
        .term-head {
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #f1f5f9;
            border-left: 3px solid #64748b;
            padding: 6px 10px;
            margin-top: 12px;
            font-weight: 700;
            font-size: 8.5pt;
            color: #1f2937;
        }
        .pending-head { background: #fefce8; border-left-color: #ca8a04; color: #713f12; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 8pt; }
        th {
            background: #e2e8f0;
            color: #334155;
            text-align: left;
            padding: 6px 8px;
            font-size: 6.9pt;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }
        th.num, td.num { text-align: right; }
        td { padding: 6px 8px; border-bottom: 1px solid #e2e8f0; }
        .plain-footer {
            margin-top: 24px;
            padding-top: 9px;
            border-top: 1px solid #cbd5e1;
            font-size: 7.4pt;
            color: #64748b;
            text-align: center;
        }
        @media print {
            body { background: #fff; padding: 0; }
            .toolbar { display: none !important; }
            .a4-page { width: auto; min-height: auto; padding: 0; box-shadow: none; }
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save Unofficial PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="watermark" aria-hidden="true">UNOFFICIAL TRANSCRIPT</div>
        <div class="content">
            <div class="plain-header">
                <div>
                    <div class="plain-title">UNOFFICIAL TRANSCRIPT</div>
                    <div class="plain-sub">Savannah Valley University &mdash; Student Academic Record (Unofficial Copy)</div>
                </div>
                <div class="plain-meta">
                    Printed: ${escapeHtml(today)}<br>
                    Scale: Standard 4.0 GPA<br>
                    ${verificationCode ? `Record ID: ${escapeHtml(verificationCode)}` : ''}
                </div>
            </div>

            <div class="student-grid">
                <div><div class="meta-label">Student Name</div><div class="meta-val">${escapeHtml(student.name || 'Student')}</div></div>
                <div><div class="meta-label">Registration Number</div><div class="meta-val">${escapeHtml(student.studentId || '—')}</div></div>
                <div><div class="meta-label">Degree Programme</div><div class="meta-val">${escapeHtml(student.program || '—')}</div></div>
            </div>

            <div class="kpi-row">
                <div class="kpi-box"><div class="meta-label">Cumulative GPA</div><div class="kpi-val">${Number(cgpa).toFixed(2)} / 4.00</div></div>
                <div class="kpi-box"><div class="meta-label">Total Quality Points</div><div class="kpi-val">${computedQp.toFixed(1)}</div></div>
                <div class="kpi-box"><div class="meta-label">Academic Standing</div><div class="kpi-val" style="font-size:11pt;padding-top:4px;">${escapeHtml(standing)}</div></div>
            </div>

            ${termBlocks || '<p style="color:#64748b;font-size:8.5pt;">No compiled semester grades recorded yet.</p>'}
            ${pendingHtml}

            <div class="plain-footer">
                UNOFFICIAL ACADEMIC RECORD &mdash; FOR STUDENT REFERENCE ONLY
            </div>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printOfficialTranscript(data = {}) {
    const { student = {}, cgpa = 0, totalCredits = 0, totalQualityPoints = null, standing = 'Good Standing', verificationCode = 'SVU-TR', terms = [], officialStatus = null, generatedAt = null } = data;
    const computedQp = totalQualityPoints !== null && totalQualityPoints !== undefined
        ? Number(totalQualityPoints)
        : (terms || []).reduce((sum, t) => sum + (t.qualityPoints !== undefined ? Number(t.qualityPoints) : (t.courses || []).reduce((s, c) => s + ((Number(c.credits) || 0) * (Number(c.gradePoints) || 0)), 0)), 0);
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=940,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to view or print the Official Academic Transcript.');
        return;
    }

    const issuedIso = officialStatus?.lastCompiledAt || generatedAt || new Date().toISOString();
    const issuedDate = new Date(issuedIso).toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const termBlocks = buildTranscriptTermBlocks(terms);
    const stampSvg = buildOfficialRegistrarStampSvg(issuedIso, 'OFFICIAL');
    const qrSvg = generateQrSvg(`SVU|TR|${student.studentId || ''}|${verificationCode}|CGPA:${Number(cgpa).toFixed(2)}`, 68);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Official Transcript — ${escapeHtml(student.studentId || 'Student')}</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 11mm 13mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Montserrat', system-ui, sans-serif;
            background: #e5e7eb;
            color: #0f1b3d;
            font-size: 9.2pt;
            line-height: 1.44;
            padding: 16px 0 32px;
        }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 8px 16px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #1e3a8a; color: #fff; }
        .btn-close { background: #fff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page {
            width: 210mm;
            min-height: 297mm;
            margin: 0 auto;
            background: #ffffff;
            padding: 12mm 14mm;
            box-shadow: 0 18px 48px rgba(15,27,61,0.18);
            display: flex;
            flex-direction: column;
        }
        .gold-bar { height: 5px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 12px; }
        .lh {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2.5px solid #0f1b3d;
            padding-bottom: 10px;
            margin-bottom: 14px;
            gap: 12px;
        }
        .lh-brand { display: flex; align-items: center; gap: 12px; }
        .lh-seal { width: 66px; height: 66px; flex-shrink: 0; }
        .lh-uni { font-size: 15pt; font-weight: 800; color: #0f1b3d; letter-spacing: -0.02em; }
        .lh-sub { font-size: 7.8pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #b45309; margin-top: 2px; }
        .lh-motto { font-size: 7.4pt; font-style: italic; color: #64748b; margin-top: 1px; }
        .lh-meta { text-align: right; font-size: 7.2pt; color: #475569; line-height: 1.5; }
        .doc-title-bar {
            background: #0f1b3d;
            color: #fde68a;
            padding: 7px 12px;
            border-radius: 5px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 9pt;
            font-weight: 800;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            margin-bottom: 12px;
        }
        .student-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px 14px;
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 10px 12px;
            margin-bottom: 12px;
        }
        .meta-label { font-size: 6.5pt; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
        .meta-val { font-size: 8.6pt; font-weight: 700; color: #0f1b3d; margin-top: 2px; }
        .kpi-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 12px; }
        .kpi-box { border: 1.5px solid #1e3a8a; border-radius: 6px; padding: 8px 10px; text-align: center; background: #eff6ff; }
        .kpi-val { font-size: 13.5pt; font-weight: 800; color: #0f1b3d; margin-top: 2px; }
        .term-head {
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #eff6ff;
            border-left: 3.5px solid #1e3a8a;
            padding: 5px 10px;
            margin-top: 11px;
            font-weight: 700;
            font-size: 8.3pt;
            color: #0f1b3d;
        }
        table { width: 100%; border-collapse: collapse; margin-bottom: 9px; font-size: 7.7pt; }
        th {
            background: #0f1b3d;
            color: #ffffff;
            text-align: left;
            padding: 5.5px 8px;
            font-size: 6.6pt;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }
        th.num, td.num { text-align: right; }
        td { padding: 5.5px 8px; border-bottom: 1px solid #e2e8f0; }
        tr:nth-child(even) td { background: #f8fafc; }
        .scale-box {
            margin-top: 10px;
            border: 1px solid #cbd5e1;
            border-radius: 5px;
            padding: 6px 10px;
            background: #f8fafc;
            font-size: 6.8pt;
            color: #475569;
            line-height: 1.55;
        }
        .scale-box strong { color: #0f1b3d; }
        .sign-area {
            margin-top: auto;
            padding-top: 18px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            gap: 16px;
            break-inside: avoid;
        }
        .sig-block { font-size: 7.9pt; color: #334155; line-height: 1.45; }
        .sig-line { width: 210px; border-top: 1.5px solid #0f1b3d; margin: 2px 0 4px; }
        .stamp-wrap { display: flex; align-items: center; gap: 14px; }
        .qr-box { text-align: center; }
        .qr-box small { display: block; font-size: 6.3pt; font-weight: 700; color: #475569; text-transform: uppercase; margin-top: 2px; }
        .official-footer {
            margin-top: 12px;
            padding-top: 7px;
            border-top: 1.5px solid #cbd5e1;
            display: flex;
            justify-content: space-between;
            font-size: 6.9pt;
            color: #64748b;
        }
        @media print {
            body { background: #fff; padding: 0; }
            .toolbar { display: none !important; }
            .a4-page { width: auto; min-height: auto; padding: 0; box-shadow: none; }
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save Official PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="Savannah Valley University Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-sub">Office of the University Registrar</div>
                    <div class="lh-motto">Advancing Knowledge, Empowering Futures</div>
                </div>
            </div>
            <div class="lh-meta">
                P.O. Box 14634-00800, Nairobi, Kenya<br>
                Tel: +254 700 100 300<br>
                Email: registrar@svu.ac.ke<br>
                Portal: https://portal.svu.ac.ke
            </div>
        </div>

        <div class="doc-title-bar">
            <span>Official Academic Transcript</span>
            <span>Ref: ${escapeHtml(verificationCode)}</span>
        </div>

        <div class="student-grid" style="${isSafePhotoDataUrl(student.passportPhoto) ? 'display:flex;justify-content:space-between;align-items:center;gap:14px;' : ''}">
            <div style="${isSafePhotoDataUrl(student.passportPhoto) ? 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px 14px;flex:1;' : 'display:contents;'}">
            <div><div class="meta-label">Student Full Name</div><div class="meta-val">${escapeHtml(student.name || 'Student')}</div></div>
            <div><div class="meta-label">Registration Number</div><div class="meta-val">${escapeHtml(student.studentId || '—')}</div></div>
            <div><div class="meta-label">Date Issued</div><div class="meta-val">${escapeHtml(issuedDate)}</div></div>
            <div><div class="meta-label">Degree Programme</div><div class="meta-val">${escapeHtml(student.program || '—')}</div></div>
            <div><div class="meta-label">School / Faculty</div><div class="meta-val">${escapeHtml(student.department || 'Savannah Valley University')}</div></div>
            <div><div class="meta-label">Verification Code</div><div class="meta-val">${escapeHtml(verificationCode)}</div></div>
            </div>
            ${renderPassportPhotoBox(student.passportPhoto, { width: 64, height: 82, caption: '' })}
        </div>

        <div class="kpi-row">
            <div class="kpi-box"><div class="meta-label">Cumulative GPA (4.0 Scale)</div><div class="kpi-val">${Number(cgpa).toFixed(2)} / 4.00</div></div>
            <div class="kpi-box"><div class="meta-label">Total Quality Points</div><div class="kpi-val">${computedQp.toFixed(1)}</div></div>
            <div class="kpi-box"><div class="meta-label">Academic Standing</div><div class="kpi-val" style="font-size:10.8pt;padding-top:4px;">${escapeHtml(standing)}</div></div>
        </div>

        ${termBlocks}

        <div class="scale-box">
            <strong>US 4.0 Grading Scale (3-Unit Quality Points):</strong>
            A (90–100%) = 4.0 [12.0 pts] &middot; A- (85–89%) = 3.7 [11.1 pts] &middot; B+ (80–84%) = 3.3 [9.9 pts] &middot; B (75–79%) = 3.0 [9.0 pts] &middot; B- (70–74%) = 2.7 [8.1 pts] &middot;
            C+ (65–69%) = 2.3 [6.9 pts] &middot; C (60–64%) = 2.0 [6.0 pts] &middot; C- (55–59%) = 1.7 [5.1 pts] &middot; D+ (50–54%) = 1.3 [3.9 pts] &middot; D (45–49%) = 1.0 [3.0 pts] &middot; F (0–44%) = 0.0 [0.0 pts]
        </div>

        <div class="sign-area">
            <div class="sig-block">
                <p style="margin-bottom:4px;font-weight:600;color:#475569;">Certified as a true and complete academic record:</p>
                <svg width="160" height="38" viewBox="0 0 180 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M8 32 C22 10, 34 8, 30 28 C28 38, 46 18, 56 16 C64 14, 58 32, 72 26 C84 20, 96 12, 102 26 C106 34, 120 20, 134 24 C144 26, 158 18, 172 20" stroke="#0f1b3d" stroke-width="2.2" stroke-linecap="round"/>
                </svg>
                <div class="sig-line"></div>
                <strong>University Registrar</strong><br>
                Office of the University Registrar<br>
                Savannah Valley University
            </div>
            <div class="stamp-wrap">
                ${stampSvg}
                <div class="qr-box">
                    ${qrSvg}
                    <small>Verify Transcript</small>
                </div>
            </div>
        </div>

        <div class="official-footer">
            <span>Official Academic Transcript &middot; Savannah Valley University</span>
            <span>registrar@svu.ac.ke</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printTranscript(data, options = {}) {
    if (options && options.official) return printOfficialTranscript(data);
    return printUnofficialTranscript(data);
}

export function printFeeStatement(summary) {
    const { student, semester, dueDate, tuitionItems, mandatoryFees, tuitionTotal, mandatoryTotal, totalBilled, totalPaid, balance, payments } = summary;
    const today = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });

    const chargeRows = [
        ...(tuitionItems || []).map((t) => `<tr><td>${escapeHtml(t.label)} (${escapeHtml(t.credits)} cr.)</td><td>Tuition</td><td class="num">${escapeHtml(formatKES(t.amount))}</td></tr>`),
        ...(mandatoryFees || []).map((f) => `<tr><td>${escapeHtml(f.label)}</td><td>Mandatory Fee</td><td class="num">${escapeHtml(formatKES(f.amount))}</td></tr>`)
    ].join('');

    const paymentRows = (payments || []).map((p) => `
        <tr>
            <td><strong>${escapeHtml(p.receiptNo)}</strong></td>
            <td>${escapeHtml(p.date)}</td>
            <td>${escapeHtml(p.method)}</td>
            <td>${escapeHtml(p.reference)}</td>
            <td class="num">${escapeHtml(formatKES(p.amount))}</td>
        </tr>
    `).join('');

    openPrintWindow(`SVU Fee Statement — ${student.studentId}`, `
        <div class="doc-header">
            <div class="doc-brand">
                <img src="__SEAL_URL__" alt="SVU Seal" class="doc-seal">
                <div>
                    <div class="doc-uni">Savannah Valley University</div>
                    <div class="doc-sub">Student Finance Office</div>
                </div>
            </div>
            <div class="doc-badge">
                <div class="doc-title">Semester Fee Statement</div>
                <div class="doc-date">Issued: ${escapeHtml(today)}</div>
            </div>
        </div>

        <div class="student-grid" style="${isSafePhotoDataUrl(student.passportPhoto) ? 'display:flex;justify-content:space-between;align-items:center;gap:14px;' : ''}">
            <div style="${isSafePhotoDataUrl(student.passportPhoto) ? 'display:grid;grid-template-columns:repeat(3,1fr);gap:10px 14px;flex:1;' : 'display:contents;'}">
            <div><div class="meta-label">Student Name</div><div class="meta-val">${escapeHtml(student.name)}</div></div>
            <div><div class="meta-label">Student ID</div><div class="meta-val">${escapeHtml(student.studentId)}</div></div>
            <div><div class="meta-label">Semester</div><div class="meta-val">${escapeHtml(semester)}</div></div>
            </div>
            ${renderPassportPhotoBox(student.passportPhoto, { width: 58, height: 74, caption: '' })}
        </div>

        <div class="section-heading">Billed Charges (KES)</div>
        <table>
            <thead><tr><th>Description</th><th>Category</th><th class="num">Amount (KES)</th></tr></thead>
            <tbody>${chargeRows}</tbody>
        </table>

        <div class="section-heading">Verified Payments &amp; Receipts</div>
        <table>
            <thead><tr><th>Receipt No.</th><th>Date</th><th>Method</th><th>Reference</th><th class="num">Amount (KES)</th></tr></thead>
            <tbody>${paymentRows || '<tr><td colspan="5">No payments recorded yet.</td></tr>'}</tbody>
        </table>

        <div class="summary-box">
            <div class="summary-row"><span>Course Tuition</span><strong>${escapeHtml(formatKES(tuitionTotal))}</strong></div>
            <div class="summary-row"><span>Mandatory Fees</span><strong>${escapeHtml(formatKES(mandatoryTotal))}</strong></div>
            <div class="summary-row total"><span>Total Billed</span><span>${escapeHtml(formatKES(totalBilled))}</span></div>
            <div class="summary-row"><span>Total Paid</span><strong>${escapeHtml(formatKES(totalPaid))}</strong></div>
            <div class="summary-row balance"><span>Balance Due (${escapeHtml(dueDate)})</span><span>${escapeHtml(formatKES(balance))}</span></div>
        </div>

        <div class="doc-footer">
            <span>Savannah Valley University &middot; Powered by EduSphere</span>
            <span>Official Fee Statement &middot; Office of Student Finance</span>
        </div>
    `);
}

export function generateQrSvg(payload, size = 104) {
    const text = String(payload || 'SVU-ID');
    const cells = 21;
    const grid = Array.from({ length: cells }, () => Array(cells).fill(false));

    const drawFinder = (ox, oy) => {
        for (let y = 0; y < 7; y += 1) {
            for (let x = 0; x < 7; x += 1) {
                const isOuter = x === 0 || x === 6 || y === 0 || y === 6;
                const isCenter = x >= 2 && x <= 4 && y >= 2 && y <= 4;
                grid[oy + y][ox + x] = isOuter || isCenter;
            }
        }
    };

    drawFinder(0, 0);
    drawFinder(cells - 7, 0);
    drawFinder(0, cells - 7);

    // Timing patterns
    for (let i = 8; i < cells - 8; i += 1) {
        grid[6][i] = i % 2 === 0;
        grid[i][6] = i % 2 === 0;
    }

    // Deterministic data fill from payload hash
    let seed = 2166136261;
    for (let i = 0; i < text.length; i += 1) {
        seed ^= text.charCodeAt(i);
        seed = Math.imul(seed, 16777619) >>> 0;
    }

    const isFinderZone = (x, y) =>
        (x < 8 && y < 8) || (x >= cells - 8 && y < 8) || (x < 8 && y >= cells - 8);

    for (let y = 0; y < cells; y += 1) {
        for (let x = 0; x < cells; x += 1) {
            if (isFinderZone(x, y) || x === 6 || y === 6) continue;
            seed ^= (seed << 13) >>> 0;
            seed ^= (seed >>> 17) >>> 0;
            seed ^= (seed << 5) >>> 0;
            grid[y][x] = ((seed >>> 0) % 100) < 48;
        }
    }

    const rects = [];
    for (let y = 0; y < cells; y += 1) {
        for (let x = 0; x < cells; x += 1) {
            if (grid[y][x]) {
                rects.push(`<rect x="${x}" y="${y}" width="1" height="1" rx="0.12"/>`);
            }
        }
    }

    return `<svg width="${size}" height="${size}" viewBox="-1 -1 ${cells + 2} ${cells + 2}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Student ID QR verification code" style="display:block;background:#ffffff;border-radius:6px;"><rect x="-1" y="-1" width="${cells + 2}" height="${cells + 2}" fill="#ffffff"/><g fill="#0f1b3d">${rects.join('')}</g></svg>`;
}

export function printStudentIdCard(profile, summary = {}) {
    const initials = String(profile.name || 'SV')
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
    const qrSvg = generateQrSvg(profile.qrPayload || profile.studentId, 92);
    const issued = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' });

    openPrintWindow(`SVU Student ID — ${profile.studentId || 'Card'}`, `
        <div style="max-width:680px;margin:0 auto;">
            <div class="doc-header" style="margin-bottom:24px;">
                <div class="doc-brand">
                    <img src="__SEAL_URL__" alt="SVU Seal" class="doc-seal">
                    <div>
                        <div class="doc-uni">Savannah Valley University</div>
                        <div class="doc-sub">Official Digital Student Identity Card</div>
                    </div>
                </div>
                <div class="doc-badge">
                    <div class="doc-title">ID Verification Copy</div>
                    <div class="doc-date">Issued: ${escapeHtml(issued)}</div>
                </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr;gap:20px;max-width:460px;margin:0 auto 24px;">
                <!-- FRONT -->
                <div style="background:linear-gradient(135deg,#0f1b3d 0%,#1e3a8a 68%,#0f1b3d 100%);color:#ffffff;border-radius:16px;padding:22px;border:2px solid #f59e0b;box-shadow:0 8px 24px rgba(15,27,61,0.22);">
                    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(253,230,138,0.35);padding-bottom:10px;margin-bottom:14px;">
                        <div style="display:flex;align-items:center;gap:10px;">
                            <img src="__SEAL_URL__" alt="SVU Seal" style="width:40px;height:40px;border-radius:50%;background:#ffffff;padding:2px;">
                            <div>
                                <div style="font-size:13px;font-weight:800;letter-spacing:0.03em;">SAVANNAH VALLEY UNIVERSITY</div>
                                <div style="font-size:9px;color:#fde68a;letter-spacing:0.12em;text-transform:uppercase;">Official Student ID &middot; ${escapeHtml(profile.cardStatus || 'Active')}</div>
                            </div>
                        </div>
                    </div>
                    <div style="display:flex;gap:16px;align-items:center;">
                        <div style="width:74px;height:86px;border-radius:10px;background:rgba(255,255,255,0.14);border:2px solid rgba(253,230,138,0.65);display:flex;align-items:center;justify-content:center;font-size:26px;font-weight:800;color:#fde68a;flex-shrink:0;overflow:hidden;">
                            ${isSafePhotoDataUrl(profile.passportPhoto)
                                ? `<img src="${escapeHtml(profile.passportPhoto)}" alt="Student Passport Photograph" style="width:100%;height:100%;object-fit:cover;display:block;">`
                                : escapeHtml(initials)}
                        </div>
                        <div style="flex:1;min-width:0;">
                            <div style="font-size:17px;font-weight:800;line-height:1.2;margin-bottom:4px;">${escapeHtml(profile.name || 'Student')}</div>
                            <div style="font-size:12px;color:#fde68a;font-weight:700;letter-spacing:0.04em;margin-bottom:6px;">${escapeHtml(profile.studentId || 'SVU-2026-0000')}</div>
                            <div style="font-size:11px;color:rgba(255,255,255,0.9);">${escapeHtml(profile.program || 'BSc. Software Engineering')}</div>
                            <div style="font-size:10px;color:rgba(255,255,255,0.75);margin-top:2px;">${escapeHtml(profile.department || 'School of Computing & Engineering')}</div>
                        </div>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:16px;padding-top:10px;border-top:1px solid rgba(255,255,255,0.18);">
                        <div style="font-size:10px;color:rgba(255,255,255,0.85);">
                            <div><strong>Level:</strong> ${escapeHtml(profile.yearOfStudy || 'Year 3')}</div>
                            <div><strong>Semester:</strong> ${escapeHtml(summary.semester || profile.semester || 'Fall 2026')}</div>
                            <div><strong>Valid Through:</strong> ${escapeHtml(profile.validThrough || '2026-12-31')}</div>
                        </div>
                        <div style="padding:4px;background:#ffffff;border-radius:8px;">${qrSvg}</div>
                    </div>
                </div>

                <!-- BACK -->
                <div style="border:1.5px solid #cbd5e1;border-radius:16px;padding:18px 22px;background:#f8fafc;">
                    <div style="font-size:10px;font-weight:800;color:#0f1b3d;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:8px;">University Identity Details</div>
                    <div style="font-size:11px;color:#334155;display:grid;gap:4px;">
                        <div><strong>Email:</strong> ${escapeHtml(profile.email || '—')}</div>
                        <div><strong>Library Code:</strong> ${escapeHtml(profile.libraryBarcode || '—')}</div>
                        <div><strong>Phone:</strong> ${escapeHtml(profile.phone || 'Not provided')}</div>
                        <div><strong>Emergency Contact:</strong> ${escapeHtml(profile.emergencyContact || 'Not provided')}</div>
                    </div>
                    <p style="font-size:9.5px;color:#64748b;margin-top:10px;border-top:1px solid #e2e8f0;padding-top:8px;">
                        This card remains the property of Savannah Valley University. If found, please return it to Campus Safety or the Office of the Registrar (registrar@svu.ac.ke).
                    </p>
                </div>
            </div>

            <div class="doc-footer">
                <span>Savannah Valley University &middot; Powered by EduSphere</span>
                <span>Savannah Valley University &middot; Student Identity Card</span>
            </div>
        </div>
    `);
}

export function formatOfficialRef(appRefNo = '', fallbackYear = new Date().getFullYear()) {
    const raw = String(appRefNo || '').trim();
    if (!raw) return `SVU/ADM/${fallbackYear}/PENDING`;

    const fullMatch = raw.match(/^SVU-[A-Z]+-(\d{4})-([A-Z0-9]+)$/i);
    if (fullMatch) {
        return `SVU/ADM/${fullMatch[1]}/${fullMatch[2].toUpperCase()}`;
    }

    const slashMatch = raw.match(/^SVU\/ADM\/(\d{4})\/([A-Z0-9]+)$/i);
    if (slashMatch) {
        return `SVU/ADM/${slashMatch[1]}/${slashMatch[2].toUpperCase()}`;
    }

    const parts = raw.split(/[-/]/).filter(Boolean);
    const suffix = parts.length > 0 ? parts[parts.length - 1].toUpperCase() : raw.toUpperCase();
    return `SVU/ADM/${fallbackYear}/${suffix}`;
}

function getNthMonday(year, monthIndex, n = 1) {
    const d = new Date(year, monthIndex, 1);
    const day = d.getDay();
    const offset = day === 1 ? 0 : (8 - day) % 7;
    d.setDate(1 + offset + (n - 1) * 7);
    return d;
}

function buildSemesterEntry(termKey, year) {
    const key = String(termKey).toLowerCase();
    let reportingDateObj;
    let termName;
    let monthsLabel;

    if (key === 'spring') {
        termName = 'Spring';
        monthsLabel = 'January – April';
        reportingDateObj = getNthMonday(year, 0, 2);
    } else if (key === 'summer') {
        termName = 'Summer';
        monthsLabel = 'May – August';
        const mayFirstIsMonday = new Date(year, 4, 1).getDay() === 1;
        reportingDateObj = getNthMonday(year, 4, mayFirstIsMonday ? 2 : 1);
    } else {
        termName = 'Fall';
        monthsLabel = 'September – December';
        reportingDateObj = getNthMonday(year, 8, 1);
    }

    const deadlineObj = new Date(reportingDateObj.getTime());
    deadlineObj.setDate(deadlineObj.getDate() + 11);

    const fmtLong = (dt) => dt.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    const shortTerm = `${termName} ${year}`;
    return {
        value: shortTerm,
        shortTerm,
        termName,
        year,
        monthsLabel,
        intakeLabel: `${shortTerm} (${monthsLabel})`,
        reportingDateObj,
        reportingDate: fmtLong(reportingDateObj),
        registrationDeadline: fmtLong(deadlineObj)
    };
}

export function getUpcomingSemesters(refDate = new Date(), count = 3) {
    const base = refDate instanceof Date && !Number.isNaN(refDate.getTime()) ? refDate : new Date(refDate);
    const today = Number.isNaN(base.getTime()) ? new Date() : new Date(base.getFullYear(), base.getMonth(), base.getDate());
    const startYear = today.getFullYear();
    const order = ['spring', 'summer', 'fall'];
    const upcoming = [];

    for (let y = startYear; y <= startYear + 3 && upcoming.length < count; y += 1) {
        for (const term of order) {
            const entry = buildSemesterEntry(term, y);
            if (entry.reportingDateObj > today) {
                upcoming.push(entry);
                if (upcoming.length >= count) break;
            }
        }
    }

    return upcoming;
}

function getAdmissionIntakeInfo(intake = '', program = '', refDate = new Date()) {
    const base = refDate instanceof Date && !Number.isNaN(refDate.getTime()) ? refDate : new Date(refDate);
    const today = Number.isNaN(base.getTime()) ? new Date() : new Date(base.getFullYear(), base.getMonth(), base.getDate());
    const isPostgrad = /\b(msc|mba|ma|phd|master|postgraduate)\b/i.test(String(program || ''));
    const duration = isPostgrad ? '2 Academic Years (4 Semesters)' : '4 Academic Years (10 Trimesters)';

    const clean = String(intake || '').trim();
    const match = clean.match(/\b(spring|summer|fall)\s*(20\d{2})\b/i);

    if (match) {
        const candidate = buildSemesterEntry(match[1], Number(match[2]));
        if (candidate.reportingDateObj > today) {
            return { ...candidate, duration, rolledForward: false };
        }
    }

    const next = getUpcomingSemesters(today, 1)[0];
    return { ...next, duration, rolledForward: Boolean(match) };
}

function getOrientationWeekDates(intakeInfo = {}) {
    const reporting = intakeInfo?.reportingDateObj instanceof Date && !Number.isNaN(intakeInfo.reportingDateObj.getTime())
        ? intakeInfo.reportingDateObj
        : getAdmissionIntakeInfo('', '').reportingDateObj;

    const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    const days = [];
    for (let i = 0; i < 5; i += 1) {
        const dt = new Date(reporting.getFullYear(), reporting.getMonth(), reporting.getDate() - 7 + i);
        days.push({
            dayNumber: i + 1,
            dayLabel: `Day ${i + 1}`,
            weekday: weekdays[i],
            dateObj: dt,
            isoDate: dt.toISOString().slice(0, 10),
            shortDate: dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
            longDate: dt.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
        });
    }

    const start = days[0];
    const end = days[4];
    const rangeLabel = `${start.dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} – ${end.dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}`;
    return { days, startDate: start.isoDate, endDate: end.isoDate, rangeLabel };
}

function formatStampDate(dateInput) {
    const d = dateInput ? new Date(dateInput) : new Date();
    const safe = Number.isNaN(d.getTime()) ? new Date() : d;
    const day = String(safe.getDate()).padStart(2, '0');
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${day} ${months[safe.getMonth()]} ${safe.getFullYear()}`;
}

function buildOfficialRegistrarStampSvg(dateInput, label = 'ADMITTED') {
    const stampDate = formatStampDate(dateInput);
    const uid = Math.random().toString(36).slice(2, 7);
    const safeLabel = String(label || 'ADMITTED').toUpperCase();
    return `<svg width="144" height="144" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Official Registrar Stamp dated ${escapeHtml(stampDate)}" style="transform:rotate(-8deg);display:block;flex-shrink:0;">
        <defs>
            <path id="svuTopArc_${uid}" d="M 30,100 A 70,70 0 1,1 170,100" />
            <path id="svuBotArc_${uid}" d="M 176,100 A 76,76 0 1,1 24,100" />
        </defs>
        <circle cx="100" cy="100" r="95" fill="rgba(30,58,138,0.03)" stroke="#1e3a8a" stroke-width="3.2"/>
        <circle cx="100" cy="100" r="88" fill="none" stroke="#1e3a8a" stroke-width="1.2" stroke-dasharray="2.5 2"/>
        <circle cx="100" cy="100" r="57" fill="none" stroke="#1e3a8a" stroke-width="1.8"/>
        <text fill="#1e3a8a" font-family="Montserrat, Arial, sans-serif" font-size="10.2" font-weight="800" letter-spacing="1.45">
            <textPath href="#svuTopArc_${uid}" startOffset="50%" text-anchor="middle">★ SAVANNAH VALLEY UNIVERSITY ★</textPath>
        </text>
        <text fill="#1e3a8a" font-family="Montserrat, Arial, sans-serif" font-size="9.4" font-weight="800" letter-spacing="1.35">
            <textPath href="#svuBotArc_${uid}" startOffset="50%" text-anchor="middle">★ OFFICE OF THE REGISTRAR ★</textPath>
        </text>
        <circle cx="25" cy="100" r="2.2" fill="#b45309"/>
        <circle cx="175" cy="100" r="2.2" fill="#b45309"/>
        <text x="100" y="75" text-anchor="middle" fill="#1e3a8a" font-family="Montserrat, Arial, sans-serif" font-size="12.5" font-weight="800" letter-spacing="1.6">${escapeHtml(safeLabel)}</text>
        <line x1="51" y1="82" x2="149" y2="82" stroke="#b45309" stroke-width="1.6"/>
        <rect x="52" y="85" width="96" height="22" rx="3" fill="rgba(245,158,11,0.12)"/>
        <text x="100" y="100.5" text-anchor="middle" fill="#b45309" font-family="Montserrat, Arial, sans-serif" font-size="11.2" font-weight="800" letter-spacing="1.1">${escapeHtml(stampDate)}</text>
        <line x1="51" y1="110" x2="149" y2="110" stroke="#b45309" stroke-width="1.6"/>
        <path d="M62 128 C70 113, 77 112, 75 125 C74 132, 84 119, 90 118 C95 117, 92 129, 100 125 C106 121, 114 115, 118 125 C121 130, 129 120, 138 122" fill="none" stroke="#0f1b3d" stroke-width="2.1" stroke-linecap="round"/>
        <text x="100" y="140" text-anchor="middle" fill="#1e3a8a" font-family="Montserrat, Arial, sans-serif" font-size="6.4" font-weight="700" letter-spacing="1">SIGN &amp; SEAL</text>
    </svg>`;
}

export function printAdmissionLetter(reg = {}) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=940,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to view or print the A4 Admission Letter.');
        return;
    }

    const rawStudentId = String(reg.studentId || '').trim();
    const studentRegNo = rawStudentId && /^\d{8,}$/.test(rawStudentId)
        ? rawStudentId
        : (rawStudentId && !rawStudentId.startsWith('SVU-REG-') ? rawStudentId : 'Pending Assignment');
    const appRefNo = String(reg.referenceNo || 'SVU-REG-2026').trim();
    const year = new Date().getFullYear();
    const officialRef = formatOfficialRef(appRefNo, year);
    const dispatchDate = reg.admissionEmailSentAt || reg.admittedAt || reg.approvedAt || new Date().toISOString();
    const issuedDate = new Date(dispatchDate).toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const stampSvg = buildOfficialRegistrarStampSvg(dispatchDate);
    const program = reg.program || 'BSc. Software Engineering';
    const department = reg.department || 'School of Computing & Technology';
    const intakeInfo = getAdmissionIntakeInfo(reg.intake || '', program, new Date(dispatchDate));
    const orientationWeek = getOrientationWeekDates(intakeInfo);
    const liveFee = reg.feeStructure || null;
    const feeLineHtml = liveFee && Number(liveFee.totalPerSemester) > 0
        ? `<strong>${escapeHtml(formatKES(liveFee.totalPerSemester))}</strong> per semester (${escapeHtml(formatKES(liveFee.tuitionPerSemester))} tuition + ${escapeHtml(formatKES(liveFee.statutoryTotal || 0))} statutory fees)<br><span style="font-size:7.6pt;color:#0f1b3d;"><strong>Issued by the Office of the Finance Director</strong> &mdash; Official Fee Structure attached.</span>`
        : `<span style="color:#475569;font-weight:600;">To be advised</span> (Issued by the Office of the Finance Director)`;
    const qrSvg = generateQrSvg(`SVU|ADM|${studentRegNo}|${appRefNo}|${reg.personalEmail || ''}`, 68);
    const qualText = reg.qualification
        ? ` (<strong>${escapeHtml(reg.qualification)}${reg.entryGrade ? ` &mdash; ${escapeHtml(reg.entryGrade)}` : ''}</strong>)`
        : '';

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Offer of Admission — ${escapeHtml(studentRegNo)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 12mm 14mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Montserrat', system-ui, -apple-system, sans-serif;
            background: #e5e7eb;
            color: #0f1b3d;
            font-size: 10.2pt;
            line-height: 1.5;
            padding: 18px 0 36px;
        }
        .toolbar {
            width: 210mm;
            max-width: 96vw;
            margin: 0 auto 14px;
            display: flex;
            justify-content: flex-end;
            gap: 10px;
        }
        .toolbar button {
            font-family: inherit;
            font-weight: 700;
            font-size: 13px;
            padding: 9px 18px;
            border-radius: 8px;
            cursor: pointer;
            border: none;
        }
        .btn-print { background: #1e3a8a; color: #ffffff; }
        .btn-close { background: #ffffff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page {
            width: 210mm;
            min-height: 297mm;
            margin: 0 auto;
            background: #ffffff;
            padding: 15mm 16mm 13mm;
            box-shadow: 0 18px 48px rgba(15, 27, 61, 0.2);
            display: flex;
            flex-direction: column;
        }
        .gold-bar {
            height: 4px;
            background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%);
            margin-bottom: 12px;
        }
        .letterhead {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            padding-bottom: 12px;
            border-bottom: 2px solid #0f1b3d;
        }
        .lh-brand { display: flex; align-items: center; gap: 14px; }
        .lh-seal { width: 72px; height: 72px; display: block; }
        .lh-uni { font-size: 15.5pt; font-weight: 800; letter-spacing: -0.02em; color: #0f1b3d; line-height: 1.15; }
        .lh-office { font-size: 7.8pt; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #b45309; margin-top: 3px; }
        .lh-motto { font-size: 7.5pt; color: #475569; font-style: italic; margin-top: 2px; }
        .lh-contact { text-align: right; font-size: 7.5pt; color: #334155; line-height: 1.5; }
        .ref-row { display: flex; justify-content: space-between; margin: 13px 0 10px; font-size: 8.6pt; }
        .addressee { font-size: 9pt; margin-bottom: 11px; line-height: 1.48; }
        .subject-bar {
            background: #f8fafc;
            border-left: 4px solid #f59e0b;
            padding: 8px 12px;
            font-size: 9.6pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.02em;
            color: #0f1b3d;
            margin-bottom: 12px;
        }
        p.body-p { font-size: 9.1pt; color: #1e293b; margin-bottom: 9px; text-align: justify; }
        table.details { width: 100%; border-collapse: collapse; margin: 10px 0 12px; font-size: 8.4pt; }
        table.details th, table.details td { border: 1px solid #cbd5e1; padding: 6px 9px; text-align: left; vertical-align: top; }
        table.details th {
            background: #f1f5f9;
            color: #0f1b3d;
            font-weight: 700;
            width: 26%;
            text-transform: uppercase;
            font-size: 7.2pt;
            letter-spacing: 0.04em;
        }
        .reg-no-highlight { font-weight: 800; color: #1e3a8a; font-size: 9.6pt; letter-spacing: 0.04em; }
        .section-h {
            font-size: 8.4pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #0f1b3d;
            margin: 8px 0 5px;
        }
        ol.conditions { padding-left: 18px; font-size: 8.4pt; color: #1e293b; line-height: 1.48; margin-bottom: 10px; }
        ol.conditions li { margin-bottom: 3px; }
        .sign-area { display: flex; justify-content: space-between; align-items: flex-end; margin-top: auto; padding-top: 16px; }
        .sig-block { font-size: 8.6pt; line-height: 1.42; }
        .sig-line { width: 170px; border-top: 1.5px solid #0f1b3d; margin: 2px 0 5px; }
        .stamp-wrap { display: flex; align-items: center; gap: 14px; }
        .stamp {
            width: 108px;
            height: 108px;
            border: 2.5px double #1e3a8a;
            border-radius: 50%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            color: #1e3a8a;
            transform: rotate(-10deg);
            font-size: 6.4pt;
            font-weight: 800;
            letter-spacing: 0.06em;
            text-transform: uppercase;
            padding: 8px;
            opacity: 0.9;
        }
        .stamp-mid { border-top: 1px solid #f59e0b; border-bottom: 1px solid #f59e0b; padding: 3px 0; margin: 4px 0; color: #b45309; font-size: 6.9pt; }
        .qr-box { padding: 4px; border: 1px solid #cbd5e1; border-radius: 8px; text-align: center; }
        .qr-box small { display: block; font-size: 6.5pt; color: #64748b; margin-top: 2px; font-weight: 600; }
        .letter-footer {
            margin-top: 12px;
            padding-top: 8px;
            border-top: 1px solid #cbd5e1;
            display: flex;
            justify-content: space-between;
            font-size: 7.2pt;
            color: #64748b;
        }
        @media print {
            body { background: #ffffff; padding: 0; }
            .toolbar { display: none !important; }
            .a4-page { width: auto; min-height: 271mm; padding: 0; box-shadow: none; }
        }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="letterhead">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="Savannah Valley University Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-office">Office of the Registrar &amp; Admissions</div>
                    <div class="lh-motto">Advancing Knowledge, Empowering Futures</div>
                </div>
            </div>
            <div class="lh-contact">
                P.O. Box 14634-00800, Nairobi, Kenya<br>
                Tel: +254 700 100 300<br>
                Email: registrar@svu.ac.ke<br>
                Portal: https://portal.svu.ac.ke
            </div>
        </div>

        <div class="ref-row">
            <div><strong>Our Ref:</strong> ${escapeHtml(officialRef)}</div>
            <div><strong>Date:</strong> ${escapeHtml(issuedDate)}</div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:10px;">
            <div class="addressee" style="margin-bottom:0;flex:1;">
                <strong>${escapeHtml(reg.fullName || 'Applicant')}</strong><br>
                ${reg.nationalId ? `National ID / Passport: ${escapeHtml(reg.nationalId)}<br>` : ''}
                Email: ${escapeHtml(reg.personalEmail || '')}${reg.phone ? ` &nbsp;|&nbsp; Tel: ${escapeHtml(reg.phone)}` : ''}
            </div>
            ${renderPassportPhotoBox(reg.passportPhoto, { width: 82, height: 105, caption: 'Passport Photo' })}
        </div>

        <div class="subject-bar">
            RE: OFFER OF PROVISIONAL ADMISSION &mdash; ${escapeHtml(program)}
        </div>

        <p class="body-p">Dear <strong>${escapeHtml(reg.fullName || 'Applicant')}</strong>,</p>
        <p class="body-p">
            Congratulations! Following the decision of the Admissions Committee, <strong>Savannah Valley University</strong> is pleased to offer you provisional admission to the <strong>${escapeHtml(program)}</strong> programme in the <strong>${escapeHtml(department)}</strong>, commencing in <strong>${escapeHtml(intakeInfo.intakeLabel)}</strong>.
        </p>

        <table class="details">
            <tr>
                <th>Registration Number</th>
                <td class="reg-no-highlight">${escapeHtml(studentRegNo)}</td>
                <th>Application Ref. No.</th>
                <td><strong>${escapeHtml(appRefNo)}</strong></td>
            </tr>
            <tr>
                <th>Admitted Programme</th>
                <td><strong>${escapeHtml(program)}</strong></td>
                <th>Study Mode</th>
                <td>${escapeHtml(reg.studyMode || 'Full-Time (On-Campus)')}</td>
            </tr>
            <tr>
                <th>School / Faculty</th>
                <td>${escapeHtml(department)}</td>
                <th>Duration</th>
                <td>${escapeHtml(intakeInfo.duration)}</td>
            </tr>
            <tr>
                <th>Intake</th>
                <td>${escapeHtml(intakeInfo.intakeLabel)}</td>
                <th>Reporting Date</th>
                <td>${escapeHtml(intakeInfo.reportingDate)}</td>
            </tr>
            <tr>
                <th>Orientation Week</th>
                <td colspan="3"><strong>${escapeHtml(orientationWeek.rangeLabel)}</strong> (Monday&ndash;Friday)</td>
            </tr>
            <tr>
                <th>University Email</th>
                <td><strong>${escapeHtml(reg.schoolEmail || 'Issued upon activation')}</strong></td>
                <th>Registration Deadline</th>
                <td>${escapeHtml(intakeInfo.registrationDeadline)}</td>
            </tr>
            <tr>
                <th>Semester Fees</th>
                <td colspan="3">${feeLineHtml}</td>
            </tr>
        </table>

        <div class="section-h">Conditions of Admission &amp; Reporting Requirements</div>
        <ol class="conditions">
            <li><strong>Document Verification:</strong> Present original academic certificates, National ID or Passport, and two recent passport-size photographs during Orientation Week verification.</li>
            <li><strong>Academic Standing &amp; Authenticity:</strong> This provisional offer is subject to verification of your original academic records against University Senate admission requirements.</li>
            <li><strong>Orientation &amp; Reporting:</strong> Attendance at New Student Orientation (<strong>${escapeHtml(orientationWeek.rangeLabel)}</strong>) is mandatory prior to the commencement of classes on <strong>${escapeHtml(intakeInfo.reportingDate)}</strong>.</li>
            <li><strong>Course Registration &amp; Fees:</strong> Complete your ${escapeHtml(intakeInfo.shortTerm)} course registration via the Student Portal and arrange settlement of your semester fees in accordance with the attached Official Fee Structure by <strong>${escapeHtml(intakeInfo.registrationDeadline)}</strong>.</li>
            <li><strong>University Governance:</strong> Enrollment constitutes acceptance of the Savannah Valley University Charter, Student Handbook, Academic Integrity Policy, and Code of Conduct.</li>
        </ol>

        <p class="body-p">
            We congratulate you on your admission and look forward to welcoming you to Savannah Valley University.
        </p>

        <div class="sign-area">
            <div class="sig-block">
                <p style="margin-bottom:4px;">Yours sincerely,</p>
                <svg width="160" height="38" viewBox="0 0 180 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M8 32 C22 10, 34 8, 30 28 C28 38, 46 18, 56 16 C64 14, 58 32, 72 26 C84 20, 96 12, 102 26 C106 34, 120 20, 134 24 C144 26, 158 18, 172 20" stroke="#0f1b3d" stroke-width="2.2" stroke-linecap="round"/>
                </svg>
                <div class="sig-line"></div>
                <strong>University Registrar</strong><br>
                Office of the University Registrar<br>
                Savannah Valley University
            </div>
            <div class="stamp-wrap">
                ${stampSvg}
                <div class="qr-box">
                    ${qrSvg}
                    <small>Verify Offer</small>
                </div>
            </div>
        </div>

        <div class="letter-footer">
            <span>Reg. No: <strong>${escapeHtml(studentRegNo)}</strong> &middot; Ref: <strong>${escapeHtml(appRefNo)}</strong></span>
            <span>Savannah Valley University &middot; Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printFeeStructure(feeStructure = {}, reg = null, allFeeStructures = []) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=940,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to view or print the Official Fee Structure.');
        return;
    }

    const isSchoolScope = feeStructure.scope === 'school' || !feeStructure.program;
    const school = feeStructure.school || reg?.department || 'Savannah Valley University';
    const program = isSchoolScope ? (reg?.program || `All ${school} Majors`) : (feeStructure.program || reg?.program || 'Programme');
    const academicYear = feeStructure.academicYear || `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`;
    const coursesPerSem = Number(feeStructure.coursesPerSemester) || 5;
    const unitsPerCourse = Number(feeStructure.unitsPerCourse) || 3;
    const unitsPerSem = Number(feeStructure.unitsPerSemester) || (coursesPerSem * unitsPerCourse);
    const totalSemesters = Number(feeStructure.totalSemesters) || 10;
    const billingBasis = feeStructure.billingBasis === 'per_course' ? 'per_course' : 'per_unit';
    const ratePerUnit = Math.max(0, Number(feeStructure.ratePerUnit) || 0);
    const tuition = Math.max(0, Number(feeStructure.tuitionPerSemester) || (
        ratePerUnit > 0 ? (billingBasis === 'per_course' ? ratePerUnit * coursesPerSem : ratePerUnit * unitsPerSem) : 0
    ));
    const costPerCourse = Number(feeStructure.costPerCourse) || (
        ratePerUnit > 0 ? (billingBasis === 'per_course' ? ratePerUnit : ratePerUnit * unitsPerCourse) : Math.round(tuition / coursesPerSem)
    );
    const statutoryFees = Array.isArray(feeStructure.statutoryFees) ? feeStructure.statutoryFees : [];
    const statutoryTotal = statutoryFees.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const totalPerSemester = tuition + statutoryTotal;
    const annualTotal2 = totalPerSemester * 2;
    const annualTotal3 = totalPerSemester * 3;
    const fullProgramTotal = Number(feeStructure.fullProgramTotal) || (totalPerSemester * totalSemesters);
    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const refSlug = String(feeStructure.id || 'SCH').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14);
    const feeRef = `SVU/FIN/${new Date().getFullYear()}/${refSlug}`;
    const intakeInfo = reg ? getAdmissionIntakeInfo(reg.intake || '', program) : null;
    const headingTitle = isSchoolScope
        ? `OFFICIAL SCHOOL FEE STRUCTURE &mdash; ${escapeHtml(school)}`
        : `OFFICIAL PROGRAMME FEE STRUCTURE &mdash; ${escapeHtml(program)}`;
    const tuitionDetail = ratePerUnit > 0
        ? (billingBasis === 'per_course'
            ? `${coursesPerSem} courses &times; ${escapeHtml(formatKES(ratePerUnit))} per course (${unitsPerSem} units/sem)`
            : `${coursesPerSem} courses &times; ${unitsPerCourse} units = ${unitsPerSem} units &times; ${escapeHtml(formatKES(ratePerUnit))} / unit (${escapeHtml(formatKES(costPerCourse))} per course)`)
        : `${coursesPerSem} courses &times; ${unitsPerCourse} units (${unitsPerSem} units per semester)`;

    const feeRows = [
        `<tr>
            <td>1</td>
            <td><strong>Semester Tuition Fee</strong><div style="font-size:7.6pt;color:#475569;">${tuitionDetail}</div></td>
            <td>Tuition</td>
            <td class="num"><strong>${escapeHtml(formatKES(tuition))}</strong></td>
        </tr>`,
        ...statutoryFees.map((f, idx) => `
        <tr>
            <td>${idx + 2}</td>
            <td>${escapeHtml(f.label)}</td>
            <td>Statutory Levy</td>
            <td class="num">${escapeHtml(formatKES(f.amount))}</td>
        </tr>`)
    ].join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Official Fee Structure — ${escapeHtml(isSchoolScope ? school : program)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 12mm 14mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Montserrat', system-ui, -apple-system, sans-serif; background: #e5e7eb; color: #0f1b3d; font-size: 9.8pt; line-height: 1.5; padding: 18px 0 36px; }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 14px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 9px 18px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #1e3a8a; color: #ffffff; }
        .btn-close { background: #ffffff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page { width: 210mm; min-height: 297mm; margin: 0 auto; background: #ffffff; padding: 16mm 17mm 14mm; box-shadow: 0 18px 48px rgba(15, 27, 61, 0.2); display: flex; flex-direction: column; }
        .gold-bar { height: 4px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 12px; }
        .letterhead { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-bottom: 12px; border-bottom: 2px solid #0f1b3d; }
        .lh-brand { display: flex; align-items: center; gap: 14px; }
        .lh-seal { width: 72px; height: 72px; display: block; }
        .lh-uni { font-size: 15.5pt; font-weight: 800; letter-spacing: -0.02em; color: #0f1b3d; line-height: 1.15; }
        .lh-office { font-size: 8pt; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #b45309; margin-top: 3px; }
        .lh-motto { font-size: 7.5pt; color: #475569; font-style: italic; margin-top: 2px; }
        .lh-contact { text-align: right; font-size: 7.5pt; color: #334155; line-height: 1.5; }
        .ref-row { display: flex; justify-content: space-between; margin: 14px 0 12px; font-size: 8.6pt; }
        .subject-bar { background: #f8fafc; border-left: 4px solid #f59e0b; padding: 8px 12px; font-size: 9.8pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.02em; color: #0f1b3d; margin-bottom: 14px; }
        .meta-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 16px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; font-size: 8.5pt; }
        .meta-grid div span { display: block; font-size: 7pt; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
        table.fees { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 8.7pt; }
        table.fees th, table.fees td { border: 1px solid #cbd5e1; padding: 7px 10px; text-align: left; vertical-align: top; }
        table.fees th { background: #0f1b3d; color: #ffffff; font-size: 7.6pt; text-transform: uppercase; letter-spacing: 0.05em; }
        table.fees th.num, table.fees td.num { text-align: right; white-space: nowrap; }
        table.fees tbody tr:nth-child(even) td { background: #f8fafc; }
        .totals-box { margin-left: auto; width: 370px; border: 1.5px solid #0f1b3d; border-radius: 6px; overflow: hidden; margin-bottom: 16px; }
        .total-row { display: flex; justify-content: space-between; padding: 7px 12px; font-size: 8.4pt; border-bottom: 1px solid #e2e8f0; }
        .total-row.primary { background: #0f1b3d; color: #ffffff; font-weight: 800; font-size: 9.6pt; }
        .total-row.annual { background: #fef3c7; color: #78350f; font-weight: 800; border-bottom: none; }
        .pay-box { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #1e3a8a; border-radius: 6px; padding: 10px 14px; font-size: 8.3pt; margin-bottom: 12px; }
        .pay-box h4 { font-size: 8.4pt; text-transform: uppercase; letter-spacing: 0.05em; color: #1e3a8a; margin-bottom: 5px; }
        .notes-box { font-size: 8pt; color: #475569; line-height: 1.55; margin-bottom: 14px; }
        .sign-area { display: flex; justify-content: space-between; align-items: flex-end; margin-top: auto; padding-top: 16px; }
        .sig-block { font-size: 8.6pt; line-height: 1.45; }
        .sig-line { width: 175px; border-top: 1.5px solid #0f1b3d; margin: 22px 0 5px; }
        .letter-footer { margin-top: 12px; padding-top: 8px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 7.2pt; color: #64748b; }
        @media print { body { background: #ffffff; padding: 0; } .toolbar { display: none !important; } .a4-page { width: auto; min-height: 271mm; padding: 0; box-shadow: none; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="letterhead">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="Savannah Valley University Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-office">Office of the Finance Director</div>
                    <div class="lh-motto">Advancing Knowledge, Empowering Futures</div>
                </div>
            </div>
            <div class="lh-contact">
                P.O. Box 14634-00800, Nairobi, Kenya<br>
                Tel: +254 700 100 320 / +254 711 200 450<br>
                Email: finance@svu.ac.ke<br>
                Portal: https://portal.svu.ac.ke
            </div>
        </div>
        <div class="ref-row">
            <div><strong>Our Ref:</strong> ${escapeHtml(feeRef)}</div>
            <div><strong>Date Issued:</strong> ${escapeHtml(issuedDate)}</div>
        </div>
        <div class="subject-bar">${headingTitle}</div>
        <div style="background:#0f1b3d;color:#fde68a;font-size:7.4pt;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;padding:6px 12px;border-radius:5px;margin:-6px 0 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <span>Issued by: Office of the Finance Director &middot; Savannah Valley University</span>
            ${reg ? `<span style="color:#ffffff;">Attached to Offer of Admission &middot; Reg: ${escapeHtml(reg.studentId || reg.referenceNo || 'Pending')}</span>` : `<span style="color:#ffffff;">Official Approved Schedule</span>`}
        </div>
        <div class="meta-grid" style="${isSafePhotoDataUrl(reg?.passportPhoto) ? 'display:flex;justify-content:space-between;align-items:center;gap:14px;' : ''}">
            <div style="${isSafePhotoDataUrl(reg?.passportPhoto) ? 'display:grid;grid-template-columns:repeat(2,1fr);gap:8px 16px;flex:1;' : 'display:contents;'}">
            <div><span>School / Faculty</span><strong>${escapeHtml(school)}</strong></div>
            <div><span>Academic Year</span><strong>${escapeHtml(academicYear)}</strong></div>
            <div><span>Applicable Major</span><strong>${escapeHtml(program)}</strong></div>
            <div><span>Billing Standard</span><strong>${ratePerUnit > 0 ? `${escapeHtml(formatKES(ratePerUnit))} / ${billingBasis === 'per_course' ? 'course' : 'unit'}` : 'Semester Flat Schedule'} (${coursesPerSem} courses &middot; ${unitsPerSem} units)</strong></div>
            ${reg ? `
            <div><span>Student / Applicant</span><strong>${escapeHtml(reg.fullName || 'Applicant')}</strong></div>
            <div><span>Registration Number</span><strong>${escapeHtml(reg.studentId || reg.referenceNo || 'Pending')}</strong></div>
            ${intakeInfo ? `<div><span>Intake Semester</span><strong>${escapeHtml(intakeInfo.intakeLabel)}</strong></div>` : ''}
            ${intakeInfo ? `<div><span>Fee Clearance Deadline</span><strong>${escapeHtml(intakeInfo.registrationDeadline)}</strong></div>` : ''}
            ` : ''}
            </div>
            ${renderPassportPhotoBox(reg?.passportPhoto, { width: 58, height: 74, caption: '' })}
        </div>
        <table class="fees">
            <thead>
                <tr>
                    <th style="width:36px;">#</th>
                    <th>Fee Item / Description</th>
                    <th style="width:120px;">Category</th>
                    <th class="num" style="width:130px;">Amount (KES)</th>
                </tr>
            </thead>
            <tbody>${feeRows}</tbody>
        </table>
        <div class="totals-box">
            <div class="total-row"><span>Cost per 3-Unit Course</span><strong>${escapeHtml(formatKES(costPerCourse))}</strong></div>
            <div class="total-row"><span>Semester Tuition (${unitsPerSem} units)</span><strong>${escapeHtml(formatKES(tuition))}</strong></div>
            <div class="total-row"><span>Total Statutory Levies</span><strong>${escapeHtml(formatKES(statutoryTotal))}</strong></div>
            <div class="total-row primary"><span>Total Payable / Semester</span><span>${escapeHtml(formatKES(totalPerSemester))}</span></div>
            <div class="total-row"><span>Annual (2 Regular / 3 Full Sem.)</span><strong>${escapeHtml(formatKES(annualTotal2))} / ${escapeHtml(formatKES(annualTotal3))}</strong></div>
            <div class="total-row annual"><span>Est. Full Programme (${totalSemesters} Sem. · 50 Courses)</span><span>${escapeHtml(formatKES(fullProgramTotal))}</span></div>
        </div>
        <div class="pay-box">
            <h4>Official Fee Payment Channels &amp; Finance Contacts</h4>
            <p>All fees are payable exclusively through official Savannah Valley University accounts. Always quote your <strong>Student Registration Number${reg?.studentId ? ` (${escapeHtml(reg.studentId)})` : ''}</strong> as the payment reference:</p>
            <ul style="padding-left:18px;margin-top:5px;">
                <li><strong>M-Pesa Paybill:</strong> <code>400222</code> &middot; Account: <em>Your Registration Number</em></li>
                <li><strong>Bank Deposit / EFT:</strong> KCB Bank Kenya (Nairobi Branch) &middot; Account: <code>1104829510</code> (Savannah Valley University Fees Collection Account)</li>
                <li><strong>Finance Helpdesk:</strong> +254 700 100 320 / +254 711 200 450 &middot; finance@svu.ac.ke</li>
            </ul>
        </div>
        ${Array.isArray(allFeeStructures) && allFeeStructures.filter((f) => f.scope === 'school').length > 0 ? `
        <div style="margin-bottom:14px;break-inside:avoid;">
            <div style="font-size:8pt;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:#0f1b3d;margin-bottom:6px;padding-bottom:3px;border-bottom:1.5px solid #f59e0b;">All Savannah Valley University Schools &mdash; Fee Summary (KES / Semester)</div>
            <table class="fees" style="font-size:7.6pt;margin-bottom:0;">
                <thead>
                    <tr>
                        <th>School</th>
                        <th class="num">1 Unit</th>
                        <th class="num">Tuition (15u)</th>
                        <th class="num">Statutory</th>
                        <th class="num">Total / Sem</th>
                    </tr>
                </thead>
                <tbody>
                    ${allFeeStructures.filter((f) => f.scope === 'school').map((sf) => {
                        const isMine = sf.id === feeStructure.id || (sf.schoolId && sf.schoolId === feeStructure.schoolId);
                        return `<tr style="${isMine ? 'background:#fef3c7 !important;font-weight:700;' : ''}">
                            <td>${escapeHtml(sf.school || sf.schoolId)}${isMine ? ' <strong>(Selected)</strong>' : ''}</td>
                            <td class="num">${escapeHtml(formatKES(sf.ratePerUnit || 0))}</td>
                            <td class="num">${escapeHtml(formatKES(sf.tuitionPerSemester || 0))}</td>
                            <td class="num">${escapeHtml(formatKES(sf.statutoryTotal || 0))}</td>
                            <td class="num"><strong>${escapeHtml(formatKES(sf.totalPerSemester || 0))}</strong></td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>
        </div>
        ` : ''}
        <div class="notes-box">
            <strong>Important Fee Notes:</strong><br>
            1. Fees are billed per semester across the three-semester academic calendar (Spring: Jan&ndash;Apr, Summer: May&ndash;Aug, Fall: Sep&ndash;Dec).<br>
            2. ${feeStructure.notes ? escapeHtml(feeStructure.notes) : 'Tuition and statutory levies are subject to periodic review by the University Council. Payment plans may be arranged with the Finance Director prior to the registration deadline.'}<br>
            3. Upload your M-Pesa confirmation code or bank slip in the SVU Campus Portal for verification and financial clearance.
        </div>
        <div class="sign-area">
            <div class="sig-block">
                <div class="sig-line"></div>
                <strong>Finance Director</strong><br>
                Office of the Finance Director<br>
                Savannah Valley University<br>
                finance@svu.ac.ke
            </div>
            <div style="text-align:right;font-size:7.6pt;color:#64748b;">
                Academic Year: <strong>${escapeHtml(academicYear)}</strong><br>
                Status: <strong style="color:#059669;">Official Approved Schedule</strong>
            </div>
        </div>
        <div class="letter-footer">
            <span>Ref: <strong>${escapeHtml(feeRef)}</strong> &middot; School: <strong>${escapeHtml(school)}</strong></span>
            <span>Savannah Valley University &middot; Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printMajorCurriculum(major = {}, school = null, feeStructure = null) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=980,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to print the Programme Curriculum.');
        return;
    }

    const schoolName = school?.name || major.schoolName || 'Savannah Valley University';
    const courses = Array.isArray(major.courses) ? major.courses : [];
    const totalCourses = courses.length;
    const totalUnits = courses.reduce((sum, c) => sum + (Number(c.units) || 3), 0);
    const totalSemesters = Number(major.totalSemesters) || 10;
    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const fee = feeStructure || major.feeStructure || null;

    const semBlocks = [];
    for (let sem = 1; sem <= totalSemesters; sem += 1) {
        const semCourses = courses.filter((c) => Number(c.semesterNumber) === sem);
        const semUnits = semCourses.reduce((s, c) => s + (Number(c.units) || 3), 0);
        semBlocks.push(`
            <div class="sem-card">
                <div class="sem-head">
                    <span>Semester ${sem}</span>
                    <span>${semCourses.length} courses &middot; ${semUnits} units</span>
                </div>
                <table>
                    <thead><tr><th style="width:74px;">Code</th><th>Course Title</th><th style="width:66px;">Type</th><th class="num" style="width:42px;">Units</th></tr></thead>
                    <tbody>
                        ${semCourses.map((c) => `
                            <tr>
                                <td><strong>${escapeHtml(c.code)}</strong></td>
                                <td>${escapeHtml(c.title)}</td>
                                <td>${escapeHtml(c.category || 'Major')}</td>
                                <td class="num">${escapeHtml(String(c.units || 3))}</td>
                            </tr>
                        `).join('') || '<tr><td colspan="4" style="color:#64748b;">No courses assigned yet.</td></tr>'}
                    </tbody>
                </table>
            </div>
        `);
    }

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Curriculum — ${escapeHtml(major.name || 'Major')}</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 10mm 11mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Montserrat', system-ui, sans-serif; background: #e5e7eb; color: #0f1b3d; font-size: 8.2pt; line-height: 1.38; padding: 16px 0 32px; }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 8px 16px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #1e3a8a; color: #fff; }
        .btn-close { background: #fff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page { width: 210mm; min-height: 297mm; margin: 0 auto; background: #fff; padding: 11mm 12mm; box-shadow: 0 18px 48px rgba(15,27,61,0.18); }
        .gold-bar { height: 4px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 10px; }
        .lh { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f1b3d; padding-bottom: 9px; margin-bottom: 10px; }
        .lh-brand { display: flex; align-items: center; gap: 12px; }
        .lh-seal { width: 58px; height: 58px; }
        .lh-uni { font-size: 14pt; font-weight: 800; color: #0f1b3d; }
        .lh-sub { font-size: 7.4pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #b45309; }
        .lh-meta { text-align: right; font-size: 7.2pt; color: #475569; line-height: 1.45; }
        .title-band { background: #f8fafc; border-left: 4px solid #f59e0b; padding: 7px 11px; margin-bottom: 9px; }
        .title-band h1 { font-size: 11.5pt; font-weight: 800; color: #0f1b3d; }
        .title-band p { font-size: 7.8pt; color: #475569; margin-top: 2px; }
        .stats-bar { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-bottom: 10px; }
        .stat { border: 1px solid #cbd5e1; border-radius: 5px; padding: 5px 7px; text-align: center; background: #f8fafc; }
        .stat span { display: block; font-size: 6.4pt; text-transform: uppercase; color: #64748b; font-weight: 700; }
        .stat strong { font-size: 9pt; color: #1e3a8a; font-weight: 800; }
        .sem-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .sem-card { border: 1px solid #cbd5e1; border-radius: 5px; overflow: hidden; break-inside: avoid; }
        .sem-head { background: #0f1b3d; color: #fff; padding: 4px 8px; display: flex; justify-content: space-between; font-size: 7.5pt; font-weight: 700; }
        table { width: 100%; border-collapse: collapse; font-size: 6.9pt; }
        th, td { border-top: 1px solid #e2e8f0; padding: 3px 5px; text-align: left; vertical-align: top; }
        th { background: #f1f5f9; font-weight: 700; font-size: 6.3pt; text-transform: uppercase; color: #334155; }
        th.num, td.num { text-align: right; }
        .fee-strip { margin-top: 10px; padding: 8px 11px; border: 1px solid #cbd5e1; border-left: 4px solid #1e3a8a; background: #eff6ff; border-radius: 5px; display: flex; justify-content: space-between; align-items: center; font-size: 7.6pt; break-inside: avoid; }
        .sign-footer { margin-top: 10px; padding-top: 7px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 6.9pt; color: #64748b; }
        @media print { body { background: #fff; padding: 0; } .toolbar { display: none !important; } .a4-page { width: auto; min-height: auto; padding: 0; box-shadow: none; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="SVU Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-sub">Office of the Registrar &middot; Official Programme Curriculum</div>
                </div>
            </div>
            <div class="lh-meta">
                ${escapeHtml(schoolName)}<br>
                Code: <strong>${escapeHtml(major.code || 'SVU')}</strong> &middot; ${escapeHtml(major.degreeLevel || 'Undergraduate')}<br>
                Issued: ${escapeHtml(issuedDate)}
            </div>
        </div>

        <div class="title-band">
            <h1>${escapeHtml(major.name || 'Major Programme')}</h1>
            <p>${escapeHtml(major.description || 'Structured 10-semester academic roadmap designed for graduation mastery.')}</p>
        </div>

        <div class="stats-bar">
            <div class="stat"><span>Total Courses</span><strong>${totalCourses} / 50</strong></div>
            <div class="stat"><span>Total Units</span><strong>${totalUnits} / 150</strong></div>
            <div class="stat"><span>Per Semester</span><strong>5 Courses</strong></div>
            <div class="stat"><span>Units / Course</span><strong>3 Units</strong></div>
            <div class="stat"><span>Duration</span><strong>${totalSemesters} Semesters</strong></div>
        </div>

        <div class="sem-grid">${semBlocks.join('')}</div>

        ${fee ? `
        <div class="fee-strip">
            <div>
                <strong>Official ${escapeHtml(schoolName)} Fee Schedule (${escapeHtml(fee.academicYear || '2026/2027')}):</strong><br>
                ${fee.ratePerUnit ? `${escapeHtml(formatKES(fee.ratePerUnit))} / unit (${escapeHtml(formatKES(fee.costPerCourse || fee.ratePerUnit * 3))} per 3-unit course) &middot; ` : ''}
                Tuition: ${escapeHtml(formatKES(fee.tuitionPerSemester))} + Statutory: ${escapeHtml(formatKES(fee.statutoryTotal))}
            </div>
            <div style="text-align:right;">
                <strong style="font-size:9pt;color:#0f1b3d;">${escapeHtml(formatKES(fee.totalPerSemester))} / sem</strong><br>
                <span>Est. Full Programme: ${escapeHtml(formatKES(fee.fullProgramTotal || fee.totalPerSemester * 10))}</span>
            </div>
        </div>` : ''}

        <div class="sign-footer">
            <span>Graduation Requirement: Complete all <strong>50 courses (150 units)</strong> &middot; 5 courses (15 units) per semester</span>
            <span>Savannah Valley University &middot; Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printFullProspectus({ schools = [], majors = [], feeStructures = [] } = {}) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=980,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to print the Official Academic Prospectus.');
        return;
    }

    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const schoolSections = schools.map((school, idx) => {
        const sMajors = majors.filter((m) => String(m.schoolId || '').toLowerCase() === String(school.id || '').toLowerCase());
        const sFee = feeStructures.find(
            (f) => f.scope === 'school' && (
                String(f.schoolId || '').toLowerCase() === String(school.id || '').toLowerCase() ||
                String(f.school || '').trim().toLowerCase() === String(school.name || '').trim().toLowerCase()
            )
        ) || school.feeStructure || null;

        return `
            <div class="school-block">
                <div class="school-head">
                    <div>
                        <div class="school-kicker">School ${idx + 1} &middot; ${escapeHtml(school.code || '')}</div>
                        <h2>${escapeHtml(school.name)}</h2>
                        <p>${escapeHtml(school.description || '')}</p>
                    </div>
                    <div class="school-dean">Dean: <strong>${escapeHtml(school.dean || 'TBA')}</strong><br>${escapeHtml(school.email || '')}</div>
                </div>
                <table class="tbl">
                    <thead><tr><th style="width:72px;">Code</th><th>Major / Degree Programme</th><th style="width:105px;">Level</th><th class="num" style="width:92px;">Courses</th><th class="num" style="width:82px;">Units</th></tr></thead>
                    <tbody>
                        ${sMajors.map((m) => `
                            <tr>
                                <td><strong>${escapeHtml(m.code)}</strong></td>
                                <td><strong>${escapeHtml(m.name)}</strong><div style="font-size:6.8pt;color:#475569;">${escapeHtml(m.description || '')}</div></td>
                                <td>${escapeHtml(m.degreeLevel || 'Undergraduate')}</td>
                                <td class="num">${escapeHtml(String(m.courseCount ?? (m.courses || []).length))} / 50</td>
                                <td class="num">${escapeHtml(String(m.totalUnits ?? ((m.courses || []).length * 3)))}</td>
                            </tr>
                        `).join('') || '<tr><td colspan="5">Majors to be published by the Office of the Registrar.</td></tr>'}
                    </tbody>
                </table>
                ${sFee ? `
                    <div class="fee-summary">
                        <span><strong>Official School Fee Structure (${escapeHtml(sFee.academicYear || '2026/2027')}):</strong>
                        ${sFee.ratePerUnit ? `${escapeHtml(formatKES(sFee.ratePerUnit))} / unit &middot; ` : ''}
                        Tuition ${escapeHtml(formatKES(sFee.tuitionPerSemester))} + Statutory ${escapeHtml(formatKES(sFee.statutoryTotal))}</span>
                        <strong>${escapeHtml(formatKES(sFee.totalPerSemester))} / Semester</strong>
                    </div>
                ` : '<div class="fee-summary is-pending">Official Fee Structure: Pending publication by Student Finance.</div>'}
            </div>
        `;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Official Academic Prospectus &amp; Fee Guide</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 12mm 13mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Montserrat', system-ui, sans-serif; background: #e5e7eb; color: #0f1b3d; font-size: 8.8pt; line-height: 1.45; padding: 16px 0 36px; }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 8px 16px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #1e3a8a; color: #fff; }
        .btn-close { background: #fff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page { width: 210mm; margin: 0 auto; background: #fff; padding: 14mm 15mm; box-shadow: 0 18px 48px rgba(15,27,61,0.18); }
        .gold-bar { height: 4px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 12px; }
        .lh { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f1b3d; padding-bottom: 11px; margin-bottom: 14px; }
        .lh-brand { display: flex; align-items: center; gap: 13px; }
        .lh-seal { width: 66px; height: 66px; }
        .lh-uni { font-size: 15.5pt; font-weight: 800; color: #0f1b3d; }
        .lh-sub { font-size: 7.8pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #b45309; }
        .lh-meta { text-align: right; font-size: 7.5pt; color: #475569; line-height: 1.48; }
        .intro { background: #0f1b3d; color: #fff; padding: 14px 16px; border-radius: 8px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; gap: 14px; }
        .intro h1 { font-size: 13pt; font-weight: 800; color: #fde68a; }
        .intro p { font-size: 8pt; color: rgba(255,255,255,0.88); margin-top: 3px; }
        .intro-stats { text-align: right; font-size: 7.6pt; white-space: nowrap; color: #fde68a; font-weight: 700; }
        .school-block { border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; margin-bottom: 14px; break-inside: avoid; }
        .school-head { background: #f8fafc; border-bottom: 1px solid #cbd5e1; padding: 10px 13px; display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
        .school-kicker { font-size: 6.8pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #b45309; }
        .school-head h2 { font-size: 10.6pt; font-weight: 800; color: #0f1b3d; margin: 2px 0; }
        .school-head p { font-size: 7.4pt; color: #475569; }
        .school-dean { font-size: 7.2pt; color: #334155; text-align: right; white-space: nowrap; }
        table.tbl { width: 100%; border-collapse: collapse; font-size: 7.8pt; }
        table.tbl th, table.tbl td { border-top: 1px solid #e2e8f0; padding: 6px 9px; text-align: left; vertical-align: top; }
        table.tbl th { background: #0f1b3d; color: #fff; font-size: 6.8pt; text-transform: uppercase; letter-spacing: 0.04em; }
        table.tbl th.num, table.tbl td.num { text-align: right; white-space: nowrap; }
        .fee-summary { background: #eff6ff; border-top: 1px solid #bfdbfe; padding: 7px 11px; display: flex; justify-content: space-between; font-size: 7.6pt; color: #1e3a8a; }
        .fee-summary.is-pending { background: #fefce8; color: #92400e; border-top-color: #fde68a; }
        .footer { margin-top: 14px; padding-top: 8px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 7.2pt; color: #64748b; }
        @media print { body { background: #fff; padding: 0; } .toolbar { display: none !important; } .a4-page { width: auto; padding: 0; box-shadow: none; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 Prospectus</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="SVU Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-sub">Academic Prospectus &amp; Official Fee Guide</div>
                </div>
            </div>
            <div class="lh-meta">
                P.O. Box 14634-00800, Nairobi, Kenya<br>
                admissions@svu.ac.ke &middot; registrar@svu.ac.ke<br>
                Issued: ${escapeHtml(issuedDate)}
            </div>
        </div>
        <div class="intro">
            <div>
                <h1>Schools, Majors &amp; Graduation Standard</h1>
                <p>Explore all ${schools.length} academic schools and ${majors.length} degree majors at Savannah Valley University. Apply online through the Campus Portal.</p>
            </div>
            <div class="intro-stats">
                50 Courses / Major<br>
                3 Units / Course<br>
                5 Courses (15 Units) / Sem<br>
                3 Semesters / Year
            </div>
        </div>
        ${schoolSections}
        <div class="footer">
            <span>Three-Semester Calendar: Spring (Jan&ndash;Apr) &middot; Summer (May&ndash;Aug) &middot; Fall (Sep&ndash;Dec)</span>
            <span>Savannah Valley University &middot; Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printFullCoursesSheet({ courses = [], schools = [], filterLabel = 'All 5 Schools & Majors' } = {}) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=980,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to download or print the Complete Courses Sheet.');
        return;
    }

    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const uniqueSchools = new Set(courses.map((c) => c.schoolId || c.schoolName).filter(Boolean));
    const uniqueMajors = new Set(courses.map((c) => c.majorId || c.majorName).filter(Boolean));

    // Group by School -> Major
    const schoolMap = new Map();
    for (const c of courses) {
        const sKey = c.schoolName || 'Savannah Valley University';
        if (!schoolMap.has(sKey)) {
            const meta = schools.find((s) => s.name === sKey || s.id === c.schoolId);
            schoolMap.set(sKey, { name: sKey, code: c.schoolCode || meta?.code || '', majors: new Map() });
        }
        const sEntry = schoolMap.get(sKey);
        const mKey = c.majorName || 'General';
        if (!sEntry.majors.has(mKey)) {
            sEntry.majors.set(mKey, { name: mKey, code: c.majorCode || '', courses: [] });
        }
        sEntry.majors.get(mKey).courses.push(c);
    }

    const sectionsHtml = [...schoolMap.values()].map((sGroup) => {
        const majorBlocks = [...sGroup.majors.values()].map((mGroup) => {
            const sorted = [...mGroup.courses].sort(
                (a, b) => (Number(a.semesterNumber) || 1) - (Number(b.semesterNumber) || 1) || String(a.code || '').localeCompare(String(b.code || ''))
            );
            const totalUnits = sorted.reduce((sum, item) => sum + (Number(item.units) || 3), 0);
            return `
                <div class="major-block">
                    <div class="major-head">
                        <span><strong>${escapeHtml(mGroup.name)}</strong> ${mGroup.code ? `<code>(${escapeHtml(mGroup.code)})</code>` : ''}</span>
                        <span>${sorted.length} courses &middot; ${totalUnits} units</span>
                    </div>
                    <table>
                        <thead>
                            <tr>
                                <th style="width:52px;">Sem</th>
                                <th style="width:76px;">Code</th>
                                <th>Course Title</th>
                                <th style="width:94px;">Category</th>
                                <th class="num" style="width:48px;">Units</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${sorted.map((c) => `
                                <tr>
                                    <td>Sem ${escapeHtml(String(c.semesterNumber || 1))}</td>
                                    <td><strong>${escapeHtml(c.code)}</strong></td>
                                    <td>${escapeHtml(c.title)}</td>
                                    <td>${escapeHtml(c.category || 'Major')}</td>
                                    <td class="num">${escapeHtml(String(c.units || 3))}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }).join('');

        return `
            <section class="school-sec">
                <div class="school-bar">
                    <span>${sGroup.code ? `${escapeHtml(sGroup.code)} &mdash; ` : ''}${escapeHtml(sGroup.name)}</span>
                    <span>${sGroup.majors.size} Major${sGroup.majors.size === 1 ? '' : 's'}</span>
                </div>
                ${majorBlocks}
            </section>
        `;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Complete Courses Sheet</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 10mm 11mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Montserrat', system-ui, sans-serif; background: #e5e7eb; color: #0f1b3d; font-size: 7.9pt; line-height: 1.38; padding: 16px 0 32px; }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 8px 16px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #1e3a8a; color: #fff; }
        .btn-close { background: #fff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page { width: 210mm; margin: 0 auto; background: #fff; padding: 11mm 12mm; box-shadow: 0 18px 48px rgba(15,27,61,0.18); }
        .gold-bar { height: 4px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 10px; }
        .lh { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f1b3d; padding-bottom: 9px; margin-bottom: 10px; }
        .lh-brand { display: flex; align-items: center; gap: 12px; }
        .lh-seal { width: 60px; height: 60px; }
        .lh-uni { font-size: 14.5pt; font-weight: 800; color: #0f1b3d; }
        .lh-sub { font-size: 7.5pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #b45309; }
        .lh-meta { text-align: right; font-size: 7.2pt; color: #475569; line-height: 1.45; }
        .stats-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-bottom: 10px; }
        .stat { border: 1px solid #cbd5e1; border-radius: 5px; padding: 6px 8px; text-align: center; background: #f8fafc; }
        .stat span { display: block; font-size: 6.4pt; text-transform: uppercase; color: #64748b; font-weight: 700; }
        .stat strong { font-size: 9.6pt; color: #1e3a8a; font-weight: 800; }
        .filter-note { font-size: 7.4pt; color: #334155; background: #eff6ff; border-left: 3px solid #f59e0b; padding: 5px 9px; margin-bottom: 11px; }
        .school-sec { margin-bottom: 13px; }
        .school-bar { background: #0f1b3d; color: #fde68a; padding: 6px 10px; border-radius: 5px 5px 0 0; display: flex; justify-content: space-between; font-size: 8.8pt; font-weight: 800; }
        .major-block { border: 1px solid #cbd5e1; border-top: none; margin-bottom: 8px; break-inside: avoid; }
        .major-head { background: #f1f5f9; padding: 4px 9px; display: flex; justify-content: space-between; font-size: 7.7pt; color: #0f1b3d; border-bottom: 1px solid #cbd5e1; }
        .major-head code { font-weight: 700; color: #1e3a8a; }
        table { width: 100%; border-collapse: collapse; font-size: 6.95pt; }
        th, td { border-top: 1px solid #e2e8f0; padding: 3px 6px; text-align: left; vertical-align: top; }
        th { background: #f8fafc; font-weight: 700; font-size: 6.4pt; text-transform: uppercase; color: #475569; }
        tr:nth-child(even) td { background: #fcfcfd; }
        th.num, td.num { text-align: right; }
        .footer { margin-top: 12px; padding-top: 7px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 7pt; color: #64748b; }
        @media print { body { background: #fff; padding: 0; } .toolbar { display: none !important; } .a4-page { width: auto; padding: 0; box-shadow: none; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="SVU Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-sub">Office of the Registrar &middot; Master Courses Offered Sheet</div>
                </div>
            </div>
            <div class="lh-meta">
                P.O. Box 14634-00800, Nairobi, Kenya<br>
                registrar@svu.ac.ke &middot; admissions@svu.ac.ke<br>
                Issued: ${escapeHtml(issuedDate)}
            </div>
        </div>
        <div class="stats-bar">
            <div class="stat"><span>Courses Listed</span><strong>${courses.length}</strong></div>
            <div class="stat"><span>Schools</span><strong>${uniqueSchools.size}</strong></div>
            <div class="stat"><span>Majors</span><strong>${uniqueMajors.size}</strong></div>
            <div class="stat"><span>Academic Standard</span><strong>3 Units &middot; 5/Sem</strong></div>
        </div>
        <div class="filter-note"><strong>Selection:</strong> ${escapeHtml(filterLabel)} &nbsp;&middot;&nbsp; Each major requires 50 courses (150 units) across 10 semesters for graduation.</div>
        ${sectionsHtml || '<p>No courses match the current filter.</p>'}
        <div class="footer">
            <span>Savannah Valley University &middot; Official Courses Catalog Sheet</span>
            <span>Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printAllSchoolsFeeStructure({ feeStructures = [], schools = [] } = {}) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=960,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to view or print the All-Schools Fee Structure.');
        return;
    }

    const schoolFees = (feeStructures || []).filter((f) => f.scope === 'school' && f.published !== false);
    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const year = `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`;

    const summaryRows = schoolFees.map((f, idx) => {
        const units = Number(f.unitsPerSemester) || 15;
        const courses = Number(f.coursesPerSemester) || 5;
        const perCourse = Number(f.costPerCourse) || Math.round((Number(f.tuitionPerSemester) || 0) / courses);
        const total = Number(f.totalPerSemester) || 0;
        return `
            <tr>
                <td>${idx + 1}</td>
                <td><strong>${escapeHtml(f.school || f.schoolId)}</strong></td>
                <td class="num">${escapeHtml(formatKES(f.ratePerUnit || 0))}</td>
                <td class="num">${escapeHtml(formatKES(perCourse))}</td>
                <td class="num">${escapeHtml(formatKES(f.tuitionPerSemester || 0))}</td>
                <td class="num">${escapeHtml(formatKES(f.statutoryTotal || 0))}</td>
                <td class="num"><strong>${escapeHtml(formatKES(total))}</strong></td>
                <td class="num">${escapeHtml(formatKES(f.fullProgramTotal || total * 10))}</td>
            </tr>
        `;
    }).join('');

    const schoolBreakdowns = schoolFees.map((f) => {
        const units = Number(f.unitsPerSemester) || 15;
        const courses = Number(f.coursesPerSemester) || 5;
        const statutory = Array.isArray(f.statutoryFees) ? f.statutoryFees : [];
        const matchedSchool = (schools || []).find((s) => s.id === f.schoolId);
        return `
            <section class="school-sec">
                <div class="school-bar">
                    <span>${escapeHtml(f.school || f.schoolId)}${matchedSchool?.code ? ` (${escapeHtml(matchedSchool.code)})` : ''}</span>
                    <span>1 Unit @ ${escapeHtml(formatKES(f.ratePerUnit || 0))} &middot; Total: ${escapeHtml(formatKES(f.totalPerSemester || 0))} / Sem</span>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Fee Item / Description</th>
                            <th style="width:155px;">Category / Basis</th>
                            <th class="num" style="width:130px;">Amount (KES)</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><strong>Semester Tuition Fee</strong> (${courses} courses &times; 3 units = ${units} units @ ${escapeHtml(formatKES(f.ratePerUnit || 0))}/unit)</td>
                            <td>Tuition</td>
                            <td class="num"><strong>${escapeHtml(formatKES(f.tuitionPerSemester || 0))}</strong></td>
                        </tr>
                        ${statutory.map((s) => `
                            <tr>
                                <td>${escapeHtml(s.label)}</td>
                                <td>Statutory Levy</td>
                                <td class="num">${escapeHtml(formatKES(s.amount))}</td>
                            </tr>
                        `).join('')}
                        <tr class="subtotal-row">
                            <td colspan="2" style="text-align:right;"><strong>Total Payable Per Semester (${escapeHtml(f.academicYear || year)})</strong></td>
                            <td class="num"><strong>${escapeHtml(formatKES(f.totalPerSemester || 0))}</strong></td>
                        </tr>
                    </tbody>
                </table>
                ${f.notes ? `<div class="school-note">Note: ${escapeHtml(f.notes)}</div>` : ''}
            </section>
        `;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Official University Fee Structure — All Schools (${escapeHtml(year)})</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 11mm 12mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Montserrat', system-ui, sans-serif; background: #e5e7eb; color: #0f1b3d; font-size: 8.5pt; line-height: 1.42; padding: 16px 0 32px; }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 8px 16px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #1e3a8a; color: #fff; }
        .btn-close { background: #fff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page { width: 210mm; margin: 0 auto; background: #fff; padding: 13mm 14mm; box-shadow: 0 18px 48px rgba(15,27,61,0.18); }
        .gold-bar { height: 5px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 10px; }
        .lh { display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #0f1b3d; padding-bottom: 10px; margin-bottom: 11px; gap: 12px; }
        .lh-brand { display: flex; align-items: center; gap: 12px; }
        .lh-seal { width: 64px; height: 64px; }
        .lh-uni { font-size: 14.5pt; font-weight: 800; color: #0f1b3d; }
        .lh-sub { font-size: 7.5pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #b45309; margin-top: 2px; }
        .lh-meta { text-align: right; font-size: 7.2pt; color: #334155; line-height: 1.5; }
        .title-bar { background: #0f1b3d; color: #fde68a; padding: 7px 12px; border-radius: 5px; display: flex; justify-content: space-between; font-size: 9pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 11px; }
        .sec-h { font-size: 8.4pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #1e3a8a; border-bottom: 2px solid #f59e0b; padding-bottom: 3px; margin: 12px 0 7px; }
        table { width: 100%; border-collapse: collapse; font-size: 7.4pt; margin-bottom: 8px; }
        th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; vertical-align: top; }
        th { background: #0f1b3d; color: #fff; font-size: 6.5pt; text-transform: uppercase; letter-spacing: 0.04em; }
        th.num, td.num { text-align: right; white-space: nowrap; }
        tr:nth-child(even) td { background: #f8fafc; }
        .subtotal-row td { background: #fef3c7 !important; color: #78350f; }
        .school-sec { margin-bottom: 11px; break-inside: avoid; }
        .school-bar { background: #1e3a8a; color: #fde68a; padding: 5px 9px; border-radius: 4px 4px 0 0; display: flex; justify-content: space-between; font-size: 8pt; font-weight: 800; }
        .school-note { font-size: 6.9pt; color: #475569; padding: 2px 6px; font-style: italic; }
        .pay-box { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #f59e0b; border-radius: 6px; padding: 9px 12px; font-size: 7.6pt; margin-top: 12px; break-inside: avoid; }
        .pay-box h4 { font-size: 7.8pt; text-transform: uppercase; color: #0f1b3d; margin-bottom: 4px; }
        .footer { margin-top: 14px; padding-top: 7px; border-top: 1.5px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 7pt; color: #64748b; }
        @media print { body { background: #fff; padding: 0; } .toolbar { display: none !important; } .a4-page { width: auto; padding: 0; box-shadow: none; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save Complete Fee Schedule (PDF)</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="SVU Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-sub">Office of the Finance Director</div>
                    <div style="font-size:7.2pt;color:#64748b;font-style:italic;">Advancing Knowledge, Empowering Futures</div>
                </div>
            </div>
            <div class="lh-meta">
                P.O. Box 14634-00800, Nairobi, Kenya<br>
                Tel: +254 700 100 320 / +254 711 200 450<br>
                Email: finance@svu.ac.ke<br>
                Issued: ${escapeHtml(issuedDate)}
            </div>
        </div>

        <div class="title-bar">
            <span>Official Fee Structure &mdash; All ${schoolFees.length} Academic Schools</span>
            <span>AY ${escapeHtml(year)}</span>
        </div>

        <div class="sec-h">At-a-Glance Comparison Across All Schools (5 Courses &times; 3 Units = 15 Units / Semester)</div>
        <table>
            <thead>
                <tr>
                    <th style="width:24px;">#</th>
                    <th>Academic School</th>
                    <th class="num">1 Unit Rate</th>
                    <th class="num">Per Course (3u)</th>
                    <th class="num">Tuition (15u)</th>
                    <th class="num">Statutory Fees</th>
                    <th class="num">Total / Sem</th>
                    <th class="num">Full 10 Sem.</th>
                </tr>
            </thead>
            <tbody>${summaryRows || '<tr><td colspan="8">No published fee structures yet.</td></tr>'}</tbody>
        </table>

        <div class="sec-h">Itemized Tuition &amp; Statutory Fee Breakdown By School</div>
        ${schoolBreakdowns}

        <div class="pay-box">
            <h4>Official Payment Channels &amp; Student Finance Office Contacts</h4>
            <p><strong>M-Pesa Paybill:</strong> <code>400222</code> &nbsp;|&nbsp; <strong>Account:</strong> Your Student Registration Number</p>
            <p><strong>Bank Transfer / EFT:</strong> KCB Bank Kenya (Nairobi Branch) &middot; Account Name: Savannah Valley University Fees Collection Account &middot; A/C: <code>1104829510</code></p>
            <p><strong>Enquiries:</strong> Tel: +254 700 100 320 / +254 711 200 450 &nbsp;|&nbsp; Email: finance@svu.ac.ke</p>
        </div>

        <div class="footer">
            <span>Savannah Valley University &middot; Official Approved Fee Schedule (${escapeHtml(year)})</span>
            <span>Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printFacultyDirectory({ schools = [], lecturers = [], courses = [], filterLabel = 'All Schools' } = {}) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=940,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to view or print the Faculty & Adjunct Directory.');
        return;
    }

    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const facultyCount = lecturers.filter((l) => l.employmentType !== 'adjunct').length;
    const adjunctCount = lecturers.filter((l) => l.employmentType === 'adjunct').length;

    const groupedSchools = schools
        .map((school) => ({
            school,
            members: lecturers.filter((l) => String(l.schoolId || '').toLowerCase() === String(school.id || '').toLowerCase())
        }))
        .filter((g) => g.members.length > 0);

    const sectionsHtml = groupedSchools.map(({ school, members }) => {
        const sFac = members.filter((m) => m.employmentType !== 'adjunct').length;
        const sAdj = members.filter((m) => m.employmentType === 'adjunct').length;
        const rows = members.map((l) => {
            const assigned = courses.filter((c) => c.lecturerId === l.id || (c.lecturer && l.name && c.lecturer.toLowerCase() === l.name.toLowerCase()));
            const isAdj = l.employmentType === 'adjunct';
            return `
                <tr>
                    <td><strong>${escapeHtml(l.name)}</strong><br><span style="color:#64748b;">${escapeHtml(l.title || '')}</span></td>
                    <td>${escapeHtml(l.email || '—')}</td>
                    <td><span class="badge ${isAdj ? 'badge-adj' : 'badge-fac'}">${isAdj ? 'Adjunct' : 'Full-Time Faculty'}</span></td>
                    <td>${escapeHtml(l.specialization || '—')}</td>
                    <td>${assigned.length ? escapeHtml(assigned.map((c) => c.code).join(', ')) : '<span style="color:#94a3b8;">Unassigned</span>'}</td>
                </tr>
            `;
        }).join('');

        return `
            <section class="school-sec">
                <div class="school-bar">
                    <span>${escapeHtml(school.name)} (${escapeHtml(school.code)})</span>
                    <span>${sFac} Full-Time &middot; ${sAdj} Adjunct</span>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th style="width:24%;">Lecturer &amp; Title</th>
                            <th style="width:20%;">University Email</th>
                            <th style="width:15%;">Appointment</th>
                            <th style="width:25%;">Specialization</th>
                            <th style="width:16%;">Assigned Courses</th>
                        </tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </section>
        `;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Official Faculty &amp; Adjunct Lecturers Directory</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 11mm 12mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Montserrat', system-ui, sans-serif; background: #e5e7eb; color: #0f1b3d; font-size: 8.2pt; line-height: 1.4; padding: 16px 0 32px; }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 8px 16px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #1e3a8a; color: #fff; }
        .btn-close { background: #fff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page { width: 210mm; margin: 0 auto; background: #fff; padding: 12mm 13mm; box-shadow: 0 18px 48px rgba(15,27,61,0.18); }
        .gold-bar { height: 4px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 10px; }
        .lh { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f1b3d; padding-bottom: 9px; margin-bottom: 11px; }
        .lh-brand { display: flex; align-items: center; gap: 12px; }
        .lh-seal { width: 58px; height: 58px; }
        .lh-uni { font-size: 14pt; font-weight: 800; color: #0f1b3d; }
        .lh-sub { font-size: 7.4pt; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #b45309; }
        .lh-meta { text-align: right; font-size: 7.2pt; color: #475569; line-height: 1.45; }
        .stats-bar { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 11px; }
        .stat { border: 1px solid #cbd5e1; border-radius: 6px; padding: 7px 8px; text-align: center; background: #f8fafc; }
        .stat span { display: block; font-size: 6.4pt; text-transform: uppercase; color: #64748b; font-weight: 700; }
        .stat strong { font-size: 10.5pt; color: #1e3a8a; font-weight: 800; }
        .filter-note { font-size: 7.5pt; color: #334155; background: #eff6ff; border-left: 3px solid #f59e0b; padding: 6px 10px; margin-bottom: 12px; }
        .school-sec { margin-bottom: 14px; break-inside: avoid; }
        .school-bar { background: #0f1b3d; color: #fde68a; padding: 6px 10px; border-radius: 5px 5px 0 0; display: flex; justify-content: space-between; font-size: 8.8pt; font-weight: 800; }
        table { width: 100%; border-collapse: collapse; border: 1px solid #cbd5e1; border-top: none; font-size: 7.3pt; }
        th, td { border-top: 1px solid #e2e8f0; padding: 5px 7px; text-align: left; vertical-align: top; }
        th { background: #f1f5f9; font-weight: 700; font-size: 6.5pt; text-transform: uppercase; color: #475569; }
        tr:nth-child(even) td { background: #fcfcfd; }
        .badge { display: inline-block; font-size: 6.4pt; font-weight: 800; padding: 2px 6px; border-radius: 99px; text-transform: uppercase; }
        .badge-fac { background: #dbeafe; color: #1e3a8a; }
        .badge-adj { background: #fef3c7; color: #92400e; }
        .footer { margin-top: 14px; padding-top: 7px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 7pt; color: #64748b; }
        @media print { body { background: #fff; padding: 0; } .toolbar { display: none !important; } .a4-page { width: auto; padding: 0; box-shadow: none; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="SVU Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-sub">Office of the Registrar &middot; Official Faculty &amp; Adjunct Lecturers Directory</div>
                </div>
            </div>
            <div class="lh-meta">
                P.O. Box 14634-00800, Nairobi, Kenya<br>
                registrar@svu.ac.ke &middot; svu.ac.ke<br>
                Issued: ${escapeHtml(issuedDate)}
            </div>
        </div>
        <div class="stats-bar">
            <div class="stat"><span>Total Academic Staff</span><strong>${lecturers.length}</strong></div>
            <div class="stat"><span>Full-Time Faculty</span><strong>${facultyCount}</strong></div>
            <div class="stat"><span>Adjunct Lecturers</span><strong>${adjunctCount}</strong></div>
            <div class="stat"><span>Schools</span><strong>${groupedSchools.length}</strong></div>
        </div>
        <div class="filter-note"><strong>Directory Scope:</strong> ${escapeHtml(filterLabel)} &nbsp;&middot;&nbsp; Official roster maintained by the Office of the Registrar.</div>
        ${sectionsHtml || '<p>No lecturers match the current filter.</p>'}
        <div class="footer">
            <span>Savannah Valley University &middot; Office of the Registrar</span>
            <span>Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

function formatCalRange(startDate, endDate) {
    const fmt = (iso) => {
        if (!iso) return '';
        const d = new Date(`${iso}T00:00:00`);
        if (Number.isNaN(d.getTime())) return String(iso);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    const s = fmt(startDate);
    if (!endDate || endDate === startDate) return s;
    return `${s} – ${fmt(endDate)}`;
}

function getCalBadgeStyle(category = '') {
    const map = {
        Orientation: 'background:#fef3c7;color:#92400e;border:1px solid #f59e0b;',
        Registration: 'background:#dbeafe;color:#1e3a8a;border:1px solid #93c5fd;',
        Academic: 'background:#f1f5f9;color:#0f1b3d;border:1px solid #cbd5e1;',
        Finance: 'background:#ecfdf5;color:#065f46;border:1px solid #6ee7b7;',
        Examinations: 'background:#fee2e2;color:#991b1b;border:1px solid #fca5a5;',
        Grading: 'background:#ede9fe;color:#5b21b6;border:1px solid #c4b5fd;',
        'Campus Event': 'background:#e0f2fe;color:#075985;border:1px solid #7dd3fc;',
        'Public Holiday': 'background:#ffe4e6;color:#9f1239;border:1px solid #fda4af;',
        'Recess / Break': 'background:#fef9c3;color:#854d0e;border:1px solid #facc15;',
        Graduation: 'background:#0f1b3d;color:#fde68a;border:1px solid #f59e0b;'
    };
    return map[category] || map.Academic;
}

export function printOrientationProgram(orientation = {}, reg = null) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=980,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to print the 5-Day Orientation Program.');
        return;
    }

    const safeOri = orientation && Array.isArray(orientation.days) ? orientation : { days: [] };
    const program = reg?.program || '';
    const intakeInfo = getAdmissionIntakeInfo(reg?.intake || '', program);
    const week = getOrientationWeekDates(intakeInfo);
    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const stampSvg = buildOfficialRegistrarStampSvg(new Date().toISOString(), 'ORIENTATION');

    const dayAccents = [
        'linear-gradient(90deg,#0f1b3d 0%,#1e3a8a 100%)',
        'linear-gradient(90deg,#1e3a8a 0%,#2563eb 100%)',
        'linear-gradient(90deg,#b45309 0%,#d97706 100%)',
        'linear-gradient(90deg,#1e3a8a 0%,#0f1b3d 100%)',
        'linear-gradient(90deg,#0f1b3d 0%,#b45309 100%)'
    ];

    const daysHtml = (safeOri.days || []).map((day, idx) => {
        const dated = week.days[idx];
        const sessions = Array.isArray(day.sessions) ? day.sessions : [];
        return `
        <div class="day-card">
            <div class="day-head" style="background:${dayAccents[idx % dayAccents.length]};">
                <div>
                    <span class="day-pill">${escapeHtml(day.dayLabel || `Day ${idx + 1}`)} &middot; ${escapeHtml(day.weekday || dated?.weekday || '')}</span>
                    <h3>${escapeHtml(day.theme || '')}</h3>
                </div>
                <div class="day-date">${escapeHtml(dated ? dated.shortDate : '')}</div>
            </div>
            ${day.summary ? `<div class="day-summary">${escapeHtml(day.summary)}</div>` : ''}
            <table class="ori-tbl">
                <thead>
                    <tr>
                        <th style="width:94px;">Time</th>
                        <th>Session / Activity</th>
                        <th style="width:142px;">Venue</th>
                        <th style="width:138px;">Facilitating Office</th>
                    </tr>
                </thead>
                <tbody>
                    ${sessions.map((s) => `
                        <tr>
                            <td class="time-cell">${escapeHtml(s.startTime)} &ndash; ${escapeHtml(s.endTime)}</td>
                            <td>
                                <strong>${escapeHtml(s.title)}</strong>
                                ${s.description ? `<div class="sess-desc">${escapeHtml(s.description)}</div>` : ''}
                            </td>
                            <td>${escapeHtml(s.venue)}</td>
                            <td>${escapeHtml(s.office)}</td>
                        </tr>
                    `).join('') || '<tr><td colspan="4" style="color:#64748b;">Sessions to be announced.</td></tr>'}
                </tbody>
            </table>
        </div>`;
    }).join('');

    const checklistHtml = (safeOri.reportingChecklist || []).map((item) => `<li>${escapeHtml(item)}</li>`).join('');
    const contactsHtml = (safeOri.contacts || []).map((c) => `
        <div class="contact-card">
            <strong>${escapeHtml(c.office)}</strong>
            <span>${escapeHtml(c.phone)} &middot; ${escapeHtml(c.email)}</span>
            <em>${escapeHtml(c.location || '')}</em>
        </div>
    `).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU 5-Day Orientation Program — ${escapeHtml(intakeInfo.shortTerm)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 10mm 11mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Montserrat', system-ui, sans-serif; background: #e5e7eb; color: #0f1b3d; font-size: 8.6pt; line-height: 1.42; padding: 16px 0 36px; }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 9px 18px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #1e3a8a; color: #fff; }
        .btn-close { background: #fff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page { width: 210mm; margin: 0 auto; background: #fff; padding: 12mm 13mm; box-shadow: 0 18px 48px rgba(15,27,61,0.18); }
        .gold-bar { height: 5px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 10px; border-radius: 2px; }
        .lh { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f1b3d; padding-bottom: 10px; margin-bottom: 12px; }
        .lh-brand { display: flex; align-items: center; gap: 12px; }
        .lh-seal { width: 64px; height: 64px; }
        .lh-uni { font-size: 15pt; font-weight: 800; color: #0f1b3d; letter-spacing: -0.02em; }
        .lh-sub { font-size: 7.4pt; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; color: #b45309; margin-top: 2px; }
        .lh-contact { text-align: right; font-size: 7.2pt; color: #334155; line-height: 1.48; }
        .hero-banner { background: linear-gradient(135deg, #0f1b3d 0%, #1e3a8a 100%); color: #fff; padding: 14px 16px; border-radius: 8px; border-left: 5px solid #f59e0b; margin-bottom: 11px; }
        .hero-kicker { font-size: 6.9pt; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #fde68a; }
        .hero-banner h1 { font-size: 13.5pt; font-weight: 800; margin: 3px 0; color: #fff; }
        .hero-banner p { font-size: 7.9pt; color: rgba(255,255,255,0.88); }
        .meta-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 11px; }
        .meta-box { background: #fef3c7; border: 1px solid #f59e0b; border-radius: 6px; padding: 7px 10px; }
        .meta-box span { display: block; font-size: 6.4pt; text-transform: uppercase; letter-spacing: 0.07em; color: #92400e; font-weight: 800; }
        .meta-box strong { font-size: 8.2pt; color: #0f1b3d; font-weight: 800; }
        .welcome-box { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 4px solid #1e3a8a; border-radius: 6px; padding: 9px 12px; font-size: 7.9pt; color: #1e293b; margin-bottom: 12px; }
        .day-card { border: 1px solid #cbd5e1; border-radius: 7px; overflow: hidden; margin-bottom: 12px; break-inside: avoid; }
        .day-head { color: #fff; padding: 9px 12px; display: flex; justify-content: space-between; align-items: center; gap: 10px; }
        .day-pill { display: inline-block; background: rgba(253,230,138,0.22); border: 1px solid #fde68a; color: #fde68a; font-size: 6.6pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; padding: 2px 7px; border-radius: 99px; margin-bottom: 3px; }
        .day-head h3 { font-size: 9.8pt; font-weight: 800; color: #fff; }
        .day-date { font-size: 7.8pt; font-weight: 800; color: #fde68a; white-space: nowrap; }
        .day-summary { background: #f8fafc; border-bottom: 1px solid #e2e8f0; padding: 5px 12px; font-size: 7.4pt; color: #334155; font-style: italic; }
        table.ori-tbl { width: 100%; border-collapse: collapse; font-size: 7.4pt; }
        table.ori-tbl th, table.ori-tbl td { border-top: 1px solid #e2e8f0; padding: 5.5px 8px; text-align: left; vertical-align: top; }
        table.ori-tbl th { background: #f1f5f9; font-size: 6.5pt; text-transform: uppercase; letter-spacing: 0.05em; color: #334155; font-weight: 800; }
        table.ori-tbl tr:nth-child(even) td { background: #fcfcfd; }
        .time-cell { font-weight: 800; color: #1e3a8a; white-space: nowrap; }
        .sess-desc { font-size: 6.8pt; color: #475569; margin-top: 2px; line-height: 1.35; }
        .lower-grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 11px; margin-top: 12px; break-inside: avoid; }
        .panel { border: 1px solid #cbd5e1; border-radius: 7px; overflow: hidden; }
        .panel-head { background: #0f1b3d; color: #fde68a; font-size: 7.5pt; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; padding: 6px 10px; }
        .panel-body { padding: 8px 11px; font-size: 7.3pt; }
        .checklist { padding-left: 16px; line-height: 1.5; color: #1e293b; }
        .checklist li { margin-bottom: 3px; }
        .contact-card { border-bottom: 1px solid #e2e8f0; padding: 4px 0; }
        .contact-card:last-child { border-bottom: none; }
        .contact-card strong { display: block; color: #0f1b3d; font-size: 7.3pt; }
        .contact-card span { display: block; color: #1e3a8a; font-size: 6.9pt; font-weight: 600; }
        .contact-card em { color: #64748b; font-size: 6.6pt; font-style: normal; }
        .sign-area { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 16px; padding-top: 10px; border-top: 1.5px solid #0f1b3d; break-inside: avoid; }
        .sig-block { font-size: 7.8pt; line-height: 1.45; }
        .sig-line { width: 160px; border-top: 1.5px solid #0f1b3d; margin: 18px 0 4px; }
        .footer { margin-top: 10px; padding-top: 6px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 6.9pt; color: #64748b; }
        @media print { body { background: #fff; padding: 0; } .toolbar { display: none !important; } .a4-page { width: auto; padding: 0; box-shadow: none; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="SVU Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-sub">${escapeHtml(safeOri.issuedBy || 'Office of the Registrar & Dean of Students')}</div>
                </div>
            </div>
            <div class="lh-contact">
                P.O. Box 14634-00800, Nairobi, Kenya<br>
                Tel: +254 700 100 300 &middot; registrar@svu.ac.ke<br>
                Issued: ${escapeHtml(issuedDate)}
            </div>
        </div>

        <div class="hero-banner">
            <div class="hero-kicker">Official Pre-Reporting Induction Schedule &middot; ${escapeHtml(intakeInfo.intakeLabel)}</div>
            <h1>${escapeHtml(safeOri.title || 'New Students’ 5-Day Orientation Program')}</h1>
            <p>${escapeHtml(safeOri.subtitle || 'Monday to Friday — First Week Immediately Prior to Reporting & Classes')}</p>
        </div>

        <div class="meta-strip" style="${isSafePhotoDataUrl(reg?.passportPhoto) ? 'grid-template-columns:1fr 1fr 1fr auto;align-items:center;' : ''}">
            <div class="meta-box"><span>Orientation Week (Mon &ndash; Fri)</span><strong>${escapeHtml(week.rangeLabel)}</strong></div>
            <div class="meta-box"><span>Official Reporting &amp; Classes Begin</span><strong>${escapeHtml(intakeInfo.reportingDate)}</strong></div>
            <div class="meta-box"><span>${reg ? 'Student / Reg. No.' : 'Dress Code'}</span><strong>${reg ? `${escapeHtml(reg.fullName || 'Applicant')} (${escapeHtml(reg.studentId || reg.referenceNo || 'Pending')})` : escapeHtml(safeOri.dressCode || 'Smart Casual')}</strong></div>
            ${renderPassportPhotoBox(reg?.passportPhoto, { width: 48, height: 62, caption: '' })}
        </div>

        <div class="welcome-box">
            <strong style="color:#0f1b3d;">Welcome Message:</strong> ${escapeHtml(safeOri.welcomeMessage || '')}
            ${safeOri.dressCode && reg ? `<div style="margin-top:4px;font-size:7.3pt;color:#475569;"><strong>Dress Code:</strong> ${escapeHtml(safeOri.dressCode)}</div>` : ''}
        </div>

        ${daysHtml}

        <div class="lower-grid">
            <div class="panel">
                <div class="panel-head">Mandatory Reporting Checklist &mdash; What to Bring</div>
                <div class="panel-body"><ol class="checklist">${checklistHtml}</ol></div>
            </div>
            <div class="panel">
                <div class="panel-head">Key Campus Support Contacts</div>
                <div class="panel-body">${contactsHtml}</div>
            </div>
        </div>

        <div class="sign-area">
            <div class="sig-block">
                <div class="sig-line"></div>
                <strong>University Registrar</strong><br>
                Office of the University Registrar<br>
                Savannah Valley University &middot; registrar@svu.ac.ke
            </div>
            <div>${stampSvg}</div>
        </div>

        <div class="footer">
            <span>Savannah Valley University &middot; 5-Day Orientation Program (${escapeHtml(intakeInfo.shortTerm)})</span>
            <span>Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}

export function printAcademicCalendar(calendar = {}) {
    const origin = window.location.origin;
    const printWin = window.open('', '_blank', 'width=980,height=980');
    if (!printWin) {
        alert('Please allow pop-ups for this site to print the Full-Year Academic Calendar.');
        return;
    }

    const events = Array.isArray(calendar.events) ? [...calendar.events] : [];
    events.sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));
    const academicYear = calendar.academicYear || '2026/2027';
    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const stampSvg = buildOfficialRegistrarStampSvg(new Date().toISOString(), 'OFFICIAL');

    const trimesters = ['Fall 2026', 'Spring 2027', 'Summer 2027'];
    for (const ev of events) {
        if (ev.trimester && !trimesters.includes(ev.trimester)) trimesters.push(ev.trimester);
    }
    const trimMeta = {
        'Fall 2026': 'Trimester 1 · September – December 2026 (14 Weeks)',
        'Spring 2027': 'Trimester 2 · January – April 2027 (14 Weeks)',
        'Summer 2027': 'Trimester 3 · May – August 2027 (14 Weeks)'
    };
    const categories = ['Orientation', 'Registration', 'Academic', 'Finance', 'Examinations', 'Grading', 'Campus Event', 'Public Holiday', 'Recess / Break', 'Graduation'];
    const legendHtml = categories.map((cat) => `<span class="cat-pill" style="${getCalBadgeStyle(cat)}">${escapeHtml(cat)}</span>`).join('');

    const sectionsHtml = trimesters.map((trim) => {
        const rows = events.filter((e) => String(e.trimester || '') === trim);
        if (rows.length === 0) return '';
        return `
        <div class="trim-block">
            <div class="trim-head">
                <div>
                    <span class="trim-kicker">${escapeHtml(trimMeta[trim] || 'Academic Trimester')}</span>
                    <h2>${escapeHtml(trim)}</h2>
                </div>
                <div class="trim-count">${rows.length} key dates</div>
            </div>
            <table class="cal-tbl">
                <thead>
                    <tr>
                        <th style="width:142px;">Date(s)</th>
                        <th style="width:102px;">Category</th>
                        <th>Event / Academic Milestone &amp; Details</th>
                        <th style="width:120px;">Applies To</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows.map((ev) => {
                        const rowCls = ev.category === 'Recess / Break' ? 'row-recess' : (ev.category === 'Public Holiday' ? 'row-holiday' : (ev.category === 'Graduation' ? 'row-grad' : ''));
                        return `
                        <tr class="${rowCls}">
                            <td class="date-cell">${escapeHtml(formatCalRange(ev.startDate, ev.endDate))}</td>
                            <td><span class="cat-pill" style="${getCalBadgeStyle(ev.category)}">${escapeHtml(ev.category)}</span></td>
                            <td>
                                <strong>${escapeHtml(ev.title)}</strong>
                                ${ev.description ? `<div class="ev-desc">${escapeHtml(ev.description)}</div>` : ''}
                            </td>
                            <td style="font-size:6.8pt;color:#475569;">${escapeHtml(ev.audience || 'All Students')}</td>
                        </tr>`;
                    }).join('')}
                </tbody>
            </table>
        </div>`;
    }).join('');

    const notesHtml = (Array.isArray(calendar.notes) ? calendar.notes : []).map((n) => `<li>${escapeHtml(n)}</li>`).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Full-Year Academic Calendar — ${escapeHtml(academicYear)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 10mm 11mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Montserrat', system-ui, sans-serif; background: #e5e7eb; color: #0f1b3d; font-size: 8.5pt; line-height: 1.4; padding: 16px 0 36px; }
        .toolbar { width: 210mm; max-width: 96vw; margin: 0 auto 12px; display: flex; justify-content: flex-end; gap: 10px; }
        .toolbar button { font-family: inherit; font-weight: 700; font-size: 13px; padding: 9px 18px; border-radius: 8px; cursor: pointer; border: none; }
        .btn-print { background: #1e3a8a; color: #fff; }
        .btn-close { background: #fff; color: #0f1b3d; border: 1px solid #cbd5e1 !important; }
        .a4-page { width: 210mm; margin: 0 auto; background: #fff; padding: 12mm 13mm; box-shadow: 0 18px 48px rgba(15,27,61,0.18); }
        .gold-bar { height: 5px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 10px; border-radius: 2px; }
        .lh { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f1b3d; padding-bottom: 10px; margin-bottom: 12px; }
        .lh-brand { display: flex; align-items: center; gap: 12px; }
        .lh-seal { width: 64px; height: 64px; }
        .lh-uni { font-size: 15pt; font-weight: 800; color: #0f1b3d; }
        .lh-sub { font-size: 7.4pt; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; color: #b45309; margin-top: 2px; }
        .lh-contact { text-align: right; font-size: 7.2pt; color: #334155; line-height: 1.48; }
        .hero-banner { background: linear-gradient(135deg, #0f1b3d 0%, #1e3a8a 100%); color: #fff; padding: 14px 16px; border-radius: 8px; border-left: 5px solid #f59e0b; margin-bottom: 11px; }
        .hero-kicker { font-size: 6.9pt; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #fde68a; }
        .hero-banner h1 { font-size: 13.5pt; font-weight: 800; margin: 3px 0; }
        .hero-banner p { font-size: 7.9pt; color: rgba(255,255,255,0.88); }
        .tri-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px; }
        .tri-card { border: 1px solid #cbd5e1; border-top: 3px solid #1e3a8a; border-radius: 6px; padding: 7px 10px; background: #f8fafc; }
        .tri-card.is-gold { border-top-color: #f59e0b; }
        .tri-card span { display: block; font-size: 6.4pt; font-weight: 800; text-transform: uppercase; color: #64748b; }
        .tri-card strong { font-size: 8.6pt; color: #0f1b3d; }
        .legend { display: flex; flex-wrap: wrap; gap: 4px 6px; margin-bottom: 12px; padding: 7px 9px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; align-items: center; }
        .legend-lbl { font-size: 6.6pt; font-weight: 800; text-transform: uppercase; color: #475569; margin-right: 4px; }
        .cat-pill { display: inline-block; font-size: 6.2pt; font-weight: 800; padding: 2px 6px; border-radius: 99px; white-space: nowrap; }
        .trim-block { border: 1px solid #cbd5e1; border-radius: 7px; overflow: hidden; margin-bottom: 14px; }
        .trim-head { background: #0f1b3d; color: #fff; padding: 8px 12px; display: flex; justify-content: space-between; align-items: center; }
        .trim-kicker { display: block; font-size: 6.5pt; font-weight: 700; color: #fde68a; text-transform: uppercase; letter-spacing: 0.08em; }
        .trim-head h2 { font-size: 10.6pt; font-weight: 800; }
        .trim-count { font-size: 7.2pt; font-weight: 700; color: #fde68a; background: rgba(253,230,138,0.16); border: 1px solid rgba(253,230,138,0.5); padding: 2px 8px; border-radius: 99px; }
        table.cal-tbl { width: 100%; border-collapse: collapse; font-size: 7.3pt; }
        table.cal-tbl th, table.cal-tbl td { border-top: 1px solid #e2e8f0; padding: 5px 8px; text-align: left; vertical-align: top; }
        table.cal-tbl th { background: #f1f5f9; font-size: 6.4pt; text-transform: uppercase; letter-spacing: 0.05em; color: #334155; font-weight: 800; }
        .date-cell { font-weight: 700; color: #1e3a8a; white-space: nowrap; font-size: 7pt; }
        .ev-desc { font-size: 6.7pt; color: #475569; margin-top: 2px; line-height: 1.35; }
        tr.row-recess td { background: #fefce8 !important; }
        tr.row-holiday td { background: #fff1f2 !important; }
        tr.row-grad td { background: #eff6ff !important; }
        .notes-panel { border: 1px solid #cbd5e1; border-left: 4px solid #f59e0b; background: #f8fafc; border-radius: 6px; padding: 9px 13px; margin-top: 10px; break-inside: avoid; }
        .notes-panel h4 { font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.06em; color: #0f1b3d; margin-bottom: 4px; }
        .notes-panel ul { padding-left: 16px; font-size: 7.1pt; color: #334155; line-height: 1.5; }
        .sign-area { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 14px; padding-top: 10px; border-top: 1.5px solid #0f1b3d; break-inside: avoid; }
        .sig-block { font-size: 7.8pt; line-height: 1.45; }
        .sig-line { width: 160px; border-top: 1.5px solid #0f1b3d; margin: 18px 0 4px; }
        .footer { margin-top: 10px; padding-top: 6px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 6.9pt; color: #64748b; }
        @media print { body { background: #fff; padding: 0; } .toolbar { display: none !important; } .a4-page { width: auto; padding: 0; box-shadow: none; } }
    </style>
</head>
<body>
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                <img src="${origin}/assets/images/svu-seal.svg" alt="SVU Seal" class="lh-seal">
                <div>
                    <div class="lh-uni">SAVANNAH VALLEY UNIVERSITY</div>
                    <div class="lh-sub">${escapeHtml(calendar.issuedBy || 'Office of the Registrar & Academic Affairs')}</div>
                </div>
            </div>
            <div class="lh-contact">
                P.O. Box 14634-00800, Nairobi, Kenya<br>
                Tel: +254 700 100 300 &middot; registrar@svu.ac.ke<br>
                Issued: ${escapeHtml(issuedDate)}
            </div>
        </div>

        <div class="hero-banner">
            <div class="hero-kicker">Approved by University Senate &middot; Trimester Academic Year ${escapeHtml(academicYear)}</div>
            <h1>${escapeHtml(calendar.title || `${academicYear} Full-Year Trimester Academic Calendar`)}</h1>
            <p>${escapeHtml(calendar.subtitle || 'September – August · Fall, Spring & Summer Trimesters')}</p>
        </div>

        <div class="tri-strip">
            <div class="tri-card"><span>Trimester 1 · Fall</span><strong>September – December 2026</strong></div>
            <div class="tri-card is-gold"><span>Trimester 2 · Spring</span><strong>January – April 2027</strong></div>
            <div class="tri-card"><span>Trimester 3 · Summer</span><strong>May – August 2027</strong></div>
        </div>

        <div class="legend"><span class="legend-lbl">Key:</span>${legendHtml}</div>

        ${sectionsHtml}

        ${notesHtml ? `
        <div class="notes-panel">
            <h4>Official Academic Calendar Notes</h4>
            <ul>${notesHtml}</ul>
        </div>` : ''}

        <div class="sign-area">
            <div class="sig-block">
                <div class="sig-line"></div>
                <strong>University Registrar</strong><br>
                Office of the University Registrar<br>
                Savannah Valley University &middot; registrar@svu.ac.ke
            </div>
            <div>${stampSvg}</div>
        </div>

        <div class="footer">
            <span>Savannah Valley University &middot; Academic Calendar ${escapeHtml(academicYear)} (Sept &ndash; Aug)</span>
            <span>Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;

    printWin.document.open();
    printWin.document.write(html);
    printWin.document.close();
}
