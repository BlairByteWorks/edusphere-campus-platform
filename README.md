# EduSphere — Smart University Campus Platform

**Savannah Valley University (SVU)** is a full-stack university management and smart campus platform powered by **EduSphere**. It connects prospective applicants, admitted students, faculty/adjunct lecturers, and segregated university administration offices (**University Registrar**, **Office of the Finance Director**, **ICT & Digital Services**, and **Super Admin**) inside a single cohesive web application.

Built with **Vanilla ES Modules, HTML5, CSS3, Node.js, Express, Firebase Auth, and Cloud Firestore**, featuring **zero-dependency pure-Node binary PDF (1.4) and styled Excel (`.xlsx`) document generators**.

---

## Highlights & Core Capabilities

### 1. Public University Website & Admissions (`#home`, `#programs`, `#courses`, `#apply`)
- **Responsive University Showcase (`#home`)**: 5-slide hero gallery, interactive 5-school explorer, campus facilities showcase with branded plaques, and an asymmetric editorial bento showcase for varsity athletics (Football, Basketball, and Rugby 7s & 15s).
- **Schools, Majors & Fee Structures (`#programs`)**: 5 academic schools with 50-course degree majors (3 units/course, 5 courses/trimester, 10 trimesters), printable A4 prospectuses, and official fee schedules.
- **Master Course Catalog (`#courses`)**: Searchable/filterable catalog across all courses with branded school-colored **Excel (`.xlsx`)** and printable PDF exports.
- **Online Admissions Application (`#apply`)**: Built-in **35mm × 45mm passport photo cropper/editor**, dynamic programme dropdowns, live semester fee preview, and a clean confirmation screen. Pre-admission orientation schedules are strictly restricted to admitted students.

### 2. Segregated Role-Based Administration (`#admin`)
- **Office of the University Registrar**:
  - Admissions review and sequential 10-digit student/staff ID assignment (`20261xxxxx` students, `20262xxxxx` faculty, `20263xxxxx` adjunct).
  - Direct SMTP delivery of **real binary PDF Admission Packs** — signed and sealed with curved-arc vector stamps:
    1. *Offer of Provisional Admission Letter* (embedded passport photo, official ref & reg number)
    2. *Official School & All-Schools Fee Structure* (unit-based KES tuition & statutory fees)
    3. *New Students' 5-Day Orientation Program* (Mon–Fri pre-reporting schedule)
    4. *Full-Year Trimester Academic Calendar* (Fall, Spring & Summer)
  - Faculty & adjunct directory management with direct account registration and clash-free classroom/timetable assignment (max 45 students/room).
  - **US 4.0 GPA & Quality Points Compilation**: Combines confidential lecturer grade submissions into official transcripts and emails signed Official Transcript PDFs.
- **Office of the Finance Director**:
  - School-level unit-based fee structures (KES) and statutory levies.
  - M-Pesa / Bank / sponsor payment authentication and receipt verification.
  - **Course-triggered billing**: Fee balances remain `KES 0` until a student registers their first course.
  - **Clearance rules**: Incoming first-semester students can register immediately (unless placed on a manual hold); continuing students must verify at least 50% of semester fees (or receive Finance Director clearance).
  - Signed **Fee Balance Statement PDFs** emailed directly from the system.
- **ICT & Digital Services**:
  - Account provisioning (`<initial><surname>@svu.ac.ke` and `<id>.Sv` default temporary passwords).
  - Password reset request queue and credential emails.
  - Live SMTP configuration panel.
- **Super Admin**: Full institutional oversight across all offices.

### 3. Faculty Teaching Portal (`#faculty`)
- Assigned courses and Monday–Friday teaching timetable.
- Enrolled class rosters with branded **`.xlsx` Excel exports**.
- **Class & Direct Messaging**: Broadcast announcements to a class or send personalized feedback to individual students (portal inbox + optional email notification).
- **Confidential Gradebook**: Submit 0–100 scores with live US 4.0 GPA & Quality Points preview. Strict isolation ensures lecturers see **only** their own submitted grades — never other lecturers' grades or compiled CGPAs.

