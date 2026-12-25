/* ===========================
   ZERO-DEPENDENCY BRANDED EXCEL (.XLSX) GENERATOR
   Savannah Valley University — Powered by EduSphere
   Produces valid Office Open XML (.xlsx) workbooks with:
   - Midnight Navy (#0F1B3D) university banner
   - Savannah Gold (#F59E0B) document title & purpose bar
   - Royal Navy (#1E3A8A) section & table headers with gold underline
   - Alternating Ice Blue (#F4F7FB) zebra striping
   - KES currency number formatting ("KES "#,##0)
   - Merged headers, auto-sized columns, row heights, borders & summary rows
   Uses only Node.js built-in zlib (no external npm packages required).
   =========================== */

const zlib = require('zlib');

/* ---- Minimal CRC32 + Standard ZIP Writer ---- */

const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
        let c = i;
        for (let k = 0; k < 8; k += 1) {
            c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[i] = c >>> 0;
    }
    return table;
})();

function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i += 1) {
        c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries = []) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
        const nameBuf = Buffer.from(entry.name.replace(/\\/g, '/'), 'utf8');
        const dataBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(String(entry.data), 'utf8');
        const compressed = zlib.deflateRawSync(dataBuf, { level: 6 });
        const crc = crc32(dataBuf);

        // Local file header (30 bytes + filename)
        const lh = Buffer.alloc(30);
        lh.writeUInt32LE(0x04034b50, 0);
        lh.writeUInt16LE(20, 4); // version needed
        lh.writeUInt16LE(0, 6);  // flags
        lh.writeUInt16LE(8, 8);  // method: deflate
        lh.writeUInt16LE(0, 10); // mod time
        lh.writeUInt16LE(0, 12); // mod date
        lh.writeUInt32LE(crc, 14);
        lh.writeUInt32LE(compressed.length, 18);
        lh.writeUInt32LE(dataBuf.length, 22);
        lh.writeUInt16LE(nameBuf.length, 26);
        lh.writeUInt16LE(0, 28); // extra len

        localParts.push(lh, nameBuf, compressed);

        // Central directory header (46 bytes + filename)
        const cd = Buffer.alloc(46);
        cd.writeUInt32LE(0x02014b50, 0);
        cd.writeUInt16LE(20, 4); // version made by
        cd.writeUInt16LE(20, 6); // version needed
        cd.writeUInt16LE(0, 8);
        cd.writeUInt16LE(8, 10);
        cd.writeUInt16LE(0, 12);
        cd.writeUInt16LE(0, 14);
        cd.writeUInt32LE(crc, 16);
        cd.writeUInt32LE(compressed.length, 20);
        cd.writeUInt32LE(dataBuf.length, 24);
        cd.writeUInt16LE(nameBuf.length, 28);
        cd.writeUInt16LE(0, 30);
        cd.writeUInt16LE(0, 32);
        cd.writeUInt16LE(0, 34);
        cd.writeUInt16LE(0, 36);
        cd.writeUInt32LE(0, 38);
        cd.writeUInt32LE(offset, 42);

        centralParts.push(cd, nameBuf);
        offset += lh.length + nameBuf.length + compressed.length;
    }

    const centralBuf = Buffer.concat(centralParts);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(entries.length, 8);
    eocd.writeUInt16LE(entries.length, 10);
    eocd.writeUInt32LE(centralBuf.length, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, centralBuf, eocd]);
}

/* ---- XML & Spreadsheet Helpers ---- */

