/* ===========================
   ADMISSIONS CRITERIA & OFFICIAL A4 LETTER GENERATOR
   Savannah Valley University — Office of the Registrar
   =========================== */

const crypto = require('crypto');

function escapeHtml(val) {
    return String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function isSafePhotoDataUrl(val = '') {
    const str = String(val || '').trim();
    return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(str);
}

function buildPassportPhotoHtml(photoUrl, { width = 86, height = 110, caption = 'Passport Photo' } = {}) {
    if (!isSafePhotoDataUrl(photoUrl)) return '';
    return `<div style="flex-shrink:0;text-align:center;">
        <img src="${escapeHtml(photoUrl)}" alt="Student Passport Photograph" style="width:${width}px;height:${height}px;object-fit:cover;display:block;border:2px solid #0f1b3d;outline:1.5px solid #f59e0b;outline-offset:1px;border-radius:4px;background:#ffffff;">
        ${caption ? `<div style="font-size:5.8pt;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:#475569;margin-top:3px;">${escapeHtml(caption)}</div>` : ''}
    </div>`;
}

function isPostgraduateProgram(program = '') {
    return /\b(msc|mba|ma|phd|master|postgraduate)\b/i.test(String(program || ''));
}

function evaluateAdmissionCriteria({ role = 'student', program = '', qualification = '', entryGrade = '' } = {}) {
    if (role !== 'student') {
        return {
            eligible: true,
            label: 'Staff / Faculty Application',
            reason: 'Subject to HR & Academic Board verification.'
        };
    }

    const q = String(qualification || '').trim();
    const g = String(entryGrade || '').trim();
    if (!q || !g) {
        return {
            eligible: false,
            label: 'Incomplete Qualifications',
            reason: 'Entry qualification and grade are required to verify admissions criteria.'
        };
    }

    if (isPostgraduateProgram(program)) {
        const ok = q === "Bachelor's Degree" &&
            ['First Class', 'Second Class Upper', 'Second Class Lower (with experience)'].includes(g);
        return ok
            ? {
                eligible: true,
                label: 'Meets Admission Criteria',
                reason: `Satisfies postgraduate entry requirement (${q} — ${g}).`
            }
            : {
                eligible: false,
                label: 'Below Minimum Criteria',
                reason: 'Postgraduate programs require a recognized Bachelor\'s Degree (First Class, Second Class Upper, or Lower with experience).'
            };
    }

    if (q === 'KCSE') {
        const passing = ['A', 'A-', 'B+', 'B', 'B-', 'C+'];
        return passing.includes(g)
            ? {
                eligible: true,
                label: 'Meets Admission Criteria',
                reason: `Meets minimum undergraduate entry grade (KCSE ${g}, minimum C+).`
            }
            : {
                eligible: false,
                label: 'Below Minimum Criteria',
                reason: `KCSE ${g} is below the minimum C+ direct degree entry requirement (consider Diploma / Bridging pathway).`
            };
    }

    if (q === 'A-Level / IB') {
        const passing = ['2+ Principal Passes', 'IB 28+ Points', 'Distinction / Merit'];
        return passing.includes(g)
            ? {
                eligible: true,
                label: 'Meets Admission Criteria',
                reason: `Meets international undergraduate requirement (${q} — ${g}).`
            }
            : {
                eligible: false,
                label: 'Below Minimum Criteria',
                reason: 'Minimum 2 Principal Passes or 28 IB points required.'
            };
    }

    if (q === 'Diploma') {
        const passing = ['Distinction', 'Credit'];
        return passing.includes(g)
            ? {
                eligible: true,
                label: 'Meets Admission Criteria',
                reason: `Meets Diploma-to-Degree entry requirement (${q} — ${g}).`
            }
            : {
                eligible: false,
                label: 'Below Minimum Criteria',
                reason: 'Diploma holders require at least a Credit or Distinction pass.'
            };
    }

    if (q === "Bachelor's Degree") {
        return {
            eligible: true,
            label: 'Meets Admission Criteria',
            reason: `Holds a recognized ${q} (${g}).`
        };
    }

    return {
        eligible: false,
        label: 'Manual Review Required',
        reason: `Review submitted qualification (${q} — ${g}).`
    };
}

function formatKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

function formatOfficialRef(appRefNo = '', fallbackYear = new Date().getFullYear()) {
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
    const day = d.getDay(); // 0=Sun, 1=Mon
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
        reportingDateObj = getNthMonday(year, 0, 2); // 2nd Monday of January
    } else if (key === 'summer') {
        termName = 'Summer';
        monthsLabel = 'May – August';
        const mayFirstIsMonday = new Date(year, 4, 1).getDay() === 1;
        reportingDateObj = getNthMonday(year, 4, mayFirstIsMonday ? 2 : 1);
    } else {
        termName = 'Fall';
        monthsLabel = 'September – December';
        reportingDateObj = getNthMonday(year, 8, 1); // 1st Monday of September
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

function getUpcomingSemesters(refDate = new Date(), count = 3) {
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

function getIntakeDetails(requestedIntake = '', program = '', refDate = new Date()) {
    const base = refDate instanceof Date && !Number.isNaN(refDate.getTime()) ? refDate : new Date(refDate);
    const today = Number.isNaN(base.getTime()) ? new Date() : new Date(base.getFullYear(), base.getMonth(), base.getDate());
    const postgrad = isPostgraduateProgram(program);
    const duration = postgrad ? '2 Academic Years (4 Semesters)' : '4 Academic Years (10 Trimesters)';

    const clean = String(requestedIntake || '').trim();
    const match = clean.match(/\b(spring|summer|fall)\s*(20\d{2})\b/i);

    if (match) {
        const candidate = buildSemesterEntry(match[1], Number(match[2]));
        if (candidate.reportingDateObj > today) {
            return {
                ...candidate,
                duration,
                rolledForward: false
            };
        }
    }

    const next = getUpcomingSemesters(today, 1)[0];
    return {
        ...next,
        duration,
        rolledForward: Boolean(match)
    };
}

/**
 * Computes Monday (Day 1) through Friday (Day 5) immediately preceding the reporting Monday.
 */
function getOrientationWeekDates(intakeInfo = {}) {
    const reporting = intakeInfo?.reportingDateObj instanceof Date && !Number.isNaN(intakeInfo.reportingDateObj.getTime())
        ? intakeInfo.reportingDateObj
        : getIntakeDetails('', '').reportingDateObj;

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
    return {
        days,
        startDate: start.isoDate,
        endDate: end.isoDate,
        rangeLabel
    };
}

function formatStampDate(dateInput) {
    const d = dateInput ? new Date(dateInput) : new Date();
    const safe = Number.isNaN(d.getTime()) ? new Date() : d;
    const day = String(safe.getDate()).padStart(2, '0');
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    return `${day} ${months[safe.getMonth()]} ${safe.getFullYear()}`;
}

/**
 * Vector SVG Official Registrar Rubber Stamp with automatic dispatch date
 * and calligraphic signature embedded directly inside the stamp.
 */
function buildOfficialRegistrarStampSvg(dateInput) {
    const stampDate = formatStampDate(dateInput);
    const uid = Math.random().toString(36).slice(2, 7);
    return `<svg width="154" height="154" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Official Registrar Stamp dated ${escapeHtml(stampDate)}" style="transform:rotate(-8deg);display:block;flex-shrink:0;">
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
        <text x="100" y="75" text-anchor="middle" fill="#1e3a8a" font-family="Montserrat, Arial, sans-serif" font-size="12.5" font-weight="800" letter-spacing="1.6">ADMITTED</text>
        <line x1="51" y1="82" x2="149" y2="82" stroke="#b45309" stroke-width="1.6"/>
        <rect x="52" y="85" width="96" height="22" rx="3" fill="rgba(245,158,11,0.12)"/>
        <text x="100" y="100.5" text-anchor="middle" fill="#b45309" font-family="Montserrat, Arial, sans-serif" font-size="11.2" font-weight="800" letter-spacing="1.1">${escapeHtml(stampDate)}</text>
        <line x1="51" y1="110" x2="149" y2="110" stroke="#b45309" stroke-width="1.6"/>
        <path d="M62 128 C70 113, 77 112, 75 125 C74 132, 84 119, 90 118 C95 117, 92 129, 100 125 C106 121, 114 115, 118 125 C121 130, 129 120, 138 122" fill="none" stroke="#0f1b3d" stroke-width="2.1" stroke-linecap="round"/>
        <text x="100" y="140" text-anchor="middle" fill="#1e3a8a" font-family="Montserrat, Arial, sans-serif" font-size="6.4" font-weight="700" letter-spacing="1">SIGN &amp; SEAL</text>
    </svg>`;
}

function buildAdmissionLetterHtml(reg = {}, { inlineSealSvg = '', feeStructure = null, autoPrintBar = true } = {}) {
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
    const intakeInfo = getIntakeDetails(reg.intake || '', program, new Date(dispatchDate));
    const orientationWeek = getOrientationWeekDates(intakeInfo);
    const liveFee = feeStructure || reg.feeStructure || null;
    const feeUnitLine = liveFee && Number(liveFee.ratePerUnit) > 0
        ? `${Number(liveFee.unitsPerSemester) || 15} units @ ${formatKES(liveFee.ratePerUnit)}/unit = ${formatKES(liveFee.tuitionPerSemester)} tuition`
        : `${formatKES(liveFee?.tuitionPerSemester || 0)} tuition`;
    const feeLineHtml = liveFee && Number(liveFee.totalPerSemester) > 0
        ? `<strong>${escapeHtml(formatKES(liveFee.totalPerSemester))}</strong> per semester (${escapeHtml(feeUnitLine)} + ${escapeHtml(formatKES(liveFee.statutoryTotal || 0))} statutory fees)<br><span style="font-size:7.6pt;color:#0f1b3d;"><strong>Issued by the Office of the Finance Director</strong> &mdash; Official School &amp; All-Schools Fee Structure attached.</span><br><span style="font-size:7.4pt;color:#475569;">Finance Contacts: +254 700 100 320 / +254 711 200 450 &middot; finance@svu.ac.ke</span>`
        : `<span style="color:#475569;font-weight:600;">To be advised</span> (Issued by the Office of the Finance Director: +254 700 100 320 &middot; finance@svu.ac.ke)`;
    const verificationCode = `SVU-ADM-${crypto.createHash('sha1').update(`${studentRegNo}-${appRefNo}-${reg.personalEmail || ''}`).digest('hex').slice(0, 8).toUpperCase()}`;
    const sealMarkup = inlineSealSvg
        ? inlineSealSvg.replace('<svg ', '<svg style="width:74px;height:74px;display:block;" ')
        : '<div style="width:74px;height:74px;border-radius:50%;background:#0f1b3d;color:#fde68a;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;">SVU</div>';

    return `<!DOCTYPE html>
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
            font-size: 10.5pt;
            line-height: 1.52;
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
            padding: 16mm 17mm 14mm;
            box-shadow: 0 18px 48px rgba(15, 27, 61, 0.2);
            display: flex;
            flex-direction: column;
            position: relative;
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
        .lh-uni {
            font-size: 16pt;
            font-weight: 800;
            letter-spacing: -0.02em;
            color: #0f1b3d;
            line-height: 1.15;
        }
        .lh-office {
            font-size: 8pt;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #b45309;
            margin-top: 3px;
        }
        .lh-motto { font-size: 7.5pt; color: #475569; font-style: italic; margin-top: 2px; }
        .lh-contact { text-align: right; font-size: 7.6pt; color: #334155; line-height: 1.48; }
        .ref-row {
            display: flex;
            justify-content: space-between;
            align-items: baseline;
            margin: 14px 0 12px;
            font-size: 8.8pt;
        }
        .addressee { font-size: 9.2pt; margin-bottom: 12px; line-height: 1.48; }
        .subject-bar {
            background: #f8fafc;
            border-left: 4px solid #f59e0b;
            padding: 8px 12px;
            font-size: 9.8pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.02em;
            color: #0f1b3d;
            margin-bottom: 12px;
        }
        p.body-p { font-size: 9.3pt; color: #1e293b; margin-bottom: 9px; text-align: justify; }
        table.details {
            width: 100%;
            border-collapse: collapse;
            margin: 10px 0 12px;
            font-size: 8.6pt;
        }
        table.details th, table.details td {
            border: 1px solid #cbd5e1;
            padding: 6px 10px;
            text-align: left;
            vertical-align: top;
        }
        table.details th {
            background: #f1f5f9;
            color: #0f1b3d;
            font-weight: 700;
            width: 29%;
            text-transform: uppercase;
            font-size: 7.4pt;
            letter-spacing: 0.04em;
        }
        .reg-no-highlight { font-weight: 800; color: #1e3a8a; font-size: 9.8pt; letter-spacing: 0.04em; }
        .section-h {
            font-size: 8.6pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #0f1b3d;
            margin: 8px 0 5px;
        }
        ol.conditions {
            padding-left: 18px;
            font-size: 8.6pt;
            color: #1e293b;
            line-height: 1.5;
            margin-bottom: 10px;
        }
        ol.conditions li { margin-bottom: 3px; }
        .sign-area {
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
            margin-top: auto;
            padding-top: 16px;
        }
        .sig-block { font-size: 8.8pt; line-height: 1.4; }
        .sig-line { width: 170px; border-top: 1.5px solid #0f1b3d; margin: 2px 0 5px; }
        .stamp {
            width: 112px;
            height: 112px;
            border: 2.5px double #1e3a8a;
            border-radius: 50%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
            color: #1e3a8a;
            transform: rotate(-10deg);
            font-size: 6.6pt;
            font-weight: 800;
            letter-spacing: 0.07em;
            text-transform: uppercase;
            padding: 8px;
            opacity: 0.88;
        }
        .stamp-mid {
            border-top: 1px solid #f59e0b;
            border-bottom: 1px solid #f59e0b;
            padding: 3px 0;
            margin: 4px 0;
            color: #b45309;
            font-size: 7pt;
        }
        .letter-footer {
            margin-top: 14px;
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
    ${autoPrintBar ? `
        <div class="toolbar">
            <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
            <button class="btn-close" onclick="window.close()">Close</button>
        </div>
    ` : ''}
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="letterhead">
            <div class="lh-brand">
                ${sealMarkup}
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
            ${buildPassportPhotoHtml(reg.passportPhoto, { width: 82, height: 105, caption: 'Passport Photo' })}
        </div>

        <div class="subject-bar">
            RE: OFFER OF PROVISIONAL ADMISSION &mdash; ${escapeHtml(program)}
        </div>

        <p class="body-p">
            Dear <strong>${escapeHtml(reg.fullName || 'Applicant')}</strong>,
        </p>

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
                <svg width="160" height="40" viewBox="0 0 180 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M8 32 C22 10, 34 8, 30 28 C28 38, 46 18, 56 16 C64 14, 58 32, 72 26 C84 20, 96 12, 102 26 C106 34, 120 20, 134 24 C144 26, 158 18, 172 20" stroke="#0f1b3d" stroke-width="2.2" stroke-linecap="round"/>
                </svg>
                <div class="sig-line"></div>
                <strong>University Registrar</strong><br>
                Office of the University Registrar<br>
                Savannah Valley University
            </div>
            <div>${stampSvg}</div>
        </div>

        <div class="letter-footer">
            <span>Reg. No: <strong>${escapeHtml(studentRegNo)}</strong> &middot; Ref: <strong>${escapeHtml(appRefNo)}</strong> &middot; Verify: ${escapeHtml(verificationCode)}</span>
            <span>Savannah Valley University &middot; Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;
}

function buildFeeStructureHtml(feeStructure = {}, reg = null, { inlineSealSvg = '', autoPrintBar = true, allFeeStructures = [] } = {}) {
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
    const intakeInfo = reg ? getIntakeDetails(reg.intake || '', program) : null;
    const headingTitle = isSchoolScope
        ? `OFFICIAL SCHOOL FEE STRUCTURE &mdash; ${escapeHtml(school)}`
        : `OFFICIAL PROGRAMME FEE STRUCTURE &mdash; ${escapeHtml(program)}`;
    const tuitionDetail = ratePerUnit > 0
        ? (billingBasis === 'per_course'
            ? `${coursesPerSem} courses &times; ${escapeHtml(formatKES(ratePerUnit))} per course (${unitsPerSem} units/sem)`
            : `${coursesPerSem} courses &times; ${unitsPerCourse} units = ${unitsPerSem} units &times; ${escapeHtml(formatKES(ratePerUnit))} / unit (${escapeHtml(formatKES(costPerCourse))} per course)`)
        : `${coursesPerSem} courses &times; ${unitsPerCourse} units (${unitsPerSem} units per semester)`;
    const sealMarkup = inlineSealSvg
        ? inlineSealSvg.replace('<svg ', '<svg style="width:72px;height:72px;display:block;" ')
        : '<div style="width:72px;height:72px;border-radius:50%;background:#0f1b3d;color:#fde68a;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;">SVU</div>';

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

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>SVU Official Fee Structure — ${escapeHtml(program)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 12mm 14mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Montserrat', system-ui, -apple-system, sans-serif;
            background: #e5e7eb;
            color: #0f1b3d;
            font-size: 9.8pt;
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
            padding: 16mm 17mm 14mm;
            box-shadow: 0 18px 48px rgba(15, 27, 61, 0.2);
            display: flex;
            flex-direction: column;
        }
        .gold-bar { height: 4px; background: linear-gradient(90deg, #0f1b3d 0%, #1e3a8a 58%, #f59e0b 100%); margin-bottom: 12px; }
        .letterhead {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            padding-bottom: 12px;
            border-bottom: 2px solid #0f1b3d;
        }
        .lh-brand { display: flex; align-items: center; gap: 14px; }
        .lh-uni { font-size: 15.5pt; font-weight: 800; letter-spacing: -0.02em; color: #0f1b3d; line-height: 1.15; }
        .lh-office { font-size: 8pt; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: #b45309; margin-top: 3px; }
        .lh-motto { font-size: 7.5pt; color: #475569; font-style: italic; margin-top: 2px; }
        .lh-contact { text-align: right; font-size: 7.5pt; color: #334155; line-height: 1.5; }
        .ref-row { display: flex; justify-content: space-between; margin: 14px 0 12px; font-size: 8.6pt; }
        .subject-bar {
            background: #f8fafc;
            border-left: 4px solid #f59e0b;
            padding: 8px 12px;
            font-size: 9.8pt;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.02em;
            color: #0f1b3d;
            margin-bottom: 14px;
        }
        .meta-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 8px 16px;
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 10px 14px;
            margin-bottom: 16px;
            font-size: 8.5pt;
        }
        .meta-grid div span { display: block; font-size: 7pt; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
        table.fees { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 8.7pt; }
        table.fees th, table.fees td { border: 1px solid #cbd5e1; padding: 7px 10px; text-align: left; vertical-align: top; }
        table.fees th { background: #0f1b3d; color: #ffffff; font-size: 7.6pt; text-transform: uppercase; letter-spacing: 0.05em; }
        table.fees th.num, table.fees td.num { text-align: right; white-space: nowrap; }
        table.fees tbody tr:nth-child(even) td { background: #f8fafc; }
        .totals-box {
            margin-left: auto;
            width: 320px;
            border: 1.5px solid #0f1b3d;
            border-radius: 6px;
            overflow: hidden;
            margin-bottom: 16px;
        }
        .total-row { display: flex; justify-content: space-between; padding: 7px 12px; font-size: 8.6pt; border-bottom: 1px solid #e2e8f0; }
        .total-row.primary { background: #0f1b3d; color: #ffffff; font-weight: 800; font-size: 9.6pt; }
        .total-row.annual { background: #fef3c7; color: #78350f; font-weight: 800; border-bottom: none; }
        .pay-box {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #1e3a8a;
            border-radius: 6px;
            padding: 10px 14px;
            font-size: 8.3pt;
            margin-bottom: 12px;
        }
        .pay-box h4 { font-size: 8.4pt; text-transform: uppercase; letter-spacing: 0.05em; color: #1e3a8a; margin-bottom: 5px; }
        .notes-box { font-size: 8pt; color: #475569; line-height: 1.55; margin-bottom: 14px; }
        .sign-area { display: flex; justify-content: space-between; align-items: flex-end; margin-top: auto; padding-top: 16px; }
        .sig-block { font-size: 8.6pt; line-height: 1.45; }
        .sig-line { width: 175px; border-top: 1.5px solid #0f1b3d; margin: 22px 0 5px; }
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
    ${autoPrintBar ? `
        <div class="toolbar">
            <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
            <button class="btn-close" onclick="window.close()">Close</button>
        </div>
    ` : ''}
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="letterhead">
            <div class="lh-brand">
                ${sealMarkup}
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

        <div class="subject-bar">
            ${headingTitle}
        </div>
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
            ${isSafePhotoDataUrl(reg?.passportPhoto) ? buildPassportPhotoHtml(reg.passportPhoto, { width: 58, height: 74, caption: '' }) : ''}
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

        <div class="totals-box" style="width:360px;">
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
                            <td>${escapeHtml(sf.school || sf.schoolId)}${isMine ? ' <strong>(Your School)</strong>' : ''}</td>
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
            <span>Ref: <strong>${escapeHtml(feeRef)}</strong> &middot; Programme: <strong>${escapeHtml(program)}</strong></span>
            <span>Savannah Valley University &middot; Powered by EduSphere</span>
        </div>
    </div>
</body>
</html>`;
}

function formatCalendarDateRange(startDate, endDate) {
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

function getCalendarBadgeStyle(category = '') {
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

function buildOrientationProgramHtml(orientation = {}, reg = null, { inlineSealSvg = '', autoPrintBar = true } = {}) {
    const safeOri = orientation && Array.isArray(orientation.days) ? orientation : { days: [] };
    const program = reg?.program || '';
    const intakeInfo = getIntakeDetails(reg?.intake || '', program);
    const week = getOrientationWeekDates(intakeInfo);
    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const stampSvg = buildOfficialRegistrarStampSvg(new Date().toISOString());
    const sealMarkup = inlineSealSvg
        ? inlineSealSvg.replace('<svg ', '<svg style="width:68px;height:68px;display:block;" ')
        : '<div style="width:68px;height:68px;border-radius:50%;background:#0f1b3d;color:#fde68a;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px;">SVU</div>';

    const dayAccentStyles = [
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
            <div class="day-head" style="background:${dayAccentStyles[idx % dayAccentStyles.length]};">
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

    return `<!DOCTYPE html>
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
        .lh-uni { font-size: 15pt; font-weight: 800; color: #0f1b3d; letter-spacing: -0.02em; }
        .lh-sub { font-size: 7.4pt; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; color: #b45309; margin-top: 2px; }
        .lh-contact { text-align: right; font-size: 7.2pt; color: #334155; line-height: 1.48; }
        .hero-banner { background: linear-gradient(135deg, #0f1b3d 0%, #1e3a8a 100%); color: #fff; padding: 14px 16px; border-radius: 8px; border-left: 5px solid #f59e0b; margin-bottom: 11px; }
        .hero-kicker { font-size: 6.9pt; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #fde68a; }
        .hero-banner h1 { font-size: 13.5pt; font-weight: 800; margin: 3px 0; color: #ffffff; }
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
    ${autoPrintBar ? `
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>` : ''}
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                ${sealMarkup}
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
            <div class="meta-box">
                <span>Orientation Week (Mon &ndash; Fri)</span>
                <strong>${escapeHtml(week.rangeLabel)}</strong>
            </div>
            <div class="meta-box">
                <span>Official Reporting &amp; Classes Begin</span>
                <strong>${escapeHtml(intakeInfo.reportingDate)}</strong>
            </div>
            <div class="meta-box">
                <span>${reg ? 'Student / Reg. No.' : 'Dress Code'}</span>
                <strong>${reg ? `${escapeHtml(reg.fullName || 'Applicant')} (${escapeHtml(reg.studentId || reg.referenceNo || 'Pending')})` : escapeHtml(safeOri.dressCode || 'Smart Casual')}</strong>
            </div>
            ${isSafePhotoDataUrl(reg?.passportPhoto) ? buildPassportPhotoHtml(reg.passportPhoto, { width: 48, height: 62, caption: '' }) : ''}
        </div>

        <div class="welcome-box">
            <strong style="color:#0f1b3d;">Welcome Message:</strong> ${escapeHtml(safeOri.welcomeMessage || '')}
            ${safeOri.dressCode && reg ? `<div style="margin-top:4px;font-size:7.3pt;color:#475569;"><strong>Dress Code:</strong> ${escapeHtml(safeOri.dressCode)}</div>` : ''}
        </div>

        ${daysHtml}

        <div class="lower-grid">
            <div class="panel">
                <div class="panel-head">Mandatory Reporting Checklist — What to Bring</div>
                <div class="panel-body">
                    <ol class="checklist">${checklistHtml}</ol>
                </div>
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
}

function buildAcademicCalendarHtml(calendar = {}, { inlineSealSvg = '', autoPrintBar = true } = {}) {
    const events = Array.isArray(calendar.events) ? [...calendar.events] : [];
    events.sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));
    const academicYear = calendar.academicYear || '2026/2027';
    const issuedDate = new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
    const stampSvg = buildOfficialRegistrarStampSvg(new Date().toISOString());
    const sealMarkup = inlineSealSvg
        ? inlineSealSvg.replace('<svg ', '<svg style="width:68px;height:68px;display:block;" ')
        : '<div style="width:68px;height:68px;border-radius:50%;background:#0f1b3d;color:#fde68a;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:17px;">SVU</div>';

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
    const legendHtml = categories.map((cat) => `<span class="cat-pill" style="${getCalendarBadgeStyle(cat)}">${escapeHtml(cat)}</span>`).join('');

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
                        const isBreak = ev.category === 'Recess / Break';
                        const isHoliday = ev.category === 'Public Holiday';
                        const isGrad = ev.category === 'Graduation';
                        const rowCls = isBreak ? 'row-recess' : (isHoliday ? 'row-holiday' : (isGrad ? 'row-grad' : ''));
                        return `
                        <tr class="${rowCls}">
                            <td class="date-cell">${escapeHtml(formatCalendarDateRange(ev.startDate, ev.endDate))}</td>
                            <td><span class="cat-pill" style="${getCalendarBadgeStyle(ev.category)}">${escapeHtml(ev.category)}</span></td>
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

    return `<!DOCTYPE html>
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
    ${autoPrintBar ? `
    <div class="toolbar">
        <button class="btn-print" onclick="window.print()">Print / Save A4 PDF</button>
        <button class="btn-close" onclick="window.close()">Close</button>
    </div>` : ''}
    <div class="a4-page">
        <div class="gold-bar"></div>
        <div class="lh">
            <div class="lh-brand">
                ${sealMarkup}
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
}

module.exports = {
    isPostgraduateProgram,
    evaluateAdmissionCriteria,
    formatOfficialRef,
    getUpcomingSemesters,
    getIntakeDetails,
    getOrientationWeekDates,
    formatStampDate,
    buildOfficialRegistrarStampSvg,
    buildAdmissionLetterHtml,
    buildFeeStructureHtml,
    buildOrientationProgramHtml,
    buildAcademicCalendarHtml
};
