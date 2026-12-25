/* ===========================
   ZERO-DEPENDENCY BRANDED A4 PDF GENERATOR (PDF 1.4)
   Savannah Valley University (SVU) — Powered by EduSphere
   Produces valid application/pdf Buffers for:
     1. Official Fee Balance Breakdown Statement (Office of the Finance Director)
     2. Official Academic Transcript (Office of the Registrar, with Stamp & Signature)
   =========================== */

const crypto = require('crypto');
const { formatOfficialRef, getIntakeDetails, getOrientationWeekDates } = require('./admissions');

const PAGE_W = 595.28; // A4 width in pt
const PAGE_H = 841.89; // A4 height in pt
const MARGIN_X = 36;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const COLORS = {
    navy: [0.059, 0.106, 0.239],       // #0F1B3D
    royal: [0.118, 0.227, 0.541],      // #1E3A8A
    gold: [0.961, 0.620, 0.043],       // #F59E0B
    goldDark: [0.706, 0.325, 0.035],   // #B45309
    goldSoft: [0.996, 0.953, 0.780],   // #FEF3C7
    goldLight: [0.992, 0.902, 0.541],  // #FDE68A
    blueSoft: [0.937, 0.965, 1.000],   // #EFF6FF
    green: [0.024, 0.373, 0.275],      // #065F46
    greenSoft: [0.925, 0.992, 0.961],  // #ECFDF5
    red: [0.600, 0.106, 0.106],        // #991B1B
    redSoft: [0.996, 0.949, 0.949],    // #FEF2F2
    slate: [0.278, 0.333, 0.412],      // #475569
    muted: [0.392, 0.455, 0.545],      // #64748B
    border: [0.796, 0.835, 0.882],     // #CBD5E1
    borderSoft: [0.886, 0.910, 0.941], // #E2E8F0
    bgAlt: [0.973, 0.980, 0.988],      // #F8FAFC
    white: [1, 1, 1],
    black: [0.06, 0.09, 0.16]
};

function sanitizePdfText(input) {
    return String(input ?? '')
        .replace(/[\u2018\u2019\u201A]/g, "'")
        .replace(/[\u201C\u201D\u201E]/g, '"')
        .replace(/[\u2013\u2014]/g, '-')
        .replace(/\u2026/g, '...')
        .replace(/\u00B7/g, ' | ')
        .replace(/\u2022/g, '*')
        .replace(/\u2713|\u2714/g, 'OK')
        .replace(/[^\x20-\x7E]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function pdfEscape(input) {
    return sanitizePdfText(input)
        .replace(/\\/g, '\\\\')
        .replace(/\(/g, '\\(')
        .replace(/\)/g, '\\)');
}

function estimateTextWidth(text, fontSize = 9, bold = false) {
    const clean = sanitizePdfText(text);
    const factor = bold ? 0.56 : 0.52;
    return clean.length * fontSize * factor;
}

function wrapText(text, maxWidthPt, fontSize = 8, bold = false) {
    const clean = sanitizePdfText(text);
    if (!clean) return [''];
    const words = clean.split(' ');
    const lines = [];
    let current = '';
    for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (estimateTextWidth(candidate, fontSize, bold) <= maxWidthPt || !current) {
            current = candidate;
        } else {
            lines.push(current);
            current = word;
        }
    }
    if (current) lines.push(current);
    return lines;
}

function fmtNum(n) {
    return n.toFixed(2);
}

function fmtKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

function fmtDate(val) {
    const d = val ? new Date(val) : new Date();
    const safe = Number.isNaN(d.getTime()) ? new Date() : d;
    return safe.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function extractJpegInfo(dataUrl = '') {
    const str = String(dataUrl || '').trim();
    const match = str.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) return null;
    try {
        const buffer = Buffer.from(match[1], 'base64');
        if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) return null;

        let width = 280;
        let height = 360;
        let pos = 2;
        while (pos + 9 < buffer.length) {
            if (buffer[pos] !== 0xff) {
                pos += 1;
                continue;
            }
            const marker = buffer[pos + 1];
            if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
                height = buffer.readUInt16BE(pos + 5);
                width = buffer.readUInt16BE(pos + 7);
                break;
            }
            if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
                pos += 2;
                continue;
            }
            const segLen = buffer.readUInt16BE(pos + 2);
            if (segLen < 2) break;
            pos += 2 + segLen;
        }
        return { buffer, width: width || 280, height: height || 360 };
    } catch {
        return null;
    }
}

class PdfDoc {
    constructor(title = 'Savannah Valley University Document') {
        this.title = sanitizePdfText(title);
        this.pages = [];
        this.pageImages = [];
        this.images = [];
        this.currentOps = null;
        this.currentPageIdx = -1;
        this.y = PAGE_H - MARGIN_X;
        this.addPage();
    }

    addPage() {
        this.currentOps = [];
        this.pages.push(this.currentOps);
        this.pageImages.push([]);
        this.currentPageIdx = this.pages.length - 1;
        this.y = PAGE_H - 34;
    }

    drawJpegImage(dataUrl, x, yTop, w, h, { borderColor = COLORS.navy } = {}) {
        const info = extractJpegInfo(dataUrl);
        if (!info) return false;
        const imgIndex = this.images.length + 1;
        const name = `/Im${imgIndex}`;
        this.images.push({ name, ...info });
        this.pageImages[this.currentPageIdx].push(name);

        const yBot = yTop - h;
        // Subtle crisp Navy + Gold passport frame
        this.rect(x - 1.5, yTop + 1.5, w + 3, h + 3, { fill: COLORS.white, stroke: borderColor, lineWidth: 1.2 });
        this.currentOps.push(`q ${fmtNum(w)} 0 0 ${fmtNum(h)} ${fmtNum(x)} ${fmtNum(yBot)} cm ${name} Do Q`);
        this.rect(x - 2.6, yTop + 2.6, w + 5.2, h + 5.2, { stroke: COLORS.gold, lineWidth: 0.7 });
        return true;
    }

    setFill(rgb) {
        this.currentOps.push(`${fmtNum(rgb[0])} ${fmtNum(rgb[1])} ${fmtNum(rgb[2])} rg`);
    }

    setStroke(rgb) {
        this.currentOps.push(`${fmtNum(rgb[0])} ${fmtNum(rgb[1])} ${fmtNum(rgb[2])} RG`);
    }

    setLineWidth(w) {
        this.currentOps.push(`${fmtNum(w)} w`);
    }

    rect(x, yTop, w, h, { fill = null, stroke = null, lineWidth = 0.6 } = {}) {
        const yBot = yTop - h;
        this.currentOps.push('q');
        if (fill) this.setFill(fill);
        if (stroke) {
            this.setStroke(stroke);
            this.setLineWidth(lineWidth);
        }
        this.currentOps.push(`${fmtNum(x)} ${fmtNum(yBot)} ${fmtNum(w)} ${fmtNum(h)} re`);
        if (fill && stroke) this.currentOps.push('B');
        else if (fill) this.currentOps.push('f');
        else if (stroke) this.currentOps.push('S');
        this.currentOps.push('Q');
    }

    line(x1, y1, x2, y2, color = COLORS.border, lineWidth = 0.6, dash = null) {
        this.currentOps.push('q');
        this.setStroke(color);
        this.setLineWidth(lineWidth);
        if (dash) this.currentOps.push(`[${dash}] 0 d`);
        this.currentOps.push(`${fmtNum(x1)} ${fmtNum(y1)} m ${fmtNum(x2)} ${fmtNum(y2)} l S`);
        this.currentOps.push('Q');
    }

    circle(cx, cy, r, { fill = null, stroke = null, lineWidth = 1, dash = null } = {}) {
        const k = 0.5522847498;
        const kr = r * k;
        this.currentOps.push('q');
        if (fill) this.setFill(fill);
        if (stroke) {
            this.setStroke(stroke);
            this.setLineWidth(lineWidth);
            if (dash) this.currentOps.push(`[${dash}] 0 d`);
        }
        this.currentOps.push(`${fmtNum(cx + r)} ${fmtNum(cy)} m`);
        this.currentOps.push(`${fmtNum(cx + r)} ${fmtNum(cy + kr)} ${fmtNum(cx + kr)} ${fmtNum(cy + r)} ${fmtNum(cx)} ${fmtNum(cy + r)} c`);
        this.currentOps.push(`${fmtNum(cx - kr)} ${fmtNum(cy + r)} ${fmtNum(cx - r)} ${fmtNum(cy + kr)} ${fmtNum(cx - r)} ${fmtNum(cy)} c`);
        this.currentOps.push(`${fmtNum(cx - r)} ${fmtNum(cy - kr)} ${fmtNum(cx - kr)} ${fmtNum(cy - r)} ${fmtNum(cx)} ${fmtNum(cy - r)} c`);
        this.currentOps.push(`${fmtNum(cx + kr)} ${fmtNum(cy - r)} ${fmtNum(cx + r)} ${fmtNum(cy - kr)} ${fmtNum(cx + r)} ${fmtNum(cy)} c`);
        if (fill && stroke) this.currentOps.push('B');
        else if (fill) this.currentOps.push('f');
        else if (stroke) this.currentOps.push('S');
        this.currentOps.push('Q');
    }

    text(str, x, yBaseline, { size = 9, bold = false, color = COLORS.navy, align = 'left' } = {}) {
        const clean = sanitizePdfText(str);
        if (!clean) return;
        let tx = x;
        if (align === 'right') {
            tx = x - estimateTextWidth(clean, size, bold);
        } else if (align === 'center') {
            tx = x - estimateTextWidth(clean, size, bold) / 2;
        }
        const fontKey = bold ? '/F2' : '/F1';
        this.currentOps.push('q');
        this.setFill(color);
        this.currentOps.push(`BT ${fontKey} ${fmtNum(size)} Tf 1 0 0 1 ${fmtNum(tx)} ${fmtNum(yBaseline)} Tm (${pdfEscape(clean)}) Tj ET`);
        this.currentOps.push('Q');
    }

    drawSignatureCurve(x, yBase, scale = 1, color = COLORS.navy, lineWidth = 1.6) {
        const pts = [
            [0, 4], [12, 20], [18, 22], [16, 6], [14, -1],
            [28, 14], [36, 15], [40, 12], [35, 3], [48, 8],
            [56, 12], [62, 16], [66, 6], [72, 2], [82, 11], [96, 10]
        ].map(([px, py]) => [x + px * scale, yBase + py * scale]);
        this.currentOps.push('q');
        this.setStroke(color);
        this.setLineWidth(lineWidth);
        this.currentOps.push(`${fmtNum(pts[0][0])} ${fmtNum(pts[0][1])} m`);
        for (let i = 1; i + 2 < pts.length; i += 3) {
            this.currentOps.push(`${fmtNum(pts[i][0])} ${fmtNum(pts[i][1])} ${fmtNum(pts[i + 1][0])} ${fmtNum(pts[i + 1][1])} ${fmtNum(pts[i + 2][0])} ${fmtNum(pts[i + 2][1])} c`);
        }
        this.currentOps.push('S Q');
    }

    drawBursarSignatureCurve(x, yBase, scale = 1, color = COLORS.navy, lineWidth = 1.5) {
        // Distinct calligraphic stroke profile for the Finance Director
        const pts = [
            [0, 14], [8, 26], [18, 24], [12, 2], [20, 0],
            [30, 16], [34, 18], [32, 6], [42, 14], [52, 22],
            [58, 8], [66, 4], [76, 12], [86, 10], [98, 13], [106, 9]
        ].map(([px, py]) => [x + px * scale, yBase + py * scale]);
        this.currentOps.push('q');
        this.setStroke(color);
        this.setLineWidth(lineWidth);
        this.currentOps.push(`${fmtNum(pts[0][0])} ${fmtNum(pts[0][1])} m`);
        for (let i = 1; i + 2 < pts.length; i += 3) {
            this.currentOps.push(`${fmtNum(pts[i][0])} ${fmtNum(pts[i][1])} ${fmtNum(pts[i + 1][0])} ${fmtNum(pts[i + 1][1])} ${fmtNum(pts[i + 2][0])} ${fmtNum(pts[i + 2][1])} c`);
        }
        // Subtle underline flourish
        this.currentOps.push(`${fmtNum(x + 8 * scale)} ${fmtNum(yBase + 1.5 * scale)} m ${fmtNum(x + 98 * scale)} ${fmtNum(yBase + 5.5 * scale)} l`);
        this.currentOps.push('S Q');
    }