function escapeXml(value) {
    return String(value ?? '')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function colLetter(colIndex1Based) {
    let n = colIndex1Based;
    let out = '';
    while (n > 0) {
        const rem = (n - 1) % 26;
        out = String.fromCharCode(65 + rem) + out;
        n = Math.floor((n - 1) / 26);
    }
    return out;
}

function sanitizeSheetName(name) {
    const cleaned = String(name || 'Sheet1')
        .replace(/[\\/?*[\]:]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    return cleaned.slice(0, 31) || 'Sheet1';
}

function cellXml(row, col, value, styleId = 0, type = null) {
    const ref = `${colLetter(col)}${row}`;
    const isNum = type === 'number' || (type === null && typeof value === 'number' && Number.isFinite(value));
    if (isNum) {
        return `<c r="${ref}" s="${styleId}"><v>${Number(value)}</v></c>`;
    }
    const text = escapeXml(value ?? '');
    return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${text}</t></is></c>`;
}

/* ---- SVU Branded Stylesheet (xl/styles.xml) ----
   Style index map:
    0  Default body (#0F1B3D, 10pt)
    1  University Banner (Midnight Navy #0F1B3D, White bold 14pt)
    2  Document Title & Purpose Bar (Savannah Gold #F59E0B, Navy bold 10pt, wrap)
    3  Metadata Strip (Soft Navy #EEF2FA, Royal Navy #1E3A8A 9.5pt, bottom border)
    4  Section Heading (Royal Navy #1E3A8A, White bold 10.5pt)
    5  Table Header (Royal Navy #1E3A8A, White bold 10pt, medium Gold bottom border)
    6  Body Text Even (White #FFFFFF, thin slate border, wrap)
    7  Body Text Odd / Zebra (Ice Blue #F4F7FB, thin slate border, wrap)
    8  Body KES Even (White, right-aligned, "KES "#,##0)
    9  Body KES Odd (Ice Blue, right-aligned, "KES "#,##0)
   10  Body Centered Even (White, center-aligned)
   11  Body Centered Odd (Ice Blue, center-aligned)
   12  Summary / Total Label (Midnight Navy #0F1B3D, Gold #FDE68A bold 10.5pt)
   13  Summary / Total KES (Midnight Navy #0F1B3D, White bold 10.5pt, "KES "#,##0)
   14  Meta Key (#EEF2FA, Navy bold 9.5pt, thin border)
   15  Meta Value (White, Navy 9.5pt, thin border)
   16  Footer Note (Soft Gold #FFFBEB, italic #92400E 9pt, wrap)
   17  Summary / Total Centered Count (Midnight Navy #0F1B3D, White bold 10.5pt, center)
*/
const S = {
    DEFAULT: 0,
    BANNER: 1,
    PURPOSE: 2,
    META_STRIP: 3,
    SECTION: 4,
    HEADER: 5,
    TEXT_EVEN: 6,
    TEXT_ODD: 7,
    KES_EVEN: 8,
    KES_ODD: 9,
    CENTER_EVEN: 10,
    CENTER_ODD: 11,
    TOTAL_LABEL: 12,
    TOTAL_KES: 13,
    META_KEY: 14,
    META_VAL: 15,
    FOOTER: 16,
    TOTAL_CENTER: 17
};

function buildStylesXml() {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="&quot;KES &quot;#,##0"/>
  </numFmts>
  <fonts count="8">
    <font><sz val="10"/><color rgb="FF0F1B3D"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF0F1B3D"/><name val="Calibri"/></font>
    <font><b/><sz val="9.5"/><color rgb="FF1E3A8A"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10.5"/><color rgb="FFFDE68A"/><name val="Calibri"/></font>
    <font><b/><sz val="9.5"/><color rgb="FF0F1B3D"/><name val="Calibri"/></font>
    <font><i/><sz val="9"/><color rgb="FF92400E"/><name val="Calibri"/></font>
  </fonts>
  <fills count="8">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F1B3D"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF59E0B"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEEF2FA"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF4F7FB"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFFFBEB"/></patternFill></fill>
  </fills>
  <borders count="4">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FF1E3A8A"/></left>
      <right style="thin"><color rgb="FF1E3A8A"/></right>
      <top style="thin"><color rgb="FF1E3A8A"/></top>
      <bottom style="medium"><color rgb="FFF59E0B"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left/><right/><top/>
      <bottom style="thin"><color rgb="FF1E3A8A"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="18">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
    <xf numFmtId="0" fontId="3" fillId="4" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="6" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>
    <xf numFmtId="164" fontId="4" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="7" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>
    <xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

function buildWorksheetXml({ colWidths = [], rows = [], merges = [], autoFilterRef = '', freezeRow = 0 }) {
    const colsXml = colWidths.length
        ? `<cols>${colWidths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
        : '';

    const rowsXml = rows.map((row) => {
        const htAttr = row.height ? ` ht="${row.height}" customHeight="1"` : '';
        const cells = (row.cells || []).map((c) => cellXml(row.r, c.c, c.v, c.s, c.t)).join('');
        return `<row r="${row.r}"${htAttr}>${cells}</row>`;
    }).join('');

    const mergeXml = merges.length
        ? `<mergeCells count="${merges.length}">${merges.map((ref) => `<mergeCell ref="${ref}"/>`).join('')}</mergeCells>`
        : '';

    const filterXml = autoFilterRef ? `<autoFilter ref="${autoFilterRef}"/>` : '';
    const sheetViewsXml = freezeRow > 0
        ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeRow}" topLeftCell="A${freezeRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
        : `<sheetViews><sheetView workbookViewId="0"/></sheetViews>`;

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${sheetViewsXml}
  <sheetFormatPr defaultRowHeight="19"/>
  ${colsXml}
  <sheetData>${rowsXml}</sheetData>
  ${filterXml}
  ${mergeXml}
  <pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>
  <pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}

function buildBrandedWorkbook(sheets = []) {
    const safeSheets = sheets.map((s, idx) => ({
        ...s,
        name: sanitizeSheetName(s.name || `Sheet ${idx + 1}`)
    }));

    const entries = [
        {
            name: '[Content_Types].xml',
            data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${safeSheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('\n  ')}
</Types>`
        },
        {
            name: '_rels/.rels',
            data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
        },
        {
            name: 'xl/workbook.xml',
            data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    ${safeSheets.map((s, i) => `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('\n    ')}
  </sheets>
</workbook>`
        },
        {
            name: 'xl/_rels/workbook.xml.rels',
            data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${safeSheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('\n  ')}
  <Relationship Id="rId${safeSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
        },
        {
            name: 'xl/styles.xml',
            data: buildStylesXml()
        }
    ];

    safeSheets.forEach((s, i) => {
        entries.push({
            name: `xl/worksheets/sheet${i + 1}.xml`,
            data: buildWorksheetXml(s)
        });
    });

    return buildZipBuffer(entries);
}

function makeBannerRows(numCols, title, purpose, metaStrip) {
    const endCol = colLetter(numCols);
    const padRow = (r, text, styleId) => ({
        r,
        height: styleId === S.BANNER ? 34 : (styleId === S.PURPOSE ? 28 : 22),
        cells: Array.from({ length: numCols }, (_, i) => ({ c: i + 1, v: i === 0 ? text : '', s: styleId }))
    });
    return {
        rows: [
            padRow(1, title, S.BANNER),
            padRow(2, purpose, S.PURPOSE),
            padRow(3, metaStrip, S.META_STRIP)
        ],
        merges: [`A1:${endCol}1`, `A2:${endCol}2`, `A3:${endCol}3`]
    };
}

function formatDateStamp() {
    return new Date().toLocaleDateString('en-KE', { year: 'numeric', month: 'long', day: 'numeric' });
}

/* ===========================
   1. MASTER COURSES CATALOG (.xlsx)
   =========================== */
function buildCoursesCatalogXlsx({ courses = [], filterLabel = 'All 5 Schools', schoolsCount = 5, majorsCount = 0 }) {
    const headers = ['#', 'School Code', 'School Name', 'Major Code', 'Major / Programme', 'Semester', 'Course Code', 'Course Title', 'Units', 'Category'];
    const numCols = headers.length;
    const banner = makeBannerRows(
        numCols,
        'SAVANNAH VALLEY UNIVERSITY  —  OFFICIAL MASTER COURSE CATALOG',
        'Official Master Course Catalog — Accredited Degree Programmes & Credit Units',
        `Scope: ${filterLabel}   |   Generated: ${formatDateStamp()}   |   Courses Listed: ${courses.length}   |   3 Units / Course`
    );

    const rows = [
        ...banner.rows,
        { r: 4, height: 8, cells: [] },
        {
            r: 5,
            height: 26,
            cells: headers.map((h, i) => ({ c: i + 1, v: h, s: S.HEADER }))
        }
    ];

    let totalUnits = 0;
    courses.forEach((c, idx) => {
        const isOdd = idx % 2 === 1;
        const txt = isOdd ? S.TEXT_ODD : S.TEXT_EVEN;
        const ctr = isOdd ? S.CENTER_ODD : S.CENTER_EVEN;
        const units = Number(c.units) || 3;
        totalUnits += units;
        rows.push({
            r: 6 + idx,
            height: 20,
            cells: [
                { c: 1, v: idx + 1, s: ctr, t: 'number' },
                { c: 2, v: c.schoolCode || '', s: ctr },
                { c: 3, v: c.schoolName || '', s: txt },
                { c: 4, v: c.majorCode || '', s: ctr },
                { c: 5, v: c.majorName || '', s: txt },
                { c: 6, v: `Semester ${c.semesterNumber || 1}`, s: ctr },
                { c: 7, v: c.code || '', s: ctr },
                { c: 8, v: c.title || '', s: txt },
                { c: 9, v: units, s: ctr, t: 'number' },
                { c: 10, v: c.category || 'Major', s: ctr }
            ]
        });
    });

    const totalRowIdx = 6 + courses.length;
    rows.push({
        r: totalRowIdx,
        height: 24,
        cells: [
            { c: 1, v: '', s: S.TOTAL_LABEL },
            { c: 2, v: 'TOTAL SUMMARY', s: S.TOTAL_LABEL },
            { c: 3, v: '', s: S.TOTAL_LABEL },
            { c: 4, v: '', s: S.TOTAL_LABEL },
            { c: 5, v: '', s: S.TOTAL_LABEL },
            { c: 6, v: '', s: S.TOTAL_LABEL },
            { c: 7, v: `${courses.length} Courses`, s: S.TOTAL_CENTER },
            { c: 8, v: '', s: S.TOTAL_LABEL },
            { c: 9, v: totalUnits, s: S.TOTAL_CENTER, t: 'number' },
            { c: 10, v: 'Total Units', s: S.TOTAL_CENTER }
        ]
    });

    const footerIdx = totalRowIdx + 2;
    rows.push({
        r: footerIdx,
        height: 24,
        cells: Array.from({ length: numCols }, (_, i) => ({
            c: i + 1,
            v: i === 0 ? 'Official Academic Catalog — Issued by the Office of the Registrar, Savannah Valley University · P.O. Box 14634-00800, Nairobi, Kenya · registrar@svu.ac.ke · +254 700 100 300' : '',
            s: S.FOOTER
        }))
    });

    const merges = [
        ...banner.merges,
        `B${totalRowIdx}:F${totalRowIdx}`,
        `A${footerIdx}:${colLetter(numCols)}${footerIdx}`
    ];

    // Sheet 2: School Summary
    const schoolStats = new Map();
    for (const c of courses) {
        const key = c.schoolCode || c.schoolName || 'SVU';
        if (!schoolStats.has(key)) {
            schoolStats.set(key, { code: c.schoolCode || '', name: c.schoolName || key, majors: new Set(), courses: 0, units: 0 });
        }
        const st = schoolStats.get(key);
        if (c.majorId) st.majors.add(c.majorId);
        st.courses += 1;
        st.units += Number(c.units) || 3;
    }

    const s2Banner = makeBannerRows(
        5,
        'SAVANNAH VALLEY UNIVERSITY  —  COURSES SUMMARY BY SCHOOL',
        'Executive overview of published majors, course counts, and credit units grouped by academic school.',
        `Schools Covered: ${schoolStats.size || schoolsCount}   |   Majors Included: ${majorsCount || [...schoolStats.values()].reduce((a, b) => a + b.majors.size, 0)}   |   Generated: ${formatDateStamp()}`
    );
    const s2Rows = [
        ...s2Banner.rows,
        { r: 4, height: 8, cells: [] },
        {
            r: 5,
            height: 26,
            cells: ['School Code', 'Academic School Name', 'Majors Count', 'Courses Listed', 'Total Units'].map((h, i) => ({ c: i + 1, v: h, s: S.HEADER }))
        }
    ];
    [...schoolStats.values()].forEach((st, idx) => {
        const isOdd = idx % 2 === 1;
        const txt = isOdd ? S.TEXT_ODD : S.TEXT_EVEN;
        const ctr = isOdd ? S.CENTER_ODD : S.CENTER_EVEN;
        s2Rows.push({
            r: 6 + idx,
            height: 21,
            cells: [
                { c: 1, v: st.code, s: ctr },
                { c: 2, v: st.name, s: txt },
                { c: 3, v: st.majors.size, s: ctr, t: 'number' },
                { c: 4, v: st.courses, s: ctr, t: 'number' },
                { c: 5, v: st.units, s: ctr, t: 'number' }
            ]
        });
    });

    return buildBrandedWorkbook([
        {
            name: 'Course Catalog',
            colWidths: [6, 13, 30, 13, 32, 13, 13, 38, 9, 16],
            rows,
            merges,
            autoFilterRef: `A5:J${5 + Math.max(courses.length, 1)}`,
            freezeRow: 5
        },
        {
            name: 'Summary by School',
            colWidths: [14, 40, 15, 16, 15],
            rows: s2Rows,
            merges: s2Banner.merges,
            freezeRow: 5
        }
    ]);
}

/* ===========================
   2. STUDENT COURSE REGISTRATION & FEE DATASHEET (.xlsx)
   =========================== */
function buildStudentDatasheetXlsx({ profile = {}, semester = 'Fall 2026', courses = [], fees = {}, clearance = {}, totalCredits = 0 }) {
    const numCols = 8;
    const banner = makeBannerRows(
        numCols,
        'SAVANNAH VALLEY UNIVERSITY  —  COURSE REGISTRATION & FEE DATASHEET',
        'Semester Course Registration, Timetable & Fee Breakdown (KES)',
        `Student: ${profile.name || 'Student'}   |   Reg No.: ${profile.studentId || '—'}   |   Semester: ${semester}   |   Generated: ${formatDateStamp()}`
    );

    const rows = [
        ...banner.rows,
        { r: 4, height: 8, cells: [] },
        // Student meta key-value block (rows 5-7)
        {
            r: 5,
            height: 21,
            cells: [
                { c: 1, v: 'Student Full Name', s: S.META_KEY }, { c: 2, v: '', s: S.META_KEY },
                { c: 3, v: profile.name || '—', s: S.META_VAL }, { c: 4, v: '', s: S.META_VAL },
                { c: 5, v: 'Registration No.', s: S.META_KEY },
                { c: 6, v: profile.studentId || '—', s: S.META_VAL }, { c: 7, v: '', s: S.META_VAL }, { c: 8, v: '', s: S.META_VAL }
            ]
        },
        {
            r: 6,
            height: 21,
            cells: [
                { c: 1, v: 'Degree Programme', s: S.META_KEY }, { c: 2, v: '', s: S.META_KEY },
                { c: 3, v: profile.program || '—', s: S.META_VAL }, { c: 4, v: '', s: S.META_VAL },
                { c: 5, v: 'Academic Semester', s: S.META_KEY },
                { c: 6, v: semester, s: S.META_VAL }, { c: 7, v: '', s: S.META_VAL }, { c: 8, v: '', s: S.META_VAL }
            ]
        },
        {
            r: 7,
            height: 21,
            cells: [
                { c: 1, v: 'Total Registered Units', s: S.META_KEY }, { c: 2, v: '', s: S.META_KEY },
                { c: 3, v: `${totalCredits} Units (${courses.length} Courses)`, s: S.META_VAL }, { c: 4, v: '', s: S.META_VAL },
                { c: 5, v: 'Financial Clearance', s: S.META_KEY },
                { c: 6, v: String(clearance?.status || 'Pending').toUpperCase(), s: S.META_VAL }, { c: 7, v: '', s: S.META_VAL }, { c: 8, v: '', s: S.META_VAL }
            ]
        },
        { r: 8, height: 10, cells: [] },
        {
            r: 9,
            height: 24,
            cells: Array.from({ length: numCols }, (_, i) => ({
                c: i + 1,
                v: i === 0 ? 'SECTION A  —  REGISTERED COURSES, LECTURERS, VENUES & TIMETABLE' : '',
                s: S.SECTION
            }))
        },
        {
            r: 10,
            height: 25,
            cells: ['Course Code', 'Course Title', 'Units', 'Lecturer', 'Days', 'Time', 'Venue / Room', 'Tuition (KES)'].map((h, i) => ({ c: i + 1, v: h, s: S.HEADER }))
        }
    ];

    courses.forEach((c, idx) => {
        const isOdd = idx % 2 === 1;
        const txt = isOdd ? S.TEXT_ODD : S.TEXT_EVEN;
        const ctr = isOdd ? S.CENTER_ODD : S.CENTER_EVEN;
        const kes = isOdd ? S.KES_ODD : S.KES_EVEN;
        rows.push({
            r: 11 + idx,
            height: 21,
            cells: [
                { c: 1, v: c.code || '', s: ctr },
                { c: 2, v: c.title || '', s: txt },
                { c: 3, v: Number(c.credits) || 3, s: ctr, t: 'number' },
                { c: 4, v: c.lecturer || 'TBA', s: txt },
                { c: 5, v: (c.days || []).join(' / '), s: ctr },
                { c: 6, v: `${c.startTime || ''} - ${c.endTime || ''}`, s: ctr },
                { c: 7, v: c.room || 'TBA', s: txt },
                { c: 8, v: Number(c.tuitionFee) || 0, s: kes, t: 'number' }
            ]
        });
    });

    const coursesTotalRow = 11 + courses.length;
    rows.push({
        r: coursesTotalRow,
        height: 23,
        cells: [
            { c: 1, v: 'TOTAL REGISTERED TUITION', s: S.TOTAL_LABEL },
            { c: 2, v: '', s: S.TOTAL_LABEL },
            { c: 3, v: totalCredits, s: S.TOTAL_CENTER, t: 'number' },
            { c: 4, v: '', s: S.TOTAL_LABEL },
            { c: 5, v: '', s: S.TOTAL_LABEL },
            { c: 6, v: '', s: S.TOTAL_LABEL },
            { c: 7, v: '', s: S.TOTAL_LABEL },
            { c: 8, v: Number(fees.tuitionTotal) || 0, s: S.TOTAL_KES, t: 'number' }
        ]
    });

    const feeSecRow = coursesTotalRow + 2;
    rows.push({
        r: feeSecRow,
        height: 24,
        cells: Array.from({ length: numCols }, (_, i) => ({
            c: i + 1,
            v: i === 0 ? 'SECTION B  —  ITEMIZED SEMESTER FEE BREAKDOWN (KES)' : '',
            s: S.SECTION
        }))
    });

    const feeItems = [
        { label: 'Total Registered Course Tuition', amount: Number(fees.tuitionTotal) || 0 },
        ...((fees.mandatoryFees || []).map((f) => ({ label: f.label || 'Statutory Fee', amount: Number(f.amount) || 0 })))
    ];

    const merges = [
        ...banner.merges,
        'A5:B5', 'C5:D5', 'F5:H5',
        'A6:B6', 'C6:D6', 'F6:H6',
        'A7:B7', 'C7:D7', 'F7:H7',
        'A9:H9',
        `A${coursesTotalRow}:B${coursesTotalRow}`,
        `D${coursesTotalRow}:G${coursesTotalRow}`,
        `A${feeSecRow}:H${feeSecRow}`
    ];

    let cur = feeSecRow + 1;
    feeItems.forEach((item, idx) => {
        const isOdd = idx % 2 === 1;
        const txt = isOdd ? S.TEXT_ODD : S.TEXT_EVEN;
        const kes = isOdd ? S.KES_ODD : S.KES_EVEN;
        rows.push({
            r: cur,
            height: 20,
            cells: [
                { c: 1, v: item.label, s: txt },
                { c: 2, v: '', s: txt }, { c: 3, v: '', s: txt }, { c: 4, v: '', s: txt },
                { c: 5, v: '', s: txt }, { c: 6, v: '', s: txt }, { c: 7, v: '', s: txt },
                { c: 8, v: item.amount, s: kes, t: 'number' }
            ]
        });
        merges.push(`A${cur}:G${cur}`);
        cur += 1;
    });

    const summaryLines = [
        ['TOTAL SEMESTER FEES BILLED (KES)', Number(fees.totalBilled) || 0],
        ['TOTAL VERIFIED PAYMENTS RECEIVED (KES)', Number(fees.totalPaid) || 0],
        ['CURRENT BALANCE DUE (KES)', Number(fees.balance) || 0]
    ];
    summaryLines.forEach(([label, val]) => {
        rows.push({
            r: cur,
            height: 23,
            cells: [
                { c: 1, v: label, s: S.TOTAL_LABEL },
                { c: 2, v: '', s: S.TOTAL_LABEL }, { c: 3, v: '', s: S.TOTAL_LABEL }, { c: 4, v: '', s: S.TOTAL_LABEL },
                { c: 5, v: '', s: S.TOTAL_LABEL }, { c: 6, v: '', s: S.TOTAL_LABEL }, { c: 7, v: '', s: S.TOTAL_LABEL },
                { c: 8, v: val, s: S.TOTAL_KES, t: 'number' }
            ]
        });
        merges.push(`A${cur}:G${cur}`);
        cur += 1;
    });

    rows.push({
        r: cur + 1,
        height: 24,
        cells: Array.from({ length: numCols }, (_, i) => ({
            c: i + 1,
            v: i === 0 ? `Payment Due Date: ${fees.dueDate || 'TBA'}   |   Office of Student Finance: finance@svu.ac.ke · +254 700 100 320` : '',
            s: S.FOOTER
        }))
    });
    merges.push(`A${cur + 1}:H${cur + 1}`);

    return buildBrandedWorkbook([
        {
            name: 'Course & Fee Datasheet',
            colWidths: [14, 34, 9, 25, 13, 16, 22, 18],
            rows,
            merges
        }
    ]);
}

/* ===========================
   3. FACULTY & ADJUNCT DIRECTORY (.xlsx)
   =========================== */
function buildFacultyDirectoryXlsx({ lecturers = [], schools = [], courses = [], filterLabel = 'All 5 Schools' }) {
    const headers = ['#', 'Staff No.', 'Full Name', 'Academic Title', 'Appointment', 'School', 'University Email', 'Specialization', 'Assigned Classes', 'Load'];
    const numCols = headers.length;
    const schoolById = new Map((schools || []).map((s) => [String(s.id || '').toLowerCase(), s]));

    const banner = makeBannerRows(
        numCols,
        'SAVANNAH VALLEY UNIVERSITY  —  FACULTY & ADJUNCT LECTURERS DIRECTORY',
        'Office of the Registrar — Faculty & Adjunct Academic Staff Register',
        `Filter: ${filterLabel}   |   Total Academic Staff: ${lecturers.length}   |   Generated: ${formatDateStamp()}`
    );

    const rows = [
        ...banner.rows,
        { r: 4, height: 8, cells: [] },
        {
            r: 5,
            height: 26,
            cells: headers.map((h, i) => ({ c: i + 1, v: h, s: S.HEADER }))
        }
    ];

    let fullTimeCount = 0;
    let adjunctCount = 0;
    lecturers.forEach((l, idx) => {
        const isOdd = idx % 2 === 1;
        const txt = isOdd ? S.TEXT_ODD : S.TEXT_EVEN;
        const ctr = isOdd ? S.CENTER_ODD : S.CENTER_EVEN;
        const isAdjunct = l.employmentType === 'adjunct';
        if (isAdjunct) adjunctCount += 1;
        else fullTimeCount += 1;
        const school = schoolById.get(String(l.schoolId || '').toLowerCase());
        const assigned = courses.filter((c) => c.lecturerId === l.id || (c.lecturer && l.name && c.lecturer.toLowerCase() === l.name.toLowerCase()));
        rows.push({
            r: 6 + idx,
            height: 21,
            cells: [
                { c: 1, v: idx + 1, s: ctr, t: 'number' },
                { c: 2, v: l.staffNumber || 'Pending', s: ctr },
                { c: 3, v: l.name || '', s: txt },
                { c: 4, v: l.title || (isAdjunct ? 'Adjunct Lecturer' : 'Lecturer'), s: txt },
                { c: 5, v: isAdjunct ? 'Adjunct Lecturer' : 'Full-Time Faculty', s: ctr },
                { c: 6, v: school ? `${school.name} (${school.code})` : (l.schoolId || ''), s: txt },
                { c: 7, v: l.email || '', s: txt },
                { c: 8, v: l.specialization || '', s: txt },
                { c: 9, v: assigned.map((c) => c.code).join(', ') || 'Unassigned', s: txt },
                { c: 10, v: `${assigned.length} / ${l.maxCoursesPerTerm || (isAdjunct ? 2 : 4)}`, s: ctr }
            ]
        });
    });

    const totalRow = 6 + lecturers.length;
    rows.push({
        r: totalRow,
        height: 24,
        cells: [
            { c: 1, v: '', s: S.TOTAL_LABEL },
            { c: 2, v: `TOTAL: ${lecturers.length}`, s: S.TOTAL_CENTER },
            { c: 3, v: `Full-Time Faculty: ${fullTimeCount}   |   Adjunct Lecturers: ${adjunctCount}`, s: S.TOTAL_LABEL },
            { c: 4, v: '', s: S.TOTAL_LABEL }, { c: 5, v: '', s: S.TOTAL_LABEL },
            { c: 6, v: '', s: S.TOTAL_LABEL }, { c: 7, v: '', s: S.TOTAL_LABEL },
            { c: 8, v: '', s: S.TOTAL_LABEL }, { c: 9, v: '', s: S.TOTAL_LABEL },
            { c: 10, v: 'Active', s: S.TOTAL_CENTER }
        ]
    });

    const merges = [...banner.merges, `C${totalRow}:I${totalRow}`];

    return buildBrandedWorkbook([
        {
            name: 'Faculty & Adjunct Directory',
            colWidths: [6, 15, 27, 22, 18, 30, 26, 30, 22, 11],
            rows,
            merges,
            autoFilterRef: `A5:J${5 + Math.max(lecturers.length, 1)}`,
            freezeRow: 5
        }
    ]);
}

/* ===========================
   4. CLASS ENROLLMENT ROSTER (.xlsx)
   =========================== */
function buildClassRosterXlsx({ course = {}, students = [], semester = 'Fall 2026', hideGrades = false }) {
    const headers = hideGrades
        ? ['#', 'Reg No.', 'Student Name', 'University Email', 'Programme', 'Level', 'Enrollment Status']
        : ['#', 'Reg No.', 'Student Name', 'University Email', 'Programme', 'Level', 'CGPA (4.0)', 'Academic Standing'];
    const numCols = headers.length;
    const banner = makeBannerRows(
        numCols,
        `SAVANNAH VALLEY UNIVERSITY  —  OFFICIAL CLASS ENROLLMENT ROSTER`,
        `Official Class Register — ${course.code || ''} ${course.title || ''} (${semester})`,
        `Lecturer: ${course.lecturer || 'TBA'}   |   Schedule: ${(course.days || []).join(', ')} ${course.startTime || ''}-${course.endTime || ''}   |   Venue: ${course.room || 'TBA'}   |   Generated: ${formatDateStamp()}`
    );

    const rows = [
        ...banner.rows,
        { r: 4, height: 8, cells: [] },
        {
            r: 5,
            height: 21,
            cells: hideGrades
                ? [
                    { c: 1, v: 'Course Code & Title', s: S.META_KEY }, { c: 2, v: '', s: S.META_KEY },
                    { c: 3, v: `${course.code || ''} — ${course.title || ''}`, s: S.META_VAL }, { c: 4, v: '', s: S.META_VAL },
                    { c: 5, v: 'Enrolled / Cap', s: S.META_KEY },
                    { c: 6, v: `${students.length} / ${course.capacity || 45}`, s: S.META_VAL },
                    { c: 7, v: `${Number(course.credits) || 3} Units`, s: S.META_VAL }
                ]
                : [
                    { c: 1, v: 'Course Code & Title', s: S.META_KEY }, { c: 2, v: '', s: S.META_KEY },
                    { c: 3, v: `${course.code || ''} — ${course.title || ''}`, s: S.META_VAL }, { c: 4, v: '', s: S.META_VAL },
                    { c: 5, v: 'Enrolled / Capacity', s: S.META_KEY },
                    { c: 6, v: `${students.length} / ${course.capacity || 45} Students`, s: S.META_VAL },
                    { c: 7, v: 'Units', s: S.META_KEY },
                    { c: 8, v: Number(course.credits) || 3, s: S.META_VAL, t: 'number' }
                ]
        },
        { r: 6, height: 8, cells: [] },
        {
            r: 7,
            height: 26,
            cells: headers.map((h, i) => ({ c: i + 1, v: h, s: S.HEADER }))
        }
    ];

    students.forEach((s, idx) => {
        const isOdd = idx % 2 === 1;
        const txt = isOdd ? S.TEXT_ODD : S.TEXT_EVEN;
        const ctr = isOdd ? S.CENTER_ODD : S.CENTER_EVEN;
        rows.push({
            r: 8 + idx,
            height: 20,
            cells: hideGrades
                ? [
                    { c: 1, v: idx + 1, s: ctr, t: 'number' },
                    { c: 2, v: s.profile?.studentId || s.uid?.slice(0, 8) || '', s: ctr },
                    { c: 3, v: s.profile?.name || 'Student', s: txt },
                    { c: 4, v: s.profile?.email || '', s: txt },
                    { c: 5, v: s.profile?.program || '—', s: txt },
                    { c: 6, v: s.profile?.yearOfStudy || '—', s: ctr },
                    { c: 7, v: 'Enrolled', s: ctr }
                ]
                : [
                    { c: 1, v: idx + 1, s: ctr, t: 'number' },
                    { c: 2, v: s.profile?.studentId || s.uid?.slice(0, 8) || '', s: ctr },
                    { c: 3, v: s.profile?.name || 'Student', s: txt },
                    { c: 4, v: s.profile?.email || '', s: txt },
                    { c: 5, v: s.profile?.program || '—', s: txt },
                    { c: 6, v: s.profile?.yearOfStudy || '—', s: ctr },
                    { c: 7, v: Number(s.cgpa || 0).toFixed(2), s: ctr },
                    { c: 8, v: s.standing || 'Good Standing', s: ctr }
                ]
        });
    });

    const totalRow = 8 + students.length;
    rows.push({
        r: totalRow,
        height: 23,
        cells: hideGrades
            ? [
                { c: 1, v: '', s: S.TOTAL_LABEL },
                { c: 2, v: 'TOTAL ENROLLED', s: S.TOTAL_LABEL },
                { c: 3, v: `${students.length} Student${students.length === 1 ? '' : 's'}`, s: S.TOTAL_LABEL },
                { c: 4, v: '', s: S.TOTAL_LABEL }, { c: 5, v: '', s: S.TOTAL_LABEL }, { c: 6, v: '', s: S.TOTAL_LABEL },
                { c: 7, v: semester, s: S.TOTAL_CENTER }
            ]
            : [
                { c: 1, v: '', s: S.TOTAL_LABEL },
                { c: 2, v: 'TOTAL ENROLLED', s: S.TOTAL_LABEL },
                { c: 3, v: `${students.length} Student${students.length === 1 ? '' : 's'}`, s: S.TOTAL_LABEL },
                { c: 4, v: '', s: S.TOTAL_LABEL }, { c: 5, v: '', s: S.TOTAL_LABEL },
                { c: 6, v: '', s: S.TOTAL_LABEL }, { c: 7, v: '', s: S.TOTAL_LABEL },
                { c: 8, v: semester, s: S.TOTAL_CENTER }
            ]
    });

    const endCol = colLetter(numCols);
    const merges = [...banner.merges, 'A5:B5', 'C5:D5', `C${totalRow}:${colLetter(numCols - 1)}${totalRow}`];

    return buildBrandedWorkbook([
        {
            name: 'Class Roster',
            colWidths: hideGrades ? [6, 15, 28, 28, 30, 14, 18] : [6, 15, 28, 28, 30, 14, 12, 18],
            rows,
            merges,
            autoFilterRef: `A7:${endCol}${7 + Math.max(students.length, 1)}`,
            freezeRow: 7
        }
    ]);
}

module.exports = {
    buildZipBuffer,
    buildBrandedWorkbook,
    buildCoursesCatalogXlsx,
    buildStudentDatasheetXlsx,
    buildFacultyDirectoryXlsx,
    buildClassRosterXlsx
};