### 4. Admitted Student Portal (`#portal`)
- Time-of-day personalized dashboard with live registration, GPA, fee balance, and clearance snapshots.
- **Academics (`#academics`)**: Clash-free course registration (max 5 courses / 15 units), weekly timetable, printable **Course & Fee Datasheet** (PDF & Excel), Unofficial Transcript, and Official Transcript email requests.
- **Student Finance (`#finance`)**: Itemized KES charges, M-Pesa / Bank payment submission, receipt history, and Fee Balance PDF requests.
- **Digital Student ID (`#profile`)**: QR identity card, emergency contact updates, and passport photo display.
- **Campus Life**: Live Cloud Firestore **Room & Personal Study Pod Bookings (`#bookings`)**, **Clubs & Societies (`#clubs`)**, and **Campus Events (`#events`)** with capacities, timings, and full-status indicators.
- **Helpdesk (`#helpdesk`)**: Ticket submission and threaded replies to campus offices.
- Full **Light & Dark theme** support with accessible contrast across every view.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Vanilla JavaScript (ES Modules), HTML5, CSS3 (design tokens, Light/Dark themes) |
| **Backend** | Node.js, Express (`cors`, `dotenv`) |
| **Auth & Database** | Firebase Authentication + Cloud Firestore (`firebase-admin`), with automatic local JSON fallback (`server/data/db.json`) |
| **Documents & Exports** | Custom zero-dependency PDF 1.4 generator (`server/utils/pdf-generator.js`) with curved-arc vector stamps, signatures & embedded JPEG photos; custom zero-dependency OOXML `.xlsx` generator (`server/utils/xlsx-generator.js`) |
| **Email Delivery** | Nodemailer (SMTP) with runtime configuration |
| **Testing** | Jest (`npm test`) |

---

## Project Structure

```text
edusphere-campus-platform/
├── client/                     # Frontend SPA (Vanilla ES Modules)
│   ├── assets/images/          # Campus, athletics, facility photos & SVU seal SVGs
│   ├── css/                    # Design tokens, layouts, workspace, dark-mode themes
│   ├── js/
│   │   ├── components/         # Navigation, student portal shell
│   │   ├── config/             # Roles, Firebase client config, campus config
│   │   ├── services/           # API clients (academics, finance, admin, bookings, etc.)
│   │   ├── utils/              # Document printer, passport cropper, icons, UI utils
│   │   └── views/              # Home, programs, courses, apply, portal, faculty, admin
│   └── index.html
├── server/                     # Node.js / Express API
│   ├── config/                 # Firebase Admin SDK & role/email policies
│   ├── data/                   # Seed catalogs, rooms/faculty, calendar & campus life
│   ├── middleware/             # Auth & RBAC middleware
│   ├── routes/                 # REST API routes (11 modules)
│   ├── scripts/                # Admin creation & Firestore seeding scripts
│   ├── services/               # Unified data store (Firestore + JSON fallback) & SMTP mailer
│   ├── utils/                  # Binary PDF generator, XLSX generator, GPA & admissions
│   └── index.js                # Express server entrypoint
├── tests/                      # Automated tests
├── .env.example                # Safe environment variable template
├── .gitignore
├── Dockerfile
├── firestore.rules             # Firestore security rules
└── package.json
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 18+** and **npm**
- *(Optional)* A Firebase project with Cloud Firestore enabled (`server/serviceAccountKey.json`)
- *(Optional)* An SMTP account (e.g., Gmail App Password) for direct email delivery

### Setup
```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional for local mode)
cp .env.example .env

# 3. Start the server (serves both frontend and API on port 8000)
npm start
```

Open **`http://localhost:8000`** in your browser.

- **Without `server/serviceAccountKey.json`**, the backend automatically runs against a local JSON store (`server/data/db.json`) so you can explore the platform immediately.
- **With Firebase Admin configured**, seed initial campus life data (study pods, rooms, clubs, events) or create your initial admin account via:
  ```bash
  npm run create-admin
  node server/scripts/seed-campus-life.js
  ```

---

## Security Notes
- Never commit `.env`, `server/serviceAccountKey.json`, or `server/data/db.json` — all are excluded in `.gitignore`.
- Lecturers are isolated to their own grade submissions at both the API layer and in `firestore.rules`.
- Sensitive credentials and password reset flows are restricted to authorized ICT / Super Admin accounts.

---

## License
ISC License