    drawCrestSeal(cx, cy, r = 24) {
        this.circle(cx, cy, r, { fill: COLORS.navy, stroke: COLORS.gold, lineWidth: 1.8 });
        this.circle(cx, cy, r - 3.8, { stroke: COLORS.goldLight, lineWidth: 0.7 });
        this.text('SVU', cx, cy - 3.5, { size: 12.5, bold: true, color: COLORS.goldLight, align: 'center' });
        this.text('EST. 2026', cx, cy - 12.5, { size: 4.5, bold: true, color: COLORS.white, align: 'center' });
        // Mini rising sun arc accent above SVU
        this.line(cx - 8, cy + 9, cx + 8, cy + 9, COLORS.gold, 1.0);
        this.circle(cx, cy + 12.5, 2.2, { fill: COLORS.gold });
    }

    drawArcText(str, cx, cy, radius, {
        size = 4.3,
        bold = true,
        color = COLORS.royal,
        position = 'top',
        letterSpacing = 0.55,
        maxArcDeg = 148
    } = {}) {
        const clean = sanitizePdfText(str);
        if (!clean) return;
        const chars = Array.from(clean);
        const charWidths = chars.map((ch) => {
            if (ch === ' ') return 0.34 * size;
            if (/[IJLT1.,:\-]/.test(ch)) return 0.38 * size;
            if (/[MW]/.test(ch)) return 0.85 * size;
            return 0.62 * size;
        });
        const totalGlyphW = charWidths.reduce((s, w) => s + w, 0);
        const gapCount = Math.max(0, chars.length - 1);
        const maxArcLen = (maxArcDeg * Math.PI / 180) * radius;
        let effSpacing = letterSpacing;
        if (totalGlyphW + gapCount * effSpacing > maxArcLen && gapCount > 0) {
            effSpacing = Math.max(0.05, (maxArcLen - totalGlyphW) / gapCount);
        }
        const totalArcAngle = (totalGlyphW + gapCount * effSpacing) / radius;
        const fontKey = bold ? '/F2' : '/F1';

        this.currentOps.push('q');
        this.setFill(color);

        if (position === 'bottom') {
            // Centered around -90 deg (6 o'clock), reading left-to-right upright
            let angle = -Math.PI / 2 - totalArcAngle / 2;
            chars.forEach((ch, i) => {
                const cw = charWidths[i];
                const stepAngle = (cw + (i < gapCount ? effSpacing : 0)) / radius;
                const midA = angle + (cw / 2) / radius;
                const theta = midA + Math.PI / 2;
                const cosT = Math.cos(theta);
                const sinT = Math.sin(theta);
                const x = cx + radius * Math.cos(midA) - (cw / 2) * cosT;
                const y = cy + radius * Math.sin(midA) - (cw / 2) * sinT;
                if (ch !== ' ') {
                    this.currentOps.push(
                        `BT ${fontKey} ${fmtNum(size)} Tf ${fmtNum(cosT)} ${fmtNum(sinT)} ${fmtNum(-sinT)} ${fmtNum(cosT)} ${fmtNum(x)} ${fmtNum(y)} Tm (${pdfEscape(ch)}) Tj ET`
                    );
                }
                angle += stepAngle;
            });
        } else {
            // Centered around +90 deg (12 o'clock), reading clockwise left-to-right
            let angle = Math.PI / 2 + totalArcAngle / 2;
            chars.forEach((ch, i) => {
                const cw = charWidths[i];
                const stepAngle = (cw + (i < gapCount ? effSpacing : 0)) / radius;
                const midA = angle - (cw / 2) / radius;
                const theta = midA - Math.PI / 2;
                const cosT = Math.cos(theta);
                const sinT = Math.sin(theta);
                const x = cx + radius * Math.cos(midA) - (cw / 2) * cosT;
                const y = cy + radius * Math.sin(midA) - (cw / 2) * sinT;
                if (ch !== ' ') {
                    this.currentOps.push(
                        `BT ${fontKey} ${fmtNum(size)} Tf ${fmtNum(cosT)} ${fmtNum(sinT)} ${fmtNum(-sinT)} ${fmtNum(cosT)} ${fmtNum(x)} ${fmtNum(y)} Tm (${pdfEscape(ch)}) Tj ET`
                    );
                }
                angle -= stepAngle;
            });
        }

        this.currentOps.push('Q');
    }

    drawOfficialStamp(cx, cy, dateVal, { officeLabel = 'UNIVERSITY REGISTRAR', centerLabel = 'OFFICIAL', useBursarSig = false } = {}) {
        const d = dateVal ? new Date(dateVal) : new Date();
        const safe = Number.isNaN(d.getTime()) ? new Date() : d;
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const stampDate = `${String(safe.getDate()).padStart(2, '0')} ${months[safe.getMonth()]} ${safe.getFullYear()}`;

        // Outer solid seal ring, inner dashed ring, center medallion ring
        this.circle(cx, cy, 45, { fill: [0.955, 0.968, 0.995], stroke: COLORS.royal, lineWidth: 2.0 });
        this.circle(cx, cy, 41.5, { stroke: COLORS.royal, lineWidth: 0.7, dash: '2.2 1.8' });
        this.circle(cx, cy, 28, { stroke: COLORS.royal, lineWidth: 1.1 });

        // Curved ring labels centered squarely inside the [28, 41.5] annulus
        this.drawArcText('SAVANNAH VALLEY UNIVERSITY', cx, cy, 33.4, {
            size: 4.3,
            bold: true,
            color: COLORS.royal,
            position: 'top',
            letterSpacing: 0.55
        });
        this.drawArcText(officeLabel, cx, cy, 36.5, {
            size: 4.3,
            bold: true,
            color: COLORS.royal,
            position: 'bottom',
            letterSpacing: 0.55
        });

        // Subtle gold separator dots at 9 o'clock and 3 o'clock
        this.circle(cx - 34.8, cy, 1.6, { fill: COLORS.gold });
        this.circle(cx + 34.8, cy, 1.6, { fill: COLORS.gold });

        // Inner medallion content
        this.text(centerLabel, cx, cy + 12.2, { size: 7.0, bold: true, color: COLORS.royal, align: 'center' });
        this.line(cx - 21.5, cy + 8.8, cx + 21.5, cy + 8.8, COLORS.goldDark, 1.0);
        this.rect(cx - 21.5, cy + 7.2, 43, 11.0, { fill: COLORS.goldSoft });
        this.text(stampDate, cx, cy - 1.0, { size: 6.3, bold: true, color: COLORS.goldDark, align: 'center' });
        this.line(cx - 21.5, cy - 5.2, cx + 21.5, cy - 5.2, COLORS.goldDark, 1.0);
        if (useBursarSig) {
            this.drawBursarSignatureCurve(cx - 17, cy - 16, 0.33, COLORS.navy, 1.05);
        } else {
            this.drawSignatureCurve(cx - 17, cy - 16, 0.36, COLORS.navy, 1.1);
        }
        this.text('SIGN & SEAL', cx, cy - 22.8, { size: 3.9, bold: true, color: COLORS.royal, align: 'center' });
    }

    drawOfficialRegistrarStamp(cx, cy, dateVal, label = 'OFFICIAL') {
        this.drawOfficialStamp(cx, cy, dateVal, { officeLabel: 'UNIVERSITY REGISTRAR', centerLabel: label, useBursarSig: false });
    }

    drawSignOffBlock({
        name,
        title,
        email,
        issuedDate,
        stampDate = new Date(),
        officeLabel = 'UNIVERSITY REGISTRAR',
        centerLabel = 'OFFICIAL',
        useBursarSig = false,
        preface = ''
    }) {
        this.ensureSpace(108);
        this.y -= 8;
        const signTop = this.y;
        if (preface) {
            this.text(preface, MARGIN_X, signTop - 4, { size: 7.6, color: COLORS.slate });
        }
        const sigY = signTop - (preface ? 32 : 26);
        if (useBursarSig) {
            this.drawBursarSignatureCurve(MARGIN_X + 2, sigY, 1.2, COLORS.navy, 1.5);
        } else {
            this.drawSignatureCurve(MARGIN_X + 2, sigY, 1.25, COLORS.navy, 1.5);
        }
        const lineY = signTop - (preface ? 39 : 34);
        this.line(MARGIN_X, lineY, MARGIN_X + 178, lineY, COLORS.navy, 1.1);
        this.text(name, MARGIN_X, lineY - 12, { size: 8.6, bold: true, color: COLORS.navy });
        this.text(title, MARGIN_X, lineY - 22, { size: 7.2, color: COLORS.slate });
        this.text(`Savannah Valley University  |  ${email}`, MARGIN_X, lineY - 32, { size: 6.8, color: COLORS.muted });
        this.text(`Date Issued: ${issuedDate}`, MARGIN_X, lineY - 43, { size: 6.6, bold: true, color: COLORS.goldDark });

        this.drawOfficialStamp(PAGE_W - MARGIN_X - 54, signTop - 44, stampDate, {
            officeLabel,
            centerLabel,
            useBursarSig
        });
        this.y = lineY - 52;
    }

    drawLetterhead({ officeSubtitle, contactLines = [], docRef = '', issuedDate = '' }) {
        // Top tri-color brand bar
        this.rect(MARGIN_X, this.y, CONTENT_W * 0.52, 4.5, { fill: COLORS.navy });
        this.rect(MARGIN_X + CONTENT_W * 0.52, this.y, CONTENT_W * 0.30, 4.5, { fill: COLORS.royal });
        this.rect(MARGIN_X + CONTENT_W * 0.82, this.y, CONTENT_W * 0.18, 4.5, { fill: COLORS.gold });
        this.y -= 14;

        this.drawCrestSeal(MARGIN_X + 24, this.y - 22, 23);
        this.text('SAVANNAH VALLEY UNIVERSITY', MARGIN_X + 56, this.y - 14, { size: 14.5, bold: true, color: COLORS.navy });
        this.text(officeSubtitle.toUpperCase(), MARGIN_X + 56, this.y - 26, { size: 7.4, bold: true, color: COLORS.goldDark });
        this.text('Advancing Knowledge, Empowering Futures', MARGIN_X + 56, this.y - 36, { size: 6.8, color: COLORS.muted });

        contactLines.forEach((line, i) => {
            this.text(line, PAGE_W - MARGIN_X, this.y - 10 - i * 9.5, { size: 6.9, color: COLORS.slate, align: 'right' });
        });

        this.y -= 50;
        this.line(MARGIN_X, this.y, PAGE_W - MARGIN_X, this.y, COLORS.navy, 1.5);
        this.y -= 12;

        if (docRef || issuedDate) {
            this.text(docRef ? `Our Ref: ${docRef}` : '', MARGIN_X, this.y, { size: 7.8, bold: true, color: COLORS.navy });
            this.text(issuedDate ? `Date Issued: ${issuedDate}` : '', PAGE_W - MARGIN_X, this.y, { size: 7.8, color: COLORS.slate, align: 'right' });
            this.y -= 14;
        }
    }

    drawBanner(title, subtitle = '') {
        const h = subtitle ? 30 : 22;
        this.rect(MARGIN_X, this.y, CONTENT_W, h, { fill: COLORS.navy });
        this.rect(MARGIN_X, this.y, 4.5, h, { fill: COLORS.gold });
        this.text(title, MARGIN_X + 12, this.y - 14.5, { size: 10.2, bold: true, color: COLORS.goldLight });
        if (subtitle) {
            this.text(subtitle, MARGIN_X + 12, this.y - 24.5, { size: 7.1, color: COLORS.white });
        }
        this.y -= (h + 10);
    }

    ensureSpace(neededPt, repeatHeaderFn = null) {
        if (this.y - neededPt < 54) {
            this.addPage();
            this.rect(MARGIN_X, this.y, CONTENT_W, 3.2, { fill: COLORS.gold });
            this.y -= 12;
            if (typeof repeatHeaderFn === 'function') repeatHeaderFn();
        }
    }

    addFooters(leftText) {
        const total = this.pages.length;
        this.pages.forEach((ops, idx) => {
            this.currentOps = ops;
            this.line(MARGIN_X, 34, PAGE_W - MARGIN_X, 34, COLORS.border, 0.6);
            this.text(leftText, MARGIN_X, 23, { size: 6.7, color: COLORS.muted });
            this.text(`Savannah Valley University  |  Powered by EduSphere  |  Page ${idx + 1} of ${total}`, PAGE_W - MARGIN_X, 23, { size: 6.7, color: COLORS.muted, align: 'right' });
        });
    }

    toBuffer() {
        const objects = [];
        const addObj = (body) => {
            objects.push(Buffer.isBuffer(body) ? body : Buffer.from(body, 'latin1'));
            return objects.length; // 1-based object number
        };

        const catalogNum = addObj(''); // placeholder
        const pagesNum = addObj('');   // placeholder
        const f1Num = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
        const f2Num = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

        const imageObjNums = {};
        for (const img of this.images) {
            const header = Buffer.from(
                `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} ` +
                `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.buffer.length} >>\nstream\n`,
                'latin1'
            );
            const footer = Buffer.from('\nendstream', 'latin1');
            imageObjNums[img.name] = addObj(Buffer.concat([header, img.buffer, footer]));
        }

        const pageObjNums = [];
        for (let i = 0; i < this.pages.length; i += 1) {
            const ops = this.pages[i];
            const stream = ops.join('\n');
            const streamLen = Buffer.byteLength(stream, 'latin1');
            const contentNum = addObj(`<< /Length ${streamLen} >>\nstream\n${stream}\nendstream`);

            const usedImgs = this.pageImages[i] || [];
            const xobjDict = usedImgs.length > 0
                ? ` /XObject << ${usedImgs.map((n) => `${n} ${imageObjNums[n]} 0 R`).join(' ')} >>`
                : '';

            const pageNum = addObj(
                `<< /Type /Page /Parent ${pagesNum} 0 R /MediaBox [0 0 ${fmtNum(PAGE_W)} ${fmtNum(PAGE_H)}] ` +
                `/Resources << /Font << /F1 ${f1Num} 0 R /F2 ${f2Num} 0 R >>${xobjDict} >> /Contents ${contentNum} 0 R >>`
            );
            pageObjNums.push(pageNum);
        }

        objects[catalogNum - 1] = Buffer.from(`<< /Type /Catalog /Pages ${pagesNum} 0 R >>`, 'latin1');
        objects[pagesNum - 1] = Buffer.from(`<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageObjNums.length} >>`, 'latin1');

        const parts = [Buffer.from('%PDF-1.4\n', 'latin1')];
        const offsets = [0];
        let byteLen = parts[0].length;

        for (let i = 0; i < objects.length; i += 1) {
            offsets.push(byteLen);
            const head = Buffer.from(`${i + 1} 0 obj\n`, 'latin1');
            const tail = Buffer.from('\nendobj\n', 'latin1');
            parts.push(head, objects[i], tail);
            byteLen += head.length + objects[i].length + tail.length;
        }

        const xrefStart = byteLen;
        let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
        for (let i = 1; i <= objects.length; i += 1) {
            xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
        }
        const infoTrailer = `trailer\n<< /Size ${objects.length + 1} /Root ${catalogNum} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
        parts.push(Buffer.from(xref + infoTrailer, 'latin1'));

        return Buffer.concat(parts);
    }
}

/* ===========================
   1. OFFICIAL FEE BALANCE BREAKDOWN PDF (Office of the Finance Director)
   =========================== */

function generateFeeBalancePdf(summary = {}) {
    const student = summary.student || {};
    const schoolName = summary.studentSchool?.name || student.department || 'Savannah Valley University';
    const regNo = student.studentId || 'SVU-STUDENT';
    const semester = summary.semester || 'Fall 2026';
    const dueDate = summary.dueDate || '2026-10-15';
    const clr = summary.clearance || {};
    const fc = summary.financeContacts || {
        phones: ['+254 700 100 320', '+254 711 200 450'],
        emails: ['finance@svu.ac.ke'],
        mpesaPaybill: '400222',
        bankName: 'KCB Bank Kenya (Nairobi Branch)',
        bankAccount: '1104829510'
    };
    const issuedDate = fmtDate(summary.generatedAt || new Date());
    const refNo = `SVU/FIN/${new Date().getFullYear()}/${String(regNo).replace(/[^A-Z0-9]/gi, '').slice(-8) || 'BAL'}`;

    const doc = new PdfDoc(`SVU Fee Balance Statement - ${regNo}`);
    doc.drawLetterhead({
        officeSubtitle: 'Office of the Finance Director',
        contactLines: [
            'P.O. Box 14634-00800, Nairobi, Kenya',
            `Tel: ${(fc.phones || []).join(' / ')}`,
            `Email: ${(fc.emails || []).join(' | ')}`,
            'Portal: https://portal.svu.ac.ke'
        ],
        docRef: refNo,
        issuedDate
    });

    doc.drawBanner(
        'OFFICIAL FEE BALANCE BREAKDOWN STATEMENT',
        `Semester Billing Summary & Verified Payment Ledger  |  ${semester}  |  All amounts in Kenyan Shillings (KES)`
    );

    // Student Metadata Box (with framed passport photo on the right when available)
    const hasFeePhoto = Boolean(extractJpegInfo(student.passportPhoto));
    const metaH = hasFeePhoto ? 66 : 52;
    doc.rect(MARGIN_X, doc.y, CONTENT_W, metaH, { fill: COLORS.bgAlt, stroke: COLORS.border });
    const colMid = MARGIN_X + (hasFeePhoto ? CONTENT_W * 0.48 : CONTENT_W * 0.52);
    const drawMeta = (lbl, val, x, rowIdx) => {
        const my = doc.y - (hasFeePhoto ? 18 : 13) - rowIdx * (hasFeePhoto ? 18 : 16);
        doc.text(`${lbl}:`, x, my, { size: 7.0, bold: true, color: COLORS.muted });
        doc.text(val, x + 74, my, { size: 7.6, bold: true, color: COLORS.navy });
    };
    drawMeta('STUDENT NAME', (student.name || 'Student').slice(0, hasFeePhoto ? 26 : 36), MARGIN_X + 10, 0);
    drawMeta('PROGRAMME', (student.program || 'Degree Programme').slice(0, hasFeePhoto ? 26 : 38), MARGIN_X + 10, 1);
    drawMeta('SCHOOL', schoolName.slice(0, hasFeePhoto ? 26 : 38), MARGIN_X + 10, 2);
    drawMeta('REG. NUMBER', regNo, colMid, 0);
    drawMeta('ACADEMIC TERM', semester, colMid, 1);
    drawMeta('DUE DATE', dueDate, colMid, 2);
    if (hasFeePhoto) {
        doc.drawJpegImage(student.passportPhoto, PAGE_W - MARGIN_X - 54, doc.y - 6, 42, 54);
    }
    doc.y -= (metaH + 10);

    // 4-Box KPI Summary Strip
    const gap = 8;
    const boxW = (CONTENT_W - gap * 3) / 4;
    const boxH = 44;
    const totalBilled = Number(summary.totalBilled) || 0;
    const totalPaid = Number(summary.totalPaid) || 0;
    const balance = Number(summary.balance ?? Math.max(0, totalBilled - totalPaid));
    const verifiedPct = Number(clr.verifiedPercent ?? (totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 0));
    const clrLabel = clr.isHold ? 'FINANCIAL HOLD' : (clr.canRegister ? 'CLEARED' : 'PENDING');
    const clrBg = clr.isHold ? COLORS.redSoft : (clr.canRegister ? COLORS.greenSoft : COLORS.goldSoft);
    const clrText = clr.isHold ? COLORS.red : (clr.canRegister ? COLORS.green : COLORS.goldDark);

    const kpis = [
        { label: 'TOTAL BILLED', value: fmtKES(totalBilled), sub: `Tuition + Statutory`, bg: COLORS.bgAlt, fg: COLORS.navy },
        { label: 'VERIFIED PAID', value: fmtKES(totalPaid), sub: `${verifiedPct}% of semester fee`, bg: COLORS.greenSoft, fg: COLORS.green },
        { label: 'FEE BALANCE DUE', value: fmtKES(balance), sub: balance === 0 ? 'Account Settled' : 'Payable to SVU', bg: balance > 0 ? COLORS.redSoft : COLORS.greenSoft, fg: balance > 0 ? COLORS.red : COLORS.green },
        { label: 'CLEARANCE STATUS', value: clrLabel, sub: clr.canRegister ? 'Eligible for Registration' : 'Action Required', bg: clrBg, fg: clrText }
    ];
    kpis.forEach((k, idx) => {
        const bx = MARGIN_X + idx * (boxW + gap);
        doc.rect(bx, doc.y, boxW, boxH, { fill: k.bg, stroke: COLORS.border });
        doc.text(k.label, bx + 8, doc.y - 12, { size: 6.1, bold: true, color: COLORS.muted });
        doc.text(k.value, bx + 8, doc.y - 26, { size: idx === 3 ? 8.1 : 10.2, bold: true, color: k.fg });
        doc.text(k.sub, bx + 8, doc.y - 37, { size: 6.2, color: COLORS.slate });
    });
    doc.y -= (boxH + 14);

    // Table 1: Semester Fee Charges Breakdown
    doc.text('1. SEMESTER FEE CHARGES BREAKDOWN', MARGIN_X, doc.y, { size: 8.6, bold: true, color: COLORS.navy });
    doc.y -= 7;

    const drawChargesHeader = () => {
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 18, { fill: COLORS.navy });
        doc.text('#', MARGIN_X + 8, doc.y - 12, { size: 7.0, bold: true, color: COLORS.white });
        doc.text('DESCRIPTION / FEE ITEM', MARGIN_X + 26, doc.y - 12, { size: 7.0, bold: true, color: COLORS.white });
        doc.text('CATEGORY', MARGIN_X + 340, doc.y - 12, { size: 7.0, bold: true, color: COLORS.white });
        doc.text('AMOUNT (KES)', PAGE_W - MARGIN_X - 8, doc.y - 12, { size: 7.0, bold: true, color: COLORS.white, align: 'right' });
        doc.y -= 18;
    };
    drawChargesHeader();

    const chargeRows = [
        ...(summary.tuitionItems || []).map((t) => ({
            label: `${t.label || t.code}${t.credits ? ` (${t.credits} units${t.unitRate ? ` @ ${fmtKES(t.unitRate)}` : ''})` : ''}`,
            cat: 'Tuition',
            amount: Number(t.amount) || 0
        })),
        ...(summary.mandatoryFees || []).map((f) => ({
            label: f.label || 'Statutory Levy',
            cat: 'Statutory Levy',
            amount: Number(f.amount) || 0
        }))
    ];

    if (chargeRows.length === 0) {
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 20, { fill: COLORS.white, stroke: COLORS.borderSoft });
        doc.text('No itemized charges recorded for this semester yet.', MARGIN_X + 10, doc.y - 13, { size: 7.5, color: COLORS.muted });
        doc.y -= 20;
    } else {
        chargeRows.forEach((row, idx) => {
            const lines = wrapText(row.label, 305, 7.3, false);
            const rowH = Math.max(16, lines.length * 9.5 + 6);
            doc.ensureSpace(rowH + 6, drawChargesHeader);
            doc.rect(MARGIN_X, doc.y, CONTENT_W, rowH, { fill: idx % 2 === 1 ? COLORS.bgAlt : COLORS.white, stroke: COLORS.borderSoft });
            doc.text(String(idx + 1), MARGIN_X + 8, doc.y - 11.5, { size: 7.2, color: COLORS.muted });
            lines.forEach((ln, li) => {
                doc.text(ln, MARGIN_X + 26, doc.y - 11.5 - li * 9.5, { size: 7.3, color: COLORS.black });
            });
            doc.text(row.cat, MARGIN_X + 340, doc.y - 11.5, { size: 7.1, color: COLORS.slate });
            doc.text(fmtKES(row.amount), PAGE_W - MARGIN_X - 8, doc.y - 11.5, { size: 7.4, bold: true, color: COLORS.navy, align: 'right' });
            doc.y -= rowH;
        });
    }

    // Charges Subtotal Row
    doc.rect(MARGIN_X, doc.y, CONTENT_W, 20, { fill: COLORS.blueSoft, stroke: COLORS.royal });
    doc.text(`TOTAL BILLED (${semester})  |  Tuition: ${fmtKES(summary.totalTuition || 0)}  +  Statutory: ${fmtKES(summary.totalMandatory || 0)}`, MARGIN_X + 10, doc.y - 13, { size: 7.6, bold: true, color: COLORS.royal });
    doc.text(fmtKES(totalBilled), PAGE_W - MARGIN_X - 8, doc.y - 13, { size: 8.6, bold: true, color: COLORS.navy, align: 'right' });
    doc.y -= 32;

    // Table 2: Payment Transactions Ledger
    doc.ensureSpace(70);
    doc.text('2. PAYMENT TRANSACTIONS & RECEIPTS LEDGER', MARGIN_X, doc.y, { size: 8.6, bold: true, color: COLORS.navy });
    doc.y -= 7;

    const drawPayHeader = () => {
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 18, { fill: COLORS.navy });
        doc.text('RECEIPT NO.', MARGIN_X + 8, doc.y - 12, { size: 6.8, bold: true, color: COLORS.white });
        doc.text('DATE', MARGIN_X + 104, doc.y - 12, { size: 6.8, bold: true, color: COLORS.white });
        doc.text('CHANNEL', MARGIN_X + 162, doc.y - 12, { size: 6.8, bold: true, color: COLORS.white });
        doc.text('REFERENCE', MARGIN_X + 258, doc.y - 12, { size: 6.8, bold: true, color: COLORS.white });
        doc.text('STATUS', MARGIN_X + 356, doc.y - 12, { size: 6.8, bold: true, color: COLORS.white });
        doc.text('AMOUNT (KES)', PAGE_W - MARGIN_X - 8, doc.y - 12, { size: 6.8, bold: true, color: COLORS.white, align: 'right' });
        doc.y -= 18;
    };
    drawPayHeader();

    const payments = Array.isArray(summary.payments) ? summary.payments : [];
    if (payments.length === 0) {
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 20, { fill: COLORS.white, stroke: COLORS.borderSoft });
        doc.text('No payments recorded yet for this account.', MARGIN_X + 10, doc.y - 13, { size: 7.4, color: COLORS.muted });
        doc.y -= 20;
    } else {
        payments.forEach((p, idx) => {
            const rowH = 17;
            doc.ensureSpace(rowH + 6, drawPayHeader);
            const st = String(p.status || 'pending').toUpperCase();
            const stColor = st === 'VERIFIED' ? COLORS.green : (st === 'REJECTED' ? COLORS.red : COLORS.goldDark);
            doc.rect(MARGIN_X, doc.y, CONTENT_W, rowH, { fill: idx % 2 === 1 ? COLORS.bgAlt : COLORS.white, stroke: COLORS.borderSoft });
            doc.text(p.receiptNo || p.id || '-', MARGIN_X + 8, doc.y - 11.5, { size: 6.8, bold: true, color: COLORS.navy });
            doc.text(p.date || '-', MARGIN_X + 104, doc.y - 11.5, { size: 6.8, color: COLORS.slate });
            doc.text((p.method || 'M-Pesa').slice(0, 18), MARGIN_X + 162, doc.y - 11.5, { size: 6.8, color: COLORS.black });
            doc.text((p.reference || '-').slice(0, 18), MARGIN_X + 258, doc.y - 11.5, { size: 6.8, bold: true, color: COLORS.royal });
            doc.text(st, MARGIN_X + 356, doc.y - 11.5, { size: 6.6, bold: true, color: stColor });
            doc.text(fmtKES(p.amount), PAGE_W - MARGIN_X - 8, doc.y - 11.5, { size: 7.2, bold: true, color: COLORS.navy, align: 'right' });
            doc.y -= rowH;
        });
    }

    // Balance Summary Footer Box
    doc.ensureSpace(120);
    doc.y -= 10;
    const sumBoxW = 240;
    const sumX = PAGE_W - MARGIN_X - sumBoxW;
    doc.rect(sumX, doc.y, sumBoxW, 18, { fill: COLORS.bgAlt, stroke: COLORS.border });
    doc.text('Verified Payments Total:', sumX + 8, doc.y - 12, { size: 7.6, color: COLORS.slate });
    doc.text(fmtKES(totalPaid), sumX + sumBoxW - 8, doc.y - 12, { size: 8.0, bold: true, color: COLORS.green, align: 'right' });
    doc.y -= 18;

    if (Number(summary.pendingTotal) > 0) {
        doc.rect(sumX, doc.y, sumBoxW, 17, { fill: COLORS.goldSoft, stroke: COLORS.gold });
        doc.text('Pending Verification (not credited):', sumX + 8, doc.y - 11.5, { size: 7.1, color: COLORS.goldDark });
        doc.text(fmtKES(summary.pendingTotal), sumX + sumBoxW - 8, doc.y - 11.5, { size: 7.5, bold: true, color: COLORS.goldDark, align: 'right' });
        doc.y -= 17;
    }

    doc.rect(sumX, doc.y, sumBoxW, 22, { fill: COLORS.navy });
    doc.text('CURRENT BALANCE DUE:', sumX + 8, doc.y - 14.5, { size: 8.0, bold: true, color: COLORS.goldLight });
    doc.text(fmtKES(balance), sumX + sumBoxW - 8, doc.y - 14.5, { size: 9.8, bold: true, color: COLORS.white, align: 'right' });
    doc.y -= 32;

    // Official Payment Channels Box
    const chH = 54;
    doc.rect(MARGIN_X, doc.y, CONTENT_W, chH, { fill: COLORS.blueSoft, stroke: COLORS.border });
    doc.rect(MARGIN_X, doc.y, 4, chH, { fill: COLORS.royal });
    doc.text('OFFICIAL PAYMENT CHANNELS & STUDENT FINANCE HELP', MARGIN_X + 11, doc.y - 12.5, { size: 7.6, bold: true, color: COLORS.royal });
    doc.text(`* M-Pesa Paybill: ${fc.mpesaPaybill || '400222'}   |   Account Number: ${regNo}`, MARGIN_X + 11, doc.y - 24.5, { size: 7.3, bold: true, color: COLORS.navy });
    doc.text(`* Bank Deposit / EFT: ${fc.bankName || 'KCB Bank Kenya (Nairobi)'}   |   A/C: ${fc.bankAccount || '1104829510'}`, MARGIN_X + 11, doc.y - 35.5, { size: 7.2, color: COLORS.black });
    doc.text(`* Submit your M-Pesa / Bank ref on the Campus Portal (#finance?tab=pay) for verification. Help: ${(fc.phones || []).join(' / ')}  |  ${(fc.emails || []).join(', ')}`, MARGIN_X + 11, doc.y - 46.5, { size: 6.7, color: COLORS.slate });
    doc.y -= (chH + 18);

    // Finance Director Sign-off & Dated Stamp
    doc.drawSignOffBlock({
        preface: 'Verified & issued by:',
        name: 'Finance Director',
        title: 'Office of the Finance Director',
        email: 'finance@svu.ac.ke',
        issuedDate,
        stampDate: summary.generatedAt || new Date(),
        officeLabel: 'FINANCE DIRECTOR',
        centerLabel: 'VERIFIED',
        useBursarSig: true
    });

    doc.addFooters(`Fee Statement Ref: ${refNo}  |  Student: ${regNo}`);
    return doc.toBuffer();
}

/* ===========================
   2. OFFICIAL ACADEMIC TRANSCRIPT PDF (Office of the Registrar — Seal & Signature)
   =========================== */

function generateOfficialTranscriptPdf(data = {}) {
    const student = data.student || {};
    const terms = Array.isArray(data.terms) ? data.terms : [];
    const regNo = student.studentId || 'SVU-STUDENT';
    const cgpa = Number(data.cgpa || 0).toFixed(2);
    const totalCredits = Number(data.totalCredits || 0);
    const totalQualityPoints = data.totalQualityPoints !== undefined
        ? Number(data.totalQualityPoints)
        : (data.qualityPoints !== undefined
            ? Number(data.qualityPoints)
            : terms.reduce((sum, t) => sum + (Number(t.qualityPoints) || (t.courses || []).reduce((s, c) => s + ((Number(c.credits) || 0) * (Number(c.gradePoints) || 0)), 0)), 0));
    const standing = data.standing || 'Good Standing';
    const verificationCode = data.verificationCode || `SVU-TR-${String(regNo).slice(-6).toUpperCase()}`;
    const issuedDate = fmtDate(data.generatedAt || new Date());

    const doc = new PdfDoc(`SVU Official Transcript - ${regNo}`);
    doc.drawLetterhead({
        officeSubtitle: 'Office of the Registrar & Academic Affairs',
        contactLines: [
            'P.O. Box 14634-00800, Nairobi, Kenya',
            'Tel: +254 700 100 300',
            'Email: registrar@svu.ac.ke',
            'Verify: https://portal.svu.ac.ke'
        ],
        docRef: verificationCode,
        issuedDate
    });

    doc.drawBanner(
        'OFFICIAL ACADEMIC TRANSCRIPT',
        'Certified University Record  |  Standard 4.0 GPA Grading Scale  |  Valid Only When Issued by the Office of the Registrar'
    );

    // Student Profile Box (with framed passport photo on the right when available)
    const hasTrPhoto = Boolean(extractJpegInfo(student.passportPhoto));
    const metaH = hasTrPhoto ? 68 : 54;
    doc.rect(MARGIN_X, doc.y, CONTENT_W, metaH, { fill: COLORS.bgAlt, stroke: COLORS.border });
    const colMid = MARGIN_X + (hasTrPhoto ? CONTENT_W * 0.48 : CONTENT_W * 0.52);
    const drawMeta = (lbl, val, x, rowIdx, valColor = COLORS.navy) => {
        const my = doc.y - (hasTrPhoto ? 18 : 13.5) - rowIdx * (hasTrPhoto ? 18 : 16);
        doc.text(`${lbl}:`, x, my, { size: 6.9, bold: true, color: COLORS.muted });
        doc.text(val, x + 74, my, { size: 7.5, bold: true, color: valColor });
    };
    drawMeta('STUDENT NAME', (student.name || 'Student').slice(0, hasTrPhoto ? 26 : 36), MARGIN_X + 10, 0);
    drawMeta('PROGRAMME', (student.program || 'Degree Programme').slice(0, hasTrPhoto ? 26 : 38), MARGIN_X + 10, 1);
    drawMeta('SCHOOL / DEPT', (student.department || 'Savannah Valley University').slice(0, hasTrPhoto ? 26 : 38), MARGIN_X + 10, 2);
    drawMeta('REG. NUMBER', regNo, colMid, 0, COLORS.royal);
    drawMeta('STANDING', standing, colMid, 1, COLORS.green);
    drawMeta('VERIFY CODE', verificationCode, colMid, 2);
    if (hasTrPhoto) {
        doc.drawJpegImage(student.passportPhoto, PAGE_W - MARGIN_X - 54, doc.y - 6, 43, 55);
    }
    doc.y -= (metaH + 10);

    // 3-Box Academic KPI Strip
    const gap = 8;
    const boxW = (CONTENT_W - gap * 2) / 3;
    const boxH = 42;
    const kpis = [
        { label: 'CUMULATIVE GPA (4.0 SCALE)', value: `${cgpa} / 4.00`, bg: COLORS.navy, fg: COLORS.goldLight, lblColor: COLORS.white },
        { label: 'TOTAL QUALITY POINTS', value: `${totalQualityPoints.toFixed(1)}`, bg: COLORS.blueSoft, fg: COLORS.royal, lblColor: COLORS.muted },
        { label: 'ACADEMIC STANDING', value: standing, bg: COLORS.greenSoft, fg: COLORS.green, lblColor: COLORS.muted }
    ];
    kpis.forEach((k, idx) => {
        const bx = MARGIN_X + idx * (boxW + gap);
        doc.rect(bx, doc.y, boxW, boxH, { fill: k.bg, stroke: idx === 0 ? COLORS.navy : COLORS.border });
        doc.text(k.label, bx + boxW / 2, doc.y - 12.5, { size: 6.0, bold: true, color: k.lblColor, align: 'center' });
        doc.text(k.value, bx + boxW / 2, doc.y - 29, { size: idx === 0 ? 12.4 : 10.0, bold: true, color: k.fg, align: 'center' });
    });
    doc.y -= (boxH + 14);

    if (terms.length === 0) {
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 28, { fill: COLORS.bgAlt, stroke: COLORS.border });
        doc.text('No compiled semester grades are currently recorded on this transcript.', MARGIN_X + 12, doc.y - 17, { size: 8.0, color: COLORS.muted });
        doc.y -= 36;
    } else {
        terms.forEach((term) => {
            const termCourses = Array.isArray(term.courses) ? term.courses : [];
            const termCredits = Number(term.termCredits || termCourses.reduce((s, c) => s + (Number(c.credits) || 0), 0));
            const termPts = term.qualityPoints !== undefined
                ? Number(term.qualityPoints)
                : termCourses.reduce((s, c) => s + ((Number(c.credits) || 0) * (Number(c.gradePoints) || 0)), 0);
            const drawTermHeader = () => {
                doc.rect(MARGIN_X, doc.y, CONTENT_W, 20, { fill: COLORS.royal });
                doc.rect(MARGIN_X, doc.y, 4, 20, { fill: COLORS.gold });
                doc.text(String(term.semester || 'Semester').toUpperCase(), MARGIN_X + 10, doc.y - 13, { size: 8.2, bold: true, color: COLORS.white });
                doc.text(
                    `Quality Pts: ${termPts.toFixed(1)}  |  Units: ${termCredits}  |  Term GPA: ${Number(term.termGPA || 0).toFixed(2)} / 4.00`,
                    PAGE_W - MARGIN_X - 8,
                    doc.y - 13,
                    { size: 7.3, bold: true, color: COLORS.goldLight, align: 'right' }
                );
                doc.y -= 20;

                doc.rect(MARGIN_X, doc.y, CONTENT_W, 15, { fill: COLORS.bgAlt, stroke: COLORS.border });
                doc.text('CODE', MARGIN_X + 8, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate });
                doc.text('COURSE TITLE', MARGIN_X + 58, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate });
                doc.text('LECTURER', MARGIN_X + 246, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate });
                doc.text('UNITS', MARGIN_X + 360, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate, align: 'right' });
                doc.text('SCORE', MARGIN_X + 398, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate, align: 'right' });
                doc.text('GRADE', MARGIN_X + 434, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate, align: 'right' });
                doc.text('GP', MARGIN_X + 470, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate, align: 'right' });
                doc.text('Q.PTS', PAGE_W - MARGIN_X - 8, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate, align: 'right' });
                doc.y -= 15;
            };

            doc.ensureSpace(75);
            drawTermHeader();

            termCourses.forEach((c, idx) => {
                const cr = Number(c.credits ?? 3);
                const gp = Number(c.gradePoints || 0);
                const qp = c.qualityPoints !== undefined ? Number(c.qualityPoints) : Number((gp * cr).toFixed(2));
                const titleLines = wrapText(c.title || c.code, 180, 6.9, false);
                const rowH = Math.max(15.5, titleLines.length * 9 + 5.5);
                doc.ensureSpace(rowH + 6, drawTermHeader);
                doc.rect(MARGIN_X, doc.y, CONTENT_W, rowH, { fill: idx % 2 === 1 ? COLORS.bgAlt : COLORS.white, stroke: COLORS.borderSoft });
                doc.text(c.code || '-', MARGIN_X + 8, doc.y - 10.5, { size: 6.9, bold: true, color: COLORS.navy });
                titleLines.forEach((ln, li) => {
                    doc.text(ln, MARGIN_X + 58, doc.y - 10.5 - li * 9, { size: 6.9, color: COLORS.black });
                });
                doc.text((c.lecturer || 'Faculty').slice(0, 18), MARGIN_X + 246, doc.y - 10.5, { size: 6.5, color: COLORS.slate });
                doc.text(String(cr), MARGIN_X + 360, doc.y - 10.5, { size: 6.9, color: COLORS.black, align: 'right' });
                doc.text(`${c.score ?? 0}%`, MARGIN_X + 398, doc.y - 10.5, { size: 6.9, color: COLORS.slate, align: 'right' });
                doc.text(c.grade || '-', MARGIN_X + 434, doc.y - 10.5, { size: 7.1, bold: true, color: String(c.grade || '').startsWith('A') ? COLORS.green : COLORS.navy, align: 'right' });
                doc.text(gp.toFixed(1), MARGIN_X + 470, doc.y - 10.5, { size: 6.9, color: COLORS.slate, align: 'right' });
                doc.text(qp.toFixed(1), PAGE_W - MARGIN_X - 8, doc.y - 10.5, { size: 7.0, bold: true, color: COLORS.navy, align: 'right' });
                doc.y -= rowH;
            });

            // Term Totals row
            doc.ensureSpace(20);
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 16, { fill: COLORS.blueSoft, stroke: COLORS.border });
            doc.text('TERM TOTALS', MARGIN_X + 8, doc.y - 11, { size: 6.6, bold: true, color: COLORS.navy });
            doc.text(String(termCredits), MARGIN_X + 360, doc.y - 11, { size: 6.8, bold: true, color: COLORS.navy, align: 'right' });
            doc.text(`Quality Pts: ${termPts.toFixed(1)}`, MARGIN_X + 470, doc.y - 11, { size: 6.6, bold: true, color: COLORS.royal, align: 'right' });
            doc.text(`GPA: ${Number(term.termGPA || 0).toFixed(2)}`, PAGE_W - MARGIN_X - 8, doc.y - 11, { size: 7.0, bold: true, color: COLORS.navy, align: 'right' });
            doc.y -= 26;
        });
    }

    // Grading Scale Legend
    doc.ensureSpace(146);
    doc.rect(MARGIN_X, doc.y, CONTENT_W, 30, { fill: COLORS.bgAlt, stroke: COLORS.border });
    doc.text('US 4.0 GRADING SCALE (3-UNIT QUALITY POINTS):', MARGIN_X + 8, doc.y - 9.5, { size: 6.1, bold: true, color: COLORS.navy });
    doc.text('A: 90-100 (4.0 / 12.0)  |  A-: 85-89 (3.7 / 11.1)  |  B+: 80-84 (3.3 / 9.9)  |  B: 75-79 (3.0 / 9.0)  |  B-: 70-74 (2.7 / 8.1)  |  C+: 65-69 (2.3 / 6.9)', MARGIN_X + 8, doc.y - 17.5, { size: 5.7, color: COLORS.slate });
    doc.text('C: 60-64 (2.0 / 6.0)  |  C-: 55-59 (1.7 / 5.1)  |  D+: 50-54 (1.3 / 3.9)  |  D: 45-49 (1.0 / 3.0)  |  F: <45 (0.0 / 0.0)', MARGIN_X + 8, doc.y - 25.0, { size: 5.7, color: COLORS.slate });
    doc.y -= 40;

    // Signature & Official Registrar Stamp
    const signTop = doc.y;
    doc.drawSignatureCurve(MARGIN_X + 4, signTop - 28, 1.35, COLORS.navy, 1.6);
    doc.line(MARGIN_X, signTop - 36, MARGIN_X + 178, signTop - 36, COLORS.navy, 1.1);
    doc.text('University Registrar', MARGIN_X, signTop - 48, { size: 8.6, bold: true, color: COLORS.navy });
    doc.text('Office of the University Registrar', MARGIN_X, signTop - 58, { size: 7.3, color: COLORS.slate });
    doc.text('Savannah Valley University  |  registrar@svu.ac.ke', MARGIN_X, signTop - 68, { size: 6.8, color: COLORS.muted });
    doc.text(`Date Issued: ${issuedDate}`, MARGIN_X, signTop - 80, { size: 6.6, bold: true, color: COLORS.goldDark });

    doc.drawOfficialRegistrarStamp(PAGE_W - MARGIN_X - 58, signTop - 42, data.generatedAt || new Date(), 'OFFICIAL');

    doc.addFooters(`Official Transcript Ref: ${verificationCode}  |  Reg. No: ${regNo}`);
    return doc.toBuffer();
}

/* ===========================
   3. OFFER OF PROVISIONAL ADMISSION LETTER PDF (Office of the Registrar)
   =========================== */

function generateAdmissionLetterPdf(reg = {}, { feeStructure = null } = {}) {
    const program = reg.program || 'Selected Degree Programme';
    const department = reg.department || 'Savannah Valley University';
    const studentRegNo = reg.studentId || 'Pending Assignment';
    const appRefNo = reg.referenceNo || 'SVU-REG-2026';
    const officialRef = formatOfficialRef(appRefNo, new Date().getFullYear());
    const stampDate = reg.admissionEmailSentAt || reg.admittedAt || new Date();
    const issuedDate = fmtDate(stampDate);
    const intakeInfo = getIntakeDetails(reg.intake || '', program);
    const orientationWeek = getOrientationWeekDates(intakeInfo);
    const verificationCode = `SVU-${crypto.createHash('sha1').update(`${studentRegNo}|${appRefNo}`).digest('hex').slice(0, 8).toUpperCase()}`;

    const liveFee = feeStructure || reg.feeStructure || null;
    const hasFee = liveFee && Number(liveFee.totalPerSemester) > 0;
    let feeLine = 'To be advised by the Office of the Finance Director (+254 700 100 320 / finance@svu.ac.ke).';
    if (hasFee) {
        const units = Number(liveFee.unitsPerSemester) || 15;
        const rate = Number(liveFee.ratePerUnit) || 0;
        const tuition = Number(liveFee.tuitionPerSemester) || 0;
        const statutory = Number(liveFee.statutoryTotal) || Math.max(0, Number(liveFee.totalPerSemester) - tuition);
        feeLine = rate > 0
            ? `${fmtKES(liveFee.totalPerSemester)} per semester (${units} units @ ${fmtKES(rate)}/unit + ${fmtKES(statutory)} statutory fees). Full fee schedule attached.`
            : `${fmtKES(liveFee.totalPerSemester)} per semester (Tuition ${fmtKES(tuition)} + ${fmtKES(statutory)} statutory fees). Full fee schedule attached.`;
    }

    const doc = new PdfDoc(`SVU Admission Letter - ${studentRegNo}`);
    doc.drawLetterhead({
        officeSubtitle: 'Office of the Registrar & Admissions',
        contactLines: [
            'P.O. Box 14634-00800, Nairobi, Kenya',
            'Tel: +254 700 100 300',
            'Email: registrar@svu.ac.ke',
            'Portal: https://portal.svu.ac.ke'
        ],
        docRef: officialRef,
        issuedDate
    });

    // Addressee + framed passport photo
    const hasPhoto = Boolean(extractJpegInfo(reg.passportPhoto));
    const addrTop = doc.y;
    const addrLines = [
        { text: reg.fullName || 'Applicant', bold: true, size: 10.2, color: COLORS.navy },
        ...(reg.nationalId ? [{ text: `National ID / Passport: ${reg.nationalId}`, size: 8.1, color: COLORS.slate }] : []),
        { text: `Email: ${reg.personalEmail || '-'}${reg.phone ? `  |  Tel: ${reg.phone}` : ''}`, size: 8.1, color: COLORS.slate }
    ];
    let ay = addrTop - 10;
    addrLines.forEach((ln) => {
        doc.text(ln.text, MARGIN_X, ay, { size: ln.size, bold: Boolean(ln.bold), color: ln.color });
        ay -= (ln.size + 4.5);
    });
    if (hasPhoto) {
        doc.drawJpegImage(reg.passportPhoto, PAGE_W - MARGIN_X - 58, addrTop - 2, 54, 68);
        doc.y = Math.min(ay - 6, addrTop - 78);
    } else {
        doc.y = ay - 8;
    }

    doc.drawBanner('OFFER OF PROVISIONAL ADMISSION', `RE: ${program}`);

    doc.text(`Dear ${reg.fullName || 'Applicant'},`, MARGIN_X, doc.y - 4, { size: 9.0, bold: true, color: COLORS.navy });
    doc.y -= 17;

    const introText = `Congratulations! Following the decision of the Admissions Committee, Savannah Valley University is pleased to offer you provisional admission to the ${program} programme in the ${department}, commencing in ${intakeInfo.intakeLabel}.`;
    const introLines = wrapText(introText, CONTENT_W, 8.6, false);
    introLines.forEach((ln) => {
        doc.text(ln, MARGIN_X, doc.y, { size: 8.6, color: COLORS.black });
        doc.y -= 12.2;
    });
    doc.y -= 6;

    // Two-column Admission Details Grid
    const halfW = CONTENT_W / 2;
    const lblW = 98;
    const drawPairRow = (l1, v1, l2, v2, { v1Color = COLORS.navy, v1Bold = false, v2Bold = false } = {}) => {
        const v1Lines = wrapText(v1, halfW - lblW - 10, 7.6, v1Bold);
        const v2Lines = wrapText(v2, halfW - lblW - 10, 7.6, v2Bold);
        const rowH = Math.max(19, Math.max(v1Lines.length, v2Lines.length) * 10 + 9);
        doc.rect(MARGIN_X, doc.y, lblW, rowH, { fill: COLORS.bgAlt, stroke: COLORS.border });
        doc.rect(MARGIN_X + lblW, doc.y, halfW - lblW, rowH, { fill: COLORS.white, stroke: COLORS.border });
        doc.rect(MARGIN_X + halfW, doc.y, lblW, rowH, { fill: COLORS.bgAlt, stroke: COLORS.border });
        doc.rect(MARGIN_X + halfW + lblW, doc.y, halfW - lblW, rowH, { fill: COLORS.white, stroke: COLORS.border });
        doc.text(l1.toUpperCase(), MARGIN_X + 6, doc.y - 12.5, { size: 6.3, bold: true, color: COLORS.slate });
        v1Lines.forEach((ln, i) => doc.text(ln, MARGIN_X + lblW + 6, doc.y - 12.5 - i * 10, { size: 7.7, bold: v1Bold, color: v1Color }));
        doc.text(l2.toUpperCase(), MARGIN_X + halfW + 6, doc.y - 12.5, { size: 6.3, bold: true, color: COLORS.slate });
        v2Lines.forEach((ln, i) => doc.text(ln, MARGIN_X + halfW + lblW + 6, doc.y - 12.5 - i * 10, { size: 7.6, bold: v2Bold, color: COLORS.navy }));
        doc.y -= rowH;
    };
    const drawFullRow = (label, value, { bold = false } = {}) => {
        const valLines = wrapText(value, CONTENT_W - lblW - 12, 7.6, bold);
        const rowH = Math.max(19, valLines.length * 10 + 9);
        doc.rect(MARGIN_X, doc.y, lblW, rowH, { fill: COLORS.bgAlt, stroke: COLORS.border });
        doc.rect(MARGIN_X + lblW, doc.y, CONTENT_W - lblW, rowH, { fill: COLORS.white, stroke: COLORS.border });
        doc.text(label.toUpperCase(), MARGIN_X + 6, doc.y - 12.5, { size: 6.3, bold: true, color: COLORS.slate });
        valLines.forEach((ln, i) => doc.text(ln, MARGIN_X + lblW + 6, doc.y - 12.5 - i * 10, { size: 7.6, bold, color: COLORS.navy }));
        doc.y -= rowH;
    };

    drawPairRow('Registration No.', studentRegNo, 'Application Ref.', appRefNo, { v1Color: COLORS.royal, v1Bold: true, v2Bold: true });
    drawPairRow('Programme', program, 'Study Mode', reg.studyMode || 'Full-Time (On-Campus)', { v1Bold: true });
    drawPairRow('School / Faculty', department, 'Duration', intakeInfo.duration);
    drawPairRow('Intake', intakeInfo.intakeLabel, 'Reporting Date', intakeInfo.reportingDate);
    drawPairRow('Orientation Week', `${orientationWeek.rangeLabel} (Mon-Fri)`, 'Reg. Deadline', intakeInfo.registrationDeadline);
    drawFullRow('Semester Fees', feeLine, { bold: hasFee });
    doc.y -= 12;

    // Conditions of Admission
    doc.text('CONDITIONS OF ADMISSION & REPORTING REQUIREMENTS', MARGIN_X, doc.y, { size: 7.8, bold: true, color: COLORS.navy });
    doc.line(MARGIN_X, doc.y - 3, MARGIN_X + CONTENT_W, doc.y - 3, COLORS.gold, 1.0);
    doc.y -= 14;

    const conditions = [
        '1. Document Verification: Present original academic certificates, National ID or Passport, and two recent passport-size photographs during Orientation Week verification.',
        '2. Academic Standing & Authenticity: This provisional offer is subject to verification of your original academic records against University Senate admission requirements.',
        `3. Orientation & Reporting: Attendance at New Student Orientation (${orientationWeek.rangeLabel}) is mandatory prior to the commencement of classes on ${intakeInfo.reportingDate}.`,
        `4. Course Registration & Fees: Complete your ${intakeInfo.shortTerm} course registration via the Student Portal and arrange settlement of your semester fees in accordance with the attached Official Fee Structure by ${intakeInfo.registrationDeadline}.`,
        '5. University Governance: Enrollment constitutes acceptance of the Savannah Valley University Charter, Student Handbook, Academic Integrity Policy, and Code of Conduct.'
    ];
    conditions.forEach((cond) => {
        const lines = wrapText(cond, CONTENT_W - 8, 7.9, false);
        doc.ensureSpace(lines.length * 11 + 8);
        lines.forEach((ln) => {
            doc.text(ln, MARGIN_X + 6, doc.y, { size: 7.9, color: COLORS.black });
            doc.y -= 11;
        });
        doc.y -= 3;
    });

    doc.y -= 4;
    const closingLines = wrapText('We congratulate you on your admission and look forward to welcoming you to Savannah Valley University.', CONTENT_W, 8.3, false);
    doc.ensureSpace(closingLines.length * 11.5 + 115);
    closingLines.forEach((ln) => {
        doc.text(ln, MARGIN_X, doc.y, { size: 8.3, color: COLORS.black });
        doc.y -= 11.5;
    });
    doc.y -= 10;

    // Signature & Official Stamp
    const signTop = doc.y;
    doc.text('Yours sincerely,', MARGIN_X, signTop - 4, { size: 8.3, color: COLORS.slate });
    doc.drawSignatureCurve(MARGIN_X + 2, signTop - 34, 1.25, COLORS.navy, 1.5);
    doc.line(MARGIN_X, signTop - 40, MARGIN_X + 172, signTop - 40, COLORS.navy, 1.1);
    doc.text('University Registrar', MARGIN_X, signTop - 52, { size: 8.6, bold: true, color: COLORS.navy });
    doc.text('Office of the University Registrar', MARGIN_X, signTop - 62, { size: 7.3, color: COLORS.slate });
    doc.text('Savannah Valley University', MARGIN_X, signTop - 72, { size: 7.0, color: COLORS.muted });
    doc.text(`Date: ${issuedDate}`, MARGIN_X, signTop - 83, { size: 6.8, bold: true, color: COLORS.goldDark });

    doc.drawOfficialRegistrarStamp(PAGE_W - MARGIN_X - 54, signTop - 44, stampDate, 'ADMITTED');

    doc.addFooters(`Reg. No: ${studentRegNo}  |  Ref: ${appRefNo}  |  Verify: ${verificationCode}`);
    return doc.toBuffer();
}

/* ===========================
   4. OFFICIAL SCHOOL FEE STRUCTURE PDF (Office of the Finance Director)
   =========================== */

function generateFeeStructurePdf(feeStructure = {}, reg = null, { allFeeStructures = [] } = {}) {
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
    const fullProgramTotal = Number(feeStructure.fullProgramTotal) || (totalPerSemester * totalSemesters);
    const refSlug = String(feeStructure.id || 'SCH').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 14);
    const feeRef = `SVU/FIN/${new Date().getFullYear()}/${refSlug}`;
    const issuedDate = fmtDate(new Date());

    const doc = new PdfDoc(`SVU Fee Structure - ${school}`);
    doc.drawLetterhead({
        officeSubtitle: 'Office of the Finance Director',
        contactLines: [
            'P.O. Box 14634-00800, Nairobi, Kenya',
            'Tel: +254 700 100 320 / +254 711 200 450',
            'Email: finance@svu.ac.ke',
            `Academic Year: ${academicYear}`
        ],
        docRef: feeRef,
        issuedDate
    });

    doc.drawBanner(
        'OFFICIAL SCHOOL FEE STRUCTURE',
        `${school}  |  ${program}  |  Academic Year ${academicYear}`
    );

    if (reg) {
        const intakeInfo = getIntakeDetails(reg.intake || '', program);
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 40, { fill: COLORS.bgAlt, stroke: COLORS.border });
        doc.text('STUDENT NAME:', MARGIN_X + 10, doc.y - 13.5, { size: 6.4, bold: true, color: COLORS.muted });
        doc.text(reg.fullName || 'Applicant', MARGIN_X + 76, doc.y - 13.5, { size: 7.6, bold: true, color: COLORS.navy });
        doc.text('REG. NUMBER:', MARGIN_X + CONTENT_W * 0.54, doc.y - 13.5, { size: 6.4, bold: true, color: COLORS.muted });
        doc.text(reg.studentId || 'Pending', MARGIN_X + CONTENT_W * 0.54 + 66, doc.y - 13.5, { size: 7.6, bold: true, color: COLORS.royal });
        doc.text('PROGRAMME:', MARGIN_X + 10, doc.y - 29.5, { size: 6.4, bold: true, color: COLORS.muted });
        doc.text(program.slice(0, 42), MARGIN_X + 76, doc.y - 29.5, { size: 7.4, bold: true, color: COLORS.navy });
        doc.text('INTAKE:', MARGIN_X + CONTENT_W * 0.54, doc.y - 29.5, { size: 6.4, bold: true, color: COLORS.muted });
        doc.text(intakeInfo.shortTerm, MARGIN_X + CONTENT_W * 0.54 + 66, doc.y - 29.5, { size: 7.5, bold: true, color: COLORS.navy });
        doc.y -= 50;
    }

    // 3-Box KPI Strip
    const gap = 8;
    const boxW = (CONTENT_W - gap * 2) / 3;
    const boxH = 42;
    const kpis = [
        { label: `TUITION (${unitsPerSem} UNITS / SEM)`, value: fmtKES(tuition), bg: COLORS.blueSoft, fg: COLORS.royal, lblColor: COLORS.muted },
        { label: 'STATUTORY FEES / SEM', value: fmtKES(statutoryTotal), bg: COLORS.bgAlt, fg: COLORS.navy, lblColor: COLORS.muted },
        { label: 'TOTAL PAYABLE / SEMESTER', value: fmtKES(totalPerSemester), bg: COLORS.navy, fg: COLORS.goldLight, lblColor: COLORS.white }
    ];
    kpis.forEach((k, idx) => {
        const bx = MARGIN_X + idx * (boxW + gap);
        doc.rect(bx, doc.y, boxW, boxH, { fill: k.bg, stroke: idx === 2 ? COLORS.navy : COLORS.border });
        doc.text(k.label, bx + boxW / 2, doc.y - 12.5, { size: 6.1, bold: true, color: k.lblColor, align: 'center' });
        doc.text(k.value, bx + boxW / 2, doc.y - 29, { size: 11.4, bold: true, color: k.fg, align: 'center' });
    });
    doc.y -= (boxH + 12);

    // Itemized Fee Schedule Table
    const drawScheduleHead = () => {
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 18, { fill: COLORS.royal });
        doc.text('ITEM DESCRIPTION', MARGIN_X + 8, doc.y - 12, { size: 6.7, bold: true, color: COLORS.white });
        doc.text('BASIS / DETAIL', MARGIN_X + 215, doc.y - 12, { size: 6.7, bold: true, color: COLORS.white });
        doc.text('AMOUNT (KES)', PAGE_W - MARGIN_X - 8, doc.y - 12, { size: 6.7, bold: true, color: COLORS.white, align: 'right' });
        doc.y -= 18;
    };
    drawScheduleHead();

    const tuitionDetail = ratePerUnit > 0
        ? (billingBasis === 'per_course'
            ? `${coursesPerSem} courses x ${fmtKES(ratePerUnit)} per course`
            : `${unitsPerSem} units (${coursesPerSem} x ${unitsPerCourse}u) @ ${fmtKES(ratePerUnit)}/unit (${fmtKES(costPerCourse)}/course)`)
        : `${coursesPerSem} courses x ${unitsPerCourse} units (${unitsPerSem} units/sem)`;

    const items = [
        { label: 'Semester Tuition Fee', detail: tuitionDetail, amount: tuition },
        ...statutoryFees.map((f) => ({
            label: f.label || f.name || 'Statutory Fee',
            detail: f.basis || 'Mandatory semester levy',
            amount: Number(f.amount) || 0
        }))
    ];

    items.forEach((item, idx) => {
        const dLines = wrapText(item.detail, 210, 6.9, false);
        const rowH = Math.max(16, dLines.length * 9.5 + 6);
        doc.ensureSpace(rowH + 6, drawScheduleHead);
        doc.rect(MARGIN_X, doc.y, CONTENT_W, rowH, { fill: idx % 2 === 1 ? COLORS.bgAlt : COLORS.white, stroke: COLORS.borderSoft });
        doc.text(item.label, MARGIN_X + 8, doc.y - 11, { size: 7.4, bold: idx === 0, color: COLORS.navy });
        dLines.forEach((ln, li) => doc.text(ln, MARGIN_X + 215, doc.y - 11 - li * 9.5, { size: 6.9, color: COLORS.slate }));
        doc.text(fmtKES(item.amount), PAGE_W - MARGIN_X - 8, doc.y - 11, { size: 7.4, bold: true, color: COLORS.navy, align: 'right' });
        doc.y -= rowH;
    });

    // Totals rows
    doc.rect(MARGIN_X, doc.y, CONTENT_W, 19, { fill: COLORS.navy });
    doc.text('TOTAL FEES PER SEMESTER', MARGIN_X + 8, doc.y - 12.5, { size: 7.8, bold: true, color: COLORS.white });
    doc.text(fmtKES(totalPerSemester), PAGE_W - MARGIN_X - 8, doc.y - 12.5, { size: 8.4, bold: true, color: COLORS.goldLight, align: 'right' });
    doc.y -= 19;

    const summaryRows = [
        ['Annual Estimate (2 Trimesters)', fmtKES(totalPerSemester * 2)],
        ['Full Trimester Year (3 Trimesters: Fall, Spring & Summer)', fmtKES(totalPerSemester * 3)],
        [`Estimated Full Programme (${totalSemesters} Semesters / 50 Courses)`, fmtKES(fullProgramTotal)]
    ];
    summaryRows.forEach(([lbl, val], idx) => {
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 16, { fill: idx % 2 === 0 ? COLORS.blueSoft : COLORS.bgAlt, stroke: COLORS.borderSoft });
        doc.text(lbl, MARGIN_X + 8, doc.y - 11, { size: 7.1, bold: idx === 2, color: COLORS.navy });
        doc.text(val, PAGE_W - MARGIN_X - 8, doc.y - 11, { size: 7.2, bold: true, color: COLORS.royal, align: 'right' });
        doc.y -= 16;
    });
    doc.y -= 12;

    // All-Schools Comparison Table
    const schoolsList = (allFeeStructures || []).filter((f) => f && f.scope === 'school' && Number(f.totalPerSemester) > 0);
    if (schoolsList.length > 0) {
        const drawCompHead = () => {
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 18, { fill: COLORS.navy });
            doc.rect(MARGIN_X, doc.y, 4, 18, { fill: COLORS.gold });
            doc.text('ALL-SCHOOLS SEMESTER FEE SCHEDULE (STANDARD 5 COURSES / 15 UNITS)', MARGIN_X + 10, doc.y - 12, { size: 6.9, bold: true, color: COLORS.goldLight });
            doc.y -= 18;
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 15, { fill: COLORS.bgAlt, stroke: COLORS.border });
            doc.text('ACADEMIC SCHOOL', MARGIN_X + 8, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate });
            doc.text('RATE / UNIT', MARGIN_X + 278, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate, align: 'right' });
            doc.text('TUITION (15U)', MARGIN_X + 356, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate, align: 'right' });
            doc.text('STATUTORY', MARGIN_X + 432, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate, align: 'right' });
            doc.text('TOTAL / SEM', PAGE_W - MARGIN_X - 8, doc.y - 10.5, { size: 6.2, bold: true, color: COLORS.slate, align: 'right' });
            doc.y -= 15;
        };
        doc.ensureSpace(90);
        drawCompHead();
        schoolsList.forEach((s, idx) => {
            const stUnits = Number(s.unitsPerSemester) || 15;
            const stRate = Number(s.ratePerUnit) || 0;
            const stTuition = Number(s.tuitionPerSemester) || (stRate * stUnits);
            const stStat = Number(s.statutoryTotal) || Math.max(0, Number(s.totalPerSemester) - stTuition);
            const isActive = String(s.school || '').toLowerCase() === String(school || '').toLowerCase();
            doc.ensureSpace(18, drawCompHead);
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 16, { fill: isActive ? COLORS.goldSoft : (idx % 2 === 1 ? COLORS.bgAlt : COLORS.white), stroke: COLORS.borderSoft });
            doc.text(String(s.school || s.id || '').slice(0, 40), MARGIN_X + 8, doc.y - 11, { size: 7.0, bold: isActive, color: COLORS.navy });
            doc.text(stRate > 0 ? fmtKES(stRate) : '-', MARGIN_X + 278, doc.y - 11, { size: 6.9, color: COLORS.slate, align: 'right' });
            doc.text(fmtKES(stTuition), MARGIN_X + 356, doc.y - 11, { size: 6.9, color: COLORS.navy, align: 'right' });
            doc.text(fmtKES(stStat), MARGIN_X + 432, doc.y - 11, { size: 6.9, color: COLORS.slate, align: 'right' });
            doc.text(fmtKES(s.totalPerSemester), PAGE_W - MARGIN_X - 8, doc.y - 11, { size: 7.1, bold: true, color: COLORS.royal, align: 'right' });
            doc.y -= 16;
        });
        doc.y -= 12;
    }

    // Payment Channels Box
    doc.ensureSpace(72);
    doc.rect(MARGIN_X, doc.y, CONTENT_W, 60, { fill: COLORS.bgAlt, stroke: COLORS.border });
    doc.rect(MARGIN_X, doc.y, 4, 60, { fill: COLORS.gold });
    doc.text('OFFICIAL PAYMENT CHANNELS & FINANCIAL CLEARANCE', MARGIN_X + 12, doc.y - 13, { size: 7.1, bold: true, color: COLORS.navy });
    doc.text(`M-Pesa Paybill: 400222   |   Account Number: ${reg?.studentId || 'Your Student Registration Number'}`, MARGIN_X + 12, doc.y - 26, { size: 7.2, color: COLORS.black });
    doc.text('Bank Deposit / EFT: KCB Bank Kenya (Nairobi)   |   Account No: 1104829510   |   Account Name: Savannah Valley University', MARGIN_X + 12, doc.y - 38, { size: 7.1, color: COLORS.black });
    doc.text('Clearance Policy: Students must verify at least 50% of semester fees before course registration (or obtain an approved Finance Director plan).', MARGIN_X + 12, doc.y - 50, { size: 6.7, color: COLORS.slate });
    doc.y -= 68;

    doc.drawSignOffBlock({
        preface: 'Approved & issued by:',
        name: 'Finance Director',
        title: 'Office of the Finance Director',
        email: 'finance@svu.ac.ke',
        issuedDate,
        stampDate: new Date(),
        officeLabel: 'FINANCE DIRECTOR',
        centerLabel: 'APPROVED',
        useBursarSig: true
    });

    doc.addFooters(`Official Fee Structure Ref: ${feeRef}  |  Office of the Finance Director`);
    return doc.toBuffer();
}

/* ===========================
   5. NEW STUDENTS' 5-DAY ORIENTATION PROGRAM PDF (Office of the Registrar)
   =========================== */

function generateOrientationProgramPdf(orientation = {}, reg = null) {
    const academicYear = orientation.academicYear || '2026/2027';
    const title = orientation.title || "New Students' 5-Day Orientation Program";
    const subtitle = orientation.subtitle || 'Mandatory Pre-Reporting Induction Week | Monday to Friday';
    const days = Array.isArray(orientation.days)
        ? [...orientation.days].sort((a, b) => Number(a.dayNumber || 0) - Number(b.dayNumber || 0))
        : [];
    const checklist = Array.isArray(orientation.reportingChecklist) ? orientation.reportingChecklist : [];
    const contacts = Array.isArray(orientation.contacts) ? orientation.contacts : [];
    const intakeInfo = reg ? getIntakeDetails(reg.intake || '', reg.program || '') : null;
    const oriWeek = intakeInfo ? getOrientationWeekDates(intakeInfo) : null;
    const issuedDate = fmtDate(new Date());

    const doc = new PdfDoc(`SVU 5-Day Orientation Program - ${academicYear}`);
    doc.drawLetterhead({
        officeSubtitle: orientation.issuedBy || 'Office of the Registrar & Dean of Students',
        contactLines: [
            'P.O. Box 14634-00800, Nairobi, Kenya',
            'Tel: +254 700 100 300 / +254 700 100 340',
            'Email: registrar@svu.ac.ke',
            `Academic Year: ${academicYear}`
        ],
        docRef: `SVU/ORI/${academicYear.replace(/[^\d]/g, '').slice(0, 4) || '2026'}`,
        issuedDate
    });

    doc.drawBanner(title.toUpperCase(), subtitle);

    if (reg && intakeInfo && oriWeek) {
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 42, { fill: COLORS.blueSoft, stroke: COLORS.border });
        doc.text('STUDENT:', MARGIN_X + 10, doc.y - 14, { size: 6.3, bold: true, color: COLORS.muted });
        doc.text(reg.fullName || 'Student', MARGIN_X + 60, doc.y - 14, { size: 7.7, bold: true, color: COLORS.navy });
        doc.text('REG. NO:', MARGIN_X + CONTENT_W * 0.52, doc.y - 14, { size: 6.3, bold: true, color: COLORS.muted });
        doc.text(reg.studentId || 'Pending', MARGIN_X + CONTENT_W * 0.52 + 54, doc.y - 14, { size: 7.7, bold: true, color: COLORS.royal });
        doc.text('ORIENTATION:', MARGIN_X + 10, doc.y - 30, { size: 6.3, bold: true, color: COLORS.muted });
        doc.text(oriWeek.rangeLabel, MARGIN_X + 60, doc.y - 30, { size: 7.2, bold: true, color: COLORS.navy });
        doc.text('REPORTING:', MARGIN_X + CONTENT_W * 0.52, doc.y - 30, { size: 6.3, bold: true, color: COLORS.muted });
        doc.text(intakeInfo.reportingDate, MARGIN_X + CONTENT_W * 0.52 + 54, doc.y - 30, { size: 7.2, bold: true, color: COLORS.navy });
        doc.y -= 52;
    }

    if (orientation.welcomeMessage) {
        const wLines = wrapText(orientation.welcomeMessage, CONTENT_W - 14, 7.6, false);
        const wh = wLines.length * 10.5 + 14;
        doc.ensureSpace(wh + 8);
        doc.rect(MARGIN_X, doc.y, CONTENT_W, wh, { fill: COLORS.bgAlt, stroke: COLORS.border });
        doc.rect(MARGIN_X, doc.y, 4, wh, { fill: COLORS.gold });
        wLines.forEach((ln, i) => doc.text(ln, MARGIN_X + 10, doc.y - 12 - i * 10.5, { size: 7.6, color: COLORS.black }));
        doc.y -= (wh + 6);
    }

    if (orientation.dressCode) {
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 18, { fill: COLORS.goldSoft, stroke: COLORS.gold });
        doc.text(`DRESS CODE: ${orientation.dressCode}`, MARGIN_X + 10, doc.y - 12, { size: 7.1, bold: true, color: COLORS.navy });
        doc.y -= 26;
    }

    // Day-by-Day Schedules
    days.forEach((day, dIdx) => {
        const dateObj = oriWeek?.days?.[dIdx];
        const dateLabel = dateObj ? ` (${dateObj.shortDate})` : '';
        const sessions = Array.isArray(day.sessions) ? day.sessions : [];

        const drawDayHead = () => {
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 21, { fill: dIdx % 2 === 0 ? COLORS.navy : COLORS.royal });
            doc.rect(MARGIN_X, doc.y, 4, 21, { fill: COLORS.gold });
            doc.text(`${(day.dayLabel || `Day ${dIdx + 1}`).toUpperCase()} - ${(day.weekday || '').toUpperCase()}${dateLabel}`, MARGIN_X + 10, doc.y - 13.5, { size: 7.8, bold: true, color: COLORS.goldLight });
            doc.text(String(day.theme || '').slice(0, 56), PAGE_W - MARGIN_X - 8, doc.y - 13.5, { size: 6.7, bold: true, color: COLORS.white, align: 'right' });
            doc.y -= 21;
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 14, { fill: COLORS.bgAlt, stroke: COLORS.border });
            doc.text('TIME', MARGIN_X + 6, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.text('SESSION & ACTIVITY', MARGIN_X + 74, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.text('VENUE', MARGIN_X + 324, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.text('LEAD OFFICE', MARGIN_X + 432, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.y -= 14;
        };

        doc.ensureSpace(70);
        drawDayHead();

        sessions.forEach((sess, sIdx) => {
            const titleLines = wrapText(sess.title || '', 242, 7.0, true);
            const descLines = sess.description ? wrapText(sess.description, 242, 6.2, false) : [];
            const venueLines = wrapText(sess.venue || 'TBA', 100, 6.3, false);
            const officeLines = wrapText(sess.office || 'University Office', 84, 6.1, false);
            const textH = titleLines.length * 8.8 + descLines.length * 7.8 + 7;
            const sideH = Math.max(venueLines.length, officeLines.length) * 8.2 + 7;
            const rowH = Math.max(19, textH, sideH);

            doc.ensureSpace(rowH + 6, drawDayHead);
            doc.rect(MARGIN_X, doc.y, CONTENT_W, rowH, { fill: sIdx % 2 === 1 ? COLORS.bgAlt : COLORS.white, stroke: COLORS.borderSoft });
            doc.text(`${sess.startTime || ''}-${sess.endTime || ''}`, MARGIN_X + 6, doc.y - 10.5, { size: 6.5, bold: true, color: COLORS.royal });
            let cy = doc.y - 10.5;
            titleLines.forEach((ln) => { doc.text(ln, MARGIN_X + 74, cy, { size: 7.0, bold: true, color: COLORS.navy }); cy -= 8.8; });
            descLines.forEach((ln) => { doc.text(ln, MARGIN_X + 74, cy, { size: 6.2, color: COLORS.slate }); cy -= 7.8; });
            venueLines.forEach((ln, li) => doc.text(ln, MARGIN_X + 324, doc.y - 10.5 - li * 8.2, { size: 6.3, color: COLORS.black }));
            officeLines.forEach((ln, li) => doc.text(ln, MARGIN_X + 432, doc.y - 10.5 - li * 8.2, { size: 6.1, color: COLORS.muted }));
            doc.y -= rowH;
        });

        doc.y -= 10;
    });

    // Reporting Checklist
    if (checklist.length > 0) {
        doc.ensureSpace(46 + checklist.length * 11);
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 18, { fill: COLORS.navy });
        doc.rect(MARGIN_X, doc.y, 4, 18, { fill: COLORS.gold });
        doc.text('MANDATORY REPORTING CHECKLIST (BRING TO DAY 1 CHECK-IN)', MARGIN_X + 10, doc.y - 12, { size: 7.0, bold: true, color: COLORS.goldLight });
        doc.y -= 24;
        checklist.forEach((item) => {
            const lines = wrapText(`- ${item}`, CONTENT_W - 14, 7.2, false);
            doc.ensureSpace(lines.length * 10 + 4);
            lines.forEach((ln) => { doc.text(ln, MARGIN_X + 8, doc.y, { size: 7.2, color: COLORS.black }); doc.y -= 10; });
            doc.y -= 2;
        });
        doc.y -= 8;
    }

    // Key Contacts Table
    if (contacts.length > 0) {
        const drawContactHead = () => {
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 18, { fill: COLORS.royal });
            doc.text('KEY ORIENTATION & SUPPORT CONTACTS', MARGIN_X + 8, doc.y - 12, { size: 6.9, bold: true, color: COLORS.white });
            doc.y -= 18;
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 14, { fill: COLORS.bgAlt, stroke: COLORS.border });
            doc.text('OFFICE', MARGIN_X + 8, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.text('PHONE', MARGIN_X + 204, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.text('EMAIL', MARGIN_X + 298, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.text('LOCATION', MARGIN_X + 412, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.y -= 14;
        };
        doc.ensureSpace(60);
        drawContactHead();
        contacts.forEach((c, idx) => {
            doc.ensureSpace(17, drawContactHead);
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 16, { fill: idx % 2 === 1 ? COLORS.bgAlt : COLORS.white, stroke: COLORS.borderSoft });
            doc.text(String(c.office || '').slice(0, 34), MARGIN_X + 8, doc.y - 11, { size: 6.7, bold: true, color: COLORS.navy });
            doc.text(String(c.phone || ''), MARGIN_X + 204, doc.y - 11, { size: 6.5, color: COLORS.black });
            doc.text(String(c.email || ''), MARGIN_X + 298, doc.y - 11, { size: 6.5, color: COLORS.royal });
            doc.text(String(c.location || '').slice(0, 22), MARGIN_X + 412, doc.y - 11, { size: 6.3, color: COLORS.slate });
            doc.y -= 16;
        });
    }

    doc.drawSignOffBlock({
        preface: 'Issued by the Office of the University Registrar:',
        name: 'University Registrar',
        title: 'Office of the University Registrar',
        email: 'registrar@svu.ac.ke',
        issuedDate,
        stampDate: new Date(),
        officeLabel: 'UNIVERSITY REGISTRAR',
        centerLabel: 'APPROVED'
    });

    doc.addFooters(`5-Day Orientation Program  |  ${academicYear}  |  Office of the Registrar`);
    return doc.toBuffer();
}

/* ===========================
   6. FULL-YEAR TRIMESTER ACADEMIC CALENDAR PDF (Sept-Aug)
   =========================== */

function generateAcademicCalendarPdf(calendar = {}) {
    const academicYear = calendar.academicYear || '2026/2027';
    const title = calendar.title || `${academicYear} Full-Year Trimester Academic Calendar`;
    const subtitle = calendar.subtitle || 'September - August | Fall, Spring & Summer Trimesters';
    const events = Array.isArray(calendar.events) ? calendar.events : [];
    const notes = Array.isArray(calendar.notes) ? calendar.notes : [];
    const issuedDate = fmtDate(new Date());

    // Group events by trimester preserving Fall -> Spring -> Summer order
    const preferredOrder = ['Fall 2026', 'Spring 2027', 'Summer 2027'];
    const grouped = new Map();
    preferredOrder.forEach((t) => grouped.set(t, []));
    events.forEach((ev) => {
        const key = String(ev.trimester || 'Academic Year');
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(ev);
    });

    const doc = new PdfDoc(`SVU Academic Calendar - ${academicYear}`);
    doc.drawLetterhead({
        officeSubtitle: calendar.issuedBy || 'Office of the Registrar & Academic Affairs',
        contactLines: [
            'P.O. Box 14634-00800, Nairobi, Kenya',
            'Tel: +254 700 100 300',
            'Email: registrar@svu.ac.ke',
            `Academic Year: ${academicYear}`
        ],
        docRef: `SVU/CAL/${academicYear.replace(/[^\d]/g, '').slice(0, 4) || '2026'}`,
        issuedDate
    });

    doc.drawBanner(title.toUpperCase(), subtitle);

    const fmtRange = (s, e) => {
        if (!s) return 'TBA';
        const d1 = fmtDate(s);
        if (!e || e === s) return d1;
        return `${d1} - ${fmtDate(e)}`;
    };

    for (const [trimester, list] of grouped.entries()) {
        if (!list.length) continue;
        const sorted = [...list].sort((a, b) => String(a.startDate || '').localeCompare(String(b.startDate || '')));
        const drawTriHead = () => {
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 20, { fill: COLORS.royal });
            doc.rect(MARGIN_X, doc.y, 4, 20, { fill: COLORS.gold });
            doc.text(`${trimester.toUpperCase()} TRIMESTER`, MARGIN_X + 10, doc.y - 13, { size: 7.9, bold: true, color: COLORS.goldLight });
            doc.text(`${sorted.length} Scheduled Milestones`, PAGE_W - MARGIN_X - 8, doc.y - 13, { size: 6.9, bold: true, color: COLORS.white, align: 'right' });
            doc.y -= 20;
            doc.rect(MARGIN_X, doc.y, CONTENT_W, 14, { fill: COLORS.bgAlt, stroke: COLORS.border });
            doc.text('DATES', MARGIN_X + 6, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.text('CATEGORY', MARGIN_X + 120, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.text('ACADEMIC EVENT / MILESTONE', MARGIN_X + 196, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate });
            doc.text('AUDIENCE', PAGE_W - MARGIN_X - 6, doc.y - 10, { size: 6.0, bold: true, color: COLORS.slate, align: 'right' });
            doc.y -= 14;
        };

        doc.ensureSpace(70);
        drawTriHead();

        sorted.forEach((ev, idx) => {
            const cat = String(ev.category || 'Academic');
            const isBreak = cat === 'Recess / Break' || cat === 'Public Holiday';
            const dateLines = wrapText(fmtRange(ev.startDate, ev.endDate), 108, 6.2, true);
            const titleLines = wrapText(ev.title || '', 232, 6.9, true);
            const descLines = ev.description ? wrapText(ev.description, 232, 6.0, false) : [];
            const audLines = wrapText(ev.audience || 'All', 78, 6.0, false);
            const rowH = Math.max(
                18,
                dateLines.length * 8 + 6,
                titleLines.length * 8.5 + descLines.length * 7.4 + 7,
                audLines.length * 8 + 6
            );

            doc.ensureSpace(rowH + 6, drawTriHead);
            doc.rect(MARGIN_X, doc.y, CONTENT_W, rowH, { fill: isBreak ? COLORS.goldSoft : (idx % 2 === 1 ? COLORS.bgAlt : COLORS.white), stroke: COLORS.borderSoft });
            dateLines.forEach((ln, li) => doc.text(ln, MARGIN_X + 6, doc.y - 10 - li * 8, { size: 6.2, bold: true, color: COLORS.navy }));
            doc.text(cat.slice(0, 15), MARGIN_X + 120, doc.y - 10, { size: 6.1, bold: true, color: isBreak ? COLORS.goldDark : COLORS.royal });
            let cy = doc.y - 10;
            titleLines.forEach((ln) => { doc.text(ln, MARGIN_X + 196, cy, { size: 6.9, bold: true, color: COLORS.navy }); cy -= 8.5; });
            descLines.forEach((ln) => { doc.text(ln, MARGIN_X + 196, cy, { size: 6.0, color: COLORS.slate }); cy -= 7.4; });
            audLines.forEach((ln, li) => doc.text(ln, PAGE_W - MARGIN_X - 6, doc.y - 10 - li * 8, { size: 6.0, color: COLORS.muted, align: 'right' }));
            doc.y -= rowH;
        });

        doc.y -= 10;
    }

    if (notes.length > 0) {
        doc.ensureSpace(40 + notes.length * 14);
        doc.rect(MARGIN_X, doc.y, CONTENT_W, 17, { fill: COLORS.navy });
        doc.rect(MARGIN_X, doc.y, 4, 17, { fill: COLORS.gold });
        doc.text('SENATE ACADEMIC CALENDAR NOTES', MARGIN_X + 10, doc.y - 11.5, { size: 6.8, bold: true, color: COLORS.goldLight });
        doc.y -= 23;
        notes.forEach((note) => {
            const lines = wrapText(`- ${note}`, CONTENT_W - 14, 6.8, false);
            doc.ensureSpace(lines.length * 9.5 + 4);
            lines.forEach((ln) => { doc.text(ln, MARGIN_X + 8, doc.y, { size: 6.8, color: COLORS.slate }); doc.y -= 9.5; });
            doc.y -= 2;
        });
    }

    doc.drawSignOffBlock({
        preface: 'Approved by the University Senate:',
        name: 'University Registrar',
        title: 'Office of the University Registrar',
        email: 'registrar@svu.ac.ke',
        issuedDate,
        stampDate: new Date(),
        officeLabel: 'UNIVERSITY REGISTRAR',
        centerLabel: 'SENATE'
    });

    doc.addFooters(`${academicYear} Full-Year Trimester Academic Calendar  |  Office of the Registrar`);
    return doc.toBuffer();
}

module.exports = {
    generateFeeBalancePdf,
    generateOfficialTranscriptPdf,
    generateAdmissionLetterPdf,
    generateFeeStructurePdf,
    generateOrientationProgramPdf,
    generateAcademicCalendarPdf
};
