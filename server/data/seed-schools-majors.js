/* ===========================
   SEED DATA: 5 OFFICIAL SCHOOLS & 10 COMPLETE 50-COURSE MAJORS
   Savannah Valley University — Academic Standard:
   - 5 Courses per Semester × 3 Units per Course = 15 Units / Semester
   - 10 Semesters (Semester 1 – Semester 10)
   - 50 Courses × 3 Units = 150 Total Units Required for Graduation
   =========================== */

const COURSES_PER_SEMESTER = 5;
const UNITS_PER_COURSE = 3;
const TOTAL_COURSES_FOR_GRADUATION = 50;
const TOTAL_UNITS_FOR_GRADUATION = 150;
const TOTAL_SEMESTERS = 10;

const SEED_SCHOOLS = [
    {
        id: 'sst',
        code: 'SST',
        name: 'School of Science & Technology',
        dean: 'Prof. David Kamau, PhD',
        description: 'Advances computing, applied sciences, cybersecurity, software systems, and data innovation for Africa’s digital economy.',
        suggestedRatePerUnit: 19500,
        email: 'sst@svu.ac.ke',
        order: 1
    },
    {
        id: 'sbe',
        code: 'SBE',
        name: 'School of Business & Economics',
        dean: 'Dr. Grace Achieng, PhD',
        description: 'Develops ethical corporate leaders, financial analysts, accountants, and entrepreneurs equipped for regional and global markets.',
        suggestedRatePerUnit: 16500,
        email: 'sbe@svu.ac.ke',
        order: 2
    },
    {
        id: 'shss',
        code: 'SHSS',
        name: 'School of Humanities & Social Sciences',
        dean: 'Dr. Faith Kiprop, PhD',
        description: 'Fosters diplomacy, journalism, digital storytelling, public policy, psychology, and critical inquiry across society.',
        suggestedRatePerUnit: 14500,
        email: 'shss@svu.ac.ke',
        order: 3
    },
    {
        id: 'snhs',
        code: 'SNHS',
        name: 'School of Nursing & Health Sciences',
        dean: 'Prof. Beatrice Wanjiku, PhD',
        description: 'Trains compassionate registered nurses, public health practitioners, and clinical leaders through rigorous hospital practicums.',
        suggestedRatePerUnit: 21000,
        email: 'snhs@svu.ac.ke',
        order: 4
    },
    {
        id: 'seas',
        code: 'SEAS',
        name: 'School of Engineering & Applied Sciences',
        dean: 'Eng. Prof. Samuel Njoroge, PhD',
        description: 'Prepares engineers, statisticians, and applied scientists to design resilient energy, infrastructure, and analytical systems.',
        suggestedRatePerUnit: 20000,
        email: 'seas@svu.ac.ke',
        order: 5
    }
];

function buildCurriculumFromSemesters(prefix, semestersSpec) {
    const cleanPrefix = String(prefix || 'GEN').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4) || 'GEN';
    const courses = [];
    let globalIdx = 1;

    for (let sem = 1; sem <= TOTAL_SEMESTERS; sem += 1) {
        const list = semestersSpec[sem - 1] || [];
        const level = Math.min(4, Math.ceil(sem / 2.5));
        for (let slot = 1; slot <= COURSES_PER_SEMESTER; slot += 1) {
            const entry = list[slot - 1];
            const title = typeof entry === 'string'
                ? entry
                : (entry?.title || `${cleanPrefix} Special Topics ${sem}.${slot}`);
            const category = typeof entry === 'object' && entry?.category
                ? entry.category
                : (sem === 10 && slot >= 4 ? 'Capstone' : (slot === 5 && sem >= 3 ? 'Lab/Practicum' : (sem <= 2 ? 'Core' : 'Major')));
            const codeNum = level * 100 + ((sem - 1) % 2) * 20 + slot * 2;
            const code = typeof entry === 'object' && entry?.code
                ? entry.code
                : `${cleanPrefix} ${String(codeNum).padStart(3, '0')}`;

            courses.push({
                id: `${cleanPrefix}-${sem}-${slot}`,
                code,
                title,
                semesterNumber: sem,
                units: UNITS_PER_COURSE,
                category,
                order: globalIdx
            });
            globalIdx += 1;
        }
    }

    return courses;
}

function buildStarterCurriculum(prefix = 'GEN', majorName = 'Major Programme', schoolCode = 'SVU') {
    const cleanPrefix = String(prefix || 'GEN').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 4) || 'GEN';
    const label = String(majorName || 'Major').replace(/^(BSc\.|BA\.|Bachelor of|MSc\.)\s*/i, '').trim() || cleanPrefix;

    const semestersSpec = [
        [
            { title: 'Academic Writing & Communication Skills', category: 'Core' },
            { title: 'Critical Thinking & Problem Solving', category: 'Core' },
            { title: 'Information Literacy & Digital Foundations', category: 'Core' },
            { title: `Foundations of ${label}`, category: 'Major' },
            { title: 'Quantitative Methods I', category: 'Core' }
        ],
        [
            { title: 'Research Methodology Fundamentals', category: 'Core' },
            { title: 'Ethics, Governance & Citizenship', category: 'Core' },
            { title: `Principles of ${label} I`, category: 'Major' },
            { title: 'Applied Statistics & Data Literacy', category: 'Core' },
            { title: `${label} Studio / Lab I`, category: 'Lab/Practicum' }
        ],
        [
            { title: `Principles of ${label} II`, category: 'Major' },
            { title: `${label} Systems & Frameworks`, category: 'Major' },
            { title: 'Project Planning & Management I', category: 'Core' },
            { title: 'Entrepreneurship & Innovation', category: 'Core' },
            { title: `${label} Practical Workshop I`, category: 'Lab/Practicum' }
        ],
        [
            { title: `Intermediate ${label} Analysis`, category: 'Major' },
            { title: `${label} Design & Practice`, category: 'Major' },
            { title: 'Policy, Law & Professional Standards', category: 'Core' },
            { title: 'Digital Tools for Modern Practice', category: 'Major' },
            { title: `${label} Studio / Lab II`, category: 'Lab/Practicum' }
        ],
        [
            { title: `Advanced ${label} Methods I`, category: 'Major' },
            { title: `${label} Quality Assurance & Metrics`, category: 'Major' },
            { title: 'Economics & Resource Allocation', category: 'Core' },
            { title: 'Interdisciplinary Elective I', category: 'Core' },
            { title: `${label} Practical Workshop II`, category: 'Lab/Practicum' }
        ],
        [
            { title: `Advanced ${label} Methods II`, category: 'Major' },
            { title: `${label} Operations & Strategy`, category: 'Major' },
            { title: 'Leadership & Team Dynamics', category: 'Core' },
            { title: `${label} Elective I`, category: 'Major' },
            { title: `${label} Applied Fieldwork I`, category: 'Lab/Practicum' }
        ],
        [
            { title: `${label} Contemporary Issues`, category: 'Major' },
            { title: `Global Perspectives in ${label}`, category: 'Major' },
            { title: 'Research Design & Proposal Writing', category: 'Core' },
            { title: `${label} Elective II`, category: 'Major' },
            { title: `${label} Simulation & Lab III`, category: 'Lab/Practicum' }
        ],
        [
            { title: `Specialized Topics in ${label} I`, category: 'Major' },
            { title: `${label} Risk & Compliance`, category: 'Major' },
            { title: 'Data-Driven Decision Making', category: 'Core' },
            { title: `${label} Elective III`, category: 'Major' },
            { title: 'Industrial Attachment Preparation', category: 'Lab/Practicum' }
        ],
        [
            { title: `Specialized Topics in ${label} II`, category: 'Major' },
            { title: `${label} Seminar & Case Studies`, category: 'Major' },
            { title: 'Industrial Attachment / Practicum', category: 'Lab/Practicum' },
            { title: 'Professional Practice & Career Readiness', category: 'Core' },
            { title: 'Capstone Project I (Design & Research)', category: 'Capstone' }
        ],
        [
            { title: `Strategic Management in ${label}`, category: 'Major' },
            { title: 'Innovation, Sustainability & Impact', category: 'Core' },
            { title: `${schoolCode} Interdisciplinary Seminar`, category: 'Major' },
            { title: 'Capstone Project II (Implementation & Defense)', category: 'Capstone' },
            { title: 'Comprehensive Exit Colloquium', category: 'Capstone' }
        ]
    ];

    return buildCurriculumFromSemesters(cleanPrefix, semestersSpec);
}

const MAJOR_SPECS = [
    /* ---- 1. School of Science & Technology (SST) ---- */
    {
        id: 'bsc-applied-computer-technology',
        code: 'ACT',
        name: 'BSc. Applied Computer Technology',
        schoolId: 'sst',
        degreeLevel: 'Undergraduate',
        description: 'Combines core computer science, cloud infrastructure, full-stack web engineering, cybersecurity, and applied AI for modern enterprises.',
        semesters: [
            ['Academic Writing & Communication Skills', 'Introduction to Computing & Systems', 'Calculus & Analytical Geometry', 'Digital Logic Design', 'Structured Programming (C)'],
            ['Discrete Mathematics I', 'Object-Oriented Programming', 'Web Design & Frontend Fundamentals', 'Computer Organization & Architecture', { title: 'Linux Administration Lab', category: 'Lab/Practicum' }],
            ['Data Structures & Algorithms', 'Database Management Systems I', 'Probability & Applied Statistics', 'Networking Fundamentals', { title: 'Java Programming Workshop', category: 'Lab/Practicum' }],
            ['Operating Systems', 'Software Engineering Principles', 'Database Systems & Cloud Storage', 'Human-Computer Interaction', { title: 'Full-Stack Web Dev Lab', category: 'Lab/Practicum' }],
            ['Computer Networks & Routing', 'Algorithm Design & Analysis', 'Mobile Application Development', 'Systems Analysis & Design', { title: 'Cloud DevOps Practicum', category: 'Lab/Practicum' }],
            ['Information Security & Cryptography', 'Distributed Computing Systems', 'Data Analytics & Visualization', 'IT Project Management', { title: 'Network Security Lab', category: 'Lab/Practicum' }],
            ['Artificial Intelligence Foundations', 'Enterprise Application Architecture', 'Internet of Things (IoT) Systems', 'Research Methods in Computing', { title: 'Machine Learning Studio', category: 'Lab/Practicum' }],
            ['Ethical Hacking & Penetration Testing', 'Big Data Engineering', 'Tech Entrepreneurship & Strategy', 'ICT Policy, Law & Ethics', { title: 'Systems Integration Lab', category: 'Lab/Practicum' }],
            ['Cloud Security & Governance', 'Natural Language Processing', 'Emerging Computing Technologies', { title: 'Industrial Attachment (Computing)', category: 'Lab/Practicum' }, { title: 'Capstone Project I (Proposal)', category: 'Capstone' }],
            ['Digital Transformation Leadership', 'Software Quality & Auditing', 'Computing Professional Seminar', { title: 'Capstone Project II (Defense)', category: 'Capstone' }, { title: 'Applied Tech Exit Colloquium', category: 'Capstone' }]
        ]
    },
    {
        id: 'bsc-software-engineering',
        code: 'SWE',
        name: 'BSc. Software Engineering',
        schoolId: 'sst',
        degreeLevel: 'Undergraduate',
        description: 'Focuses on end-to-end software lifecycle engineering, architecture, DevOps automation, automated testing, and reliable scalable products.',
        semesters: [
            ['Academic Writing & Rhetoric', 'Foundations of Software Engineering', 'Linear Algebra & Matrices', 'Programming Fundamentals (Python)', 'Computing Hardware & Systems'],
            ['Discrete Structures', 'Object-Oriented Design (Java)', 'Requirements Engineering', 'Web Technologies & APIs', { title: 'Version Control & Git Lab', category: 'Lab/Practicum' }],
            ['Data Structures & Algorithms', 'Relational Database Design', 'Software Modeling & UML', 'Operating Systems Concepts', { title: 'UI/UX Prototyping Studio', category: 'Lab/Practicum' }],
            ['Software Architecture & Patterns', 'Backend Engineering & Microservices', 'Applied Statistics for Engineers', 'Computer Networking Essentials', { title: 'Agile Sprint Studio I', category: 'Lab/Practicum' }],
            ['Software Testing & QA Automation', 'Mobile Engineering (Cross-Platform)', 'Formal Methods & Verification', 'NoSQL & Distributed Databases', { title: 'CI/CD & Containerization Lab', category: 'Lab/Practicum' }],
            ['Secure Software Development', 'Cloud-Native Systems Engineering', 'Technical Documentation & Specs', 'Product Management & Metrics', { title: 'Agile Sprint Studio II', category: 'Lab/Practicum' }],
            ['DevSecOps & Site Reliability', 'Design of Compilers & Interpreters', 'Machine Learning for Engineers', 'Research Methodology in SE', { title: 'Performance Testing Lab', category: 'Lab/Practicum' }],
            ['Distributed Ledger & Web3 Basics', 'Software Maintenance & Evolution', 'Software Engineering Ethics & IP', 'Enterprise Systems Integration', { title: 'Open Source Practicum', category: 'Lab/Practicum' }],
            ['AI-Assisted Software Systems', 'Engineering Economics & Strategy', 'Global Software Delivery', { title: 'Industrial Attachment (Software)', category: 'Lab/Practicum' }, { title: 'Senior Capstone Project I', category: 'Capstone' }],
            ['High-Availability Systems Design', 'Software Audit & Compliance', 'Industry Leadership Seminar', { title: 'Senior Capstone Project II', category: 'Capstone' }, { title: 'Engineering Defense Colloquium', category: 'Capstone' }]
        ]
    },

    /* ---- 2. School of Business & Economics (SBE) ---- */
    {
        id: 'bachelor-of-commerce',
        code: 'BCM',
        name: 'Bachelor of Commerce (BCom)',
        schoolId: 'sbe',
        degreeLevel: 'Undergraduate',
        description: 'Comprehensive commercial education spanning accounting, finance, marketing, operations, taxation, and strategic enterprise leadership.',
        semesters: [
            ['Business Communication Skills', 'Principles of Management', 'Microeconomics I', 'Financial Accounting I', 'Business Mathematics I'],
            ['Macroeconomics I', 'Financial Accounting II', 'Principles of Marketing', 'Business Law & Legal Environment', { title: 'Spreadsheet Modeling Lab', category: 'Lab/Practicum' }],
            ['Cost & Management Accounting', 'Organizational Behavior', 'Business Statistics I', 'Commercial & Company Law', { title: 'Accounting Software Lab', category: 'Lab/Practicum' }],
            ['Corporate Finance I', 'Supply Chain & Operations Management', 'Human Resource Management', 'Intermediate Accounting I', { title: 'Business Case Studio I', category: 'Lab/Practicum' }],
            ['Intermediate Accounting II', 'Digital Marketing & Branding', 'Taxation Law & Practice I', 'Business Research Methods', { title: 'ERP & Business Analytics Lab', category: 'Lab/Practicum' }],
            ['Corporate Finance II', 'Auditing & Assurance Principles', 'Consumer Behavior & Insights', 'International Trade & Logistics', { title: 'Financial Statement Lab', category: 'Lab/Practicum' }],
            ['Strategic Management I', 'Taxation Law & Practice II', 'Entrepreneurship & Venture Planning', 'Corporate Governance & Ethics', { title: 'Venture Pitch Studio', category: 'Lab/Practicum' }],
            ['Public Finance & Policy', 'Investment & Portfolio Management', 'Change Management & Leadership', 'E-Commerce & Digital Strategy', { title: 'Simulation & Trading Lab', category: 'Lab/Practicum' }],
            ['Strategic Management II', 'Risk Management & Insurance', 'East African Business Environment', { title: 'Industrial Attachment (Commerce)', category: 'Lab/Practicum' }, { title: 'Research Project I (Proposal)', category: 'Capstone' }],
            ['Mergers, Acquisitions & Valuation', 'Sustainability & ESG Reporting', 'Executive Leadership Seminar', { title: 'Research Project II (Thesis)', category: 'Capstone' }, { title: 'Commerce Capstone Colloquium', category: 'Capstone' }]
        ]
    },
    {
        id: 'bsc-finance-accounting',
        code: 'FIN',
        name: 'BSc. Finance & Accounting',
        schoolId: 'sbe',
        degreeLevel: 'Undergraduate',
        description: 'Rigorous quantitative degree covering financial reporting (IFRS), auditing, corporate valuation, fintech, capital markets, and taxation.',
        semesters: [
            ['Academic & Business Writing', 'Introduction to Accounting', 'Microeconomic Analysis', 'Calculus for Finance', 'ICT in Business'],
            ['Financial Accounting Standards', 'Macroeconomic Analysis', 'Quantitative Methods & Probability', 'Principles of Finance', { title: 'Excel Financial Modeling Lab', category: 'Lab/Practicum' }],
            ['Intermediate Financial Reporting I', 'Cost Accounting Systems', 'Statistics for Economics & Finance', 'Banking & Financial Institutions', { title: 'QuickBooks & Sage Lab', category: 'Lab/Practicum' }],
            ['Intermediate Financial Reporting II', 'Management Accounting & Control', 'Corporate Finance Theory', 'Commercial Law & Ethics', { title: 'IFRS Reporting Workshop', category: 'Lab/Practicum' }],
            ['Taxation I (Individual & VAT)', 'Audit & Assurance I', 'Investment Analysis', 'Financial Econometrics I', { title: 'Equity Valuation Lab', category: 'Lab/Practicum' }],
            ['Taxation II (Corporate)', 'Audit & Assurance II', 'Fixed Income & Bond Markets', 'Financial Econometrics II', { title: 'Risk & Volatility Lab', category: 'Lab/Practicum' }],
            ['Advanced Financial Reporting', 'Derivatives & Hedging', 'Research Methods in Finance', 'Treasury & Cash Management', { title: 'Fintech & Payments Lab', category: 'Lab/Practicum' }],
            ['Forensic Accounting & Fraud Control', 'International Finance & FX', 'Public Sector Accounting (IPSAS)', 'Portfolio Management', { title: 'Portfolio Simulation Lab', category: 'Lab/Practicum' }],
            ['Behavioral Finance', 'Corporate Restructuring & M&A', 'Regulatory Compliance & AML', { title: 'Industrial Attachment (Finance)', category: 'Lab/Practicum' }, { title: 'Finance Research Project I', category: 'Capstone' }],
            ['ESG & Sustainable Finance', 'Private Equity & Venture Capital', 'CFO Strategy Seminar', { title: 'Finance Research Project II', category: 'Capstone' }, { title: 'Accounting & Finance Colloquium', category: 'Capstone' }]
        ]
    },

    /* ---- 3. School of Humanities & Social Sciences (SHSS) ---- */
    {
        id: 'ba-international-relations',
        code: 'IRL',
        name: 'BA. International Relations',
        schoolId: 'shss',
        degreeLevel: 'Undergraduate',
        description: 'Explores global diplomacy, African geopolitics, international law, conflict resolution, foreign policy analysis, and development cooperation.',
        semesters: [
            ['Academic Writing & Critical Inquiry', 'Introduction to Political Science', 'Foundations of International Relations', 'World History Since 1900', 'Digital Literacy for Social Sciences'],
            ['Theories of International Relations', 'Introduction to Sociology', 'African Politics & Governance', 'Comparative Political Systems', { title: 'Diplomatic Writing Studio', category: 'Lab/Practicum' }],
            ['International Law I', 'Foreign Policy Analysis', 'Introduction to Economics', 'French / Foreign Language I', { title: 'Policy Brief Lab', category: 'Lab/Practicum' }],
            ['International Law II', 'Global Political Economy', 'Peace & Conflict Studies', 'French / Foreign Language II', { title: 'Model UN Simulation Lab', category: 'Lab/Practicum' }],
            ['Diplomacy & Negotiation Skills', 'Regional Integration (EAC & AU)', 'Human Rights & Humanitarian Law', 'Research Methods in Social Sciences', { title: 'Mediation Practicum I', category: 'Lab/Practicum' }],
            ['Global Security & Counter-Terrorism', 'Development Studies & Aid Policy', 'International Organizations (UN)', 'Public International Finance', { title: 'Policy Data & GIS Lab', category: 'Lab/Practicum' }],
            ['Climate Diplomacy & Environment', 'Gender & Global Politics', 'Migration, Refugees & Citizenship', 'Quantitative Methods in IR', { title: 'Crisis Simulation Workshop', category: 'Lab/Practicum' }],
            ['Media, Soft Power & Public Diplomacy', 'China-Africa & Global South Relations', 'International Trade Negotiations', 'Ethics in Global Affairs', { title: 'Field Research Clinic', category: 'Lab/Practicum' }],
            ['Cyber Diplomacy & Tech Governance', 'Transitional Justice & Peacebuilding', 'Diplomatic Protocol & Etiquette', { title: 'Embassy / NGO Practicum', category: 'Lab/Practicum' }, { title: 'Senior Dissertation I (Proposal)', category: 'Capstone' }],
            ['Contemporary Geopolitics Seminar', 'Global Health & Security', 'Leadership in Multilateralism', { title: 'Senior Dissertation II (Defense)', category: 'Capstone' }, { title: 'IR Exit Colloquium', category: 'Capstone' }]
        ]
    },
    {
        id: 'ba-journalism-digital-media',
        code: 'JDM',
        name: 'BA. Journalism & Digital Media',
        schoolId: 'shss',
        degreeLevel: 'Undergraduate',
        description: 'Prepares multimedia journalists, broadcast producers, investigative reporters, and digital strategists for contemporary newsrooms.',
        semesters: [
            ['Academic Writing & Rhetoric', 'Introduction to Mass Communication', 'News Writing & Reporting I', 'Digital Literacy & Media Tools', 'History of Media in Africa'],
            ['News Writing & Reporting II', 'Visual Storytelling & Photography', 'Media Law & Ethics I', 'Introduction to Sociology', { title: 'Photojournalism Lab', category: 'Lab/Practicum' }],
            ['Broadcast Journalism (Radio)', 'Digital Media Production', 'Feature & Magazine Writing', 'Communication Theory', { title: 'Radio Studio Practicum', category: 'Lab/Practicum' }],
            ['Broadcast Journalism (Television)', 'Editing & Sub-Editing', 'Data Journalism Fundamentals', 'Public Relations Principles', { title: 'TV Production Lab', category: 'Lab/Practicum' }],
            ['Investigative Journalism', 'Podcasting & Audio Storytelling', 'Social Media Strategy & Analytics', 'Research Methods in Media', { title: 'Newsroom Simulation I', category: 'Lab/Practicum' }],
            ['Multimedia Documentary Making', 'Development & Health Reporting', 'Media Economics & Entrepreneurship', 'Audience Research & Metrics', { title: 'Video Editing & Motion Lab', category: 'Lab/Practicum' }],
            ['Business & Financial Journalism', 'Advertising & Brand Content', 'Fact-Checking & Misinformation', 'Political Communication', { title: 'Newsroom Simulation II', category: 'Lab/Practicum' }],
            ['Mobile Journalism (MoJo)', 'Crisis & Corporate Communications', 'AI & Automated Newsrooms', 'International News Flow', { title: 'Digital Portfolio Clinic', category: 'Lab/Practicum' }],
            ['Media Management & Ownership', 'Cultural & Arts Criticism', 'Documentary Production II', { title: 'Media House Attachment', category: 'Lab/Practicum' }, { title: 'Capstone Media Project I', category: 'Capstone' }],
            ['Press Freedom & Human Rights', 'Strategic Digital Campaigns', 'Editorial Leadership Seminar', { title: 'Capstone Media Project II', category: 'Capstone' }, { title: 'Journalism Portfolio Defense', category: 'Capstone' }]
        ]
    },

    /* ---- 4. School of Nursing & Health Sciences (SNHS) ---- */
    {
        id: 'bsc-nursing',
        code: 'NSG',
        name: 'BSc. Nursing (BScN)',
        schoolId: 'snhs',
        degreeLevel: 'Undergraduate',
        description: 'Competency-based clinical nursing programme combining biomedical sciences, patient care, midwifery, community health, and hospital rotations.',
        semesters: [
            ['Communication Skills for Health', 'Human Anatomy I', 'Human Physiology I', 'Medical Biochemistry', 'Foundations of Nursing Practice'],
            ['Human Anatomy II', 'Human Physiology II', 'Microbiology & Parasitology', 'Nutrition & Dietetics', { title: 'Skills Lab: Basic Nursing Care', category: 'Lab/Practicum' }],
            ['Pathophysiology I', 'Pharmacology I', 'Immunology & Serology', 'Medical Psychology', { title: 'Clinical Rotation I (Ward Care)', category: 'Lab/Practicum' }],
            ['Pathophysiology II', 'Pharmacology II', 'Medical-Surgical Nursing I', 'Health Assessment & Diagnosis', { title: 'Clinical Rotation II (Med-Surg)', category: 'Lab/Practicum' }],
            ['Medical-Surgical Nursing II', 'Pediatric & Child Health Nursing I', 'Epidemiology & Biostatistics', 'Nursing Ethics & Jurisprudence', { title: 'Clinical Rotation III (Pediatrics)', category: 'Lab/Practicum' }],
            ['Reproductive Health & Midwifery I', 'Pediatric & Child Health Nursing II', 'Community Health Nursing I', 'Research Methodology in Health', { title: 'Clinical Rotation IV (Maternity)', category: 'Lab/Practicum' }],
            ['Reproductive Health & Midwifery II', 'Mental Health & Psychiatric Nursing', 'Community Health Nursing II', 'Health Promotion & Education', { title: 'Clinical Rotation V (Psychiatry)', category: 'Lab/Practicum' }],
            ['Critical Care & Emergency Nursing', 'Gerontology & Palliative Care', 'Hospital Leadership & Management', 'Infection Prevention & Control', { title: 'Clinical Rotation VI (ICU/ER)', category: 'Lab/Practicum' }],
            ['Oncology & Chronic Disease Care', 'Digital Health & Electronic Records', 'Disaster & Trauma Preparedness', { title: 'Community Field Attachment', category: 'Lab/Practicum' }, { title: 'Nursing Research Project I', category: 'Capstone' }],
            ['Nursing Education & Curriculum', 'Quality Improvement in Healthcare', 'Nursing Council Licensure Review', { title: 'Nursing Research Project II', category: 'Capstone' }, { title: 'OSCE Clinical Capstone Defense', category: 'Capstone' }]
        ]
    },
    {
        id: 'bsc-public-health',
        code: 'PBH',
        name: 'BSc. Public Health',
        schoolId: 'snhs',
        degreeLevel: 'Undergraduate',
        description: 'Equips graduates to prevent disease, manage epidemics, improve environmental health, and shape evidence-based health policy.',
        semesters: [
            ['Health Communication Skills', 'Human Biology & Anatomy', 'Introduction to Public Health', 'Basic Chemistry for Health', 'Digital Health Literacy'],
            ['Human Physiology & Health', 'Environmental Health Principles', 'Microbiology & Infectious Agents', 'Medical Sociology', { title: 'Water & Sanitation Lab', category: 'Lab/Practicum' }],
            ['Epidemiology I', 'Biostatistics I', 'Public Health Nutrition', 'Vector Biology & Control', { title: 'Public Health Lab I', category: 'Lab/Practicum' }],
            ['Epidemiology II', 'Biostatistics II', 'Communicable Disease Control', 'Occupational Health & Safety', { title: 'Field Surveillance Practicum', category: 'Lab/Practicum' }],
            ['Non-Communicable Diseases', 'Health Promotion & Behavior Change', 'Food Hygiene & Safety', 'Health Policy & Legislation', { title: 'Community Diagnosis Lab', category: 'Lab/Practicum' }],
            ['Maternal & Child Public Health', 'Research Methods in Public Health', 'Health Economics & Financing', 'Environmental Toxicology', { title: 'GIS Disease Mapping Lab', category: 'Lab/Practicum' }],
            ['Global Health & Pandemics', 'Monitoring & Evaluation (M&E)', 'Mental Health in Communities', 'Primary Health Care Systems', { title: 'Epidemic Modeling Studio', category: 'Lab/Practicum' }],
            ['Health Informatics & Big Data', 'Climate Change & Health Impact', 'Waste Management Engineering', 'Bioethics & Research Integrity', { title: 'County Health Office Clinic', category: 'Lab/Practicum' }],
            ['Emergency & Humanitarian Health', 'Health Systems Leadership', 'Grant Writing & Advocacy', { title: 'Public Health Field Attachment', category: 'Lab/Practicum' }, { title: 'Public Health Thesis I', category: 'Capstone' }],
            ['One Health Approach', 'Health Policy Analysis Seminar', 'Applied Program Evaluation', { title: 'Public Health Thesis II', category: 'Capstone' }, { title: 'Public Health Exit Colloquium', category: 'Capstone' }]
        ]
    },

    /* ---- 5. School of Engineering & Applied Sciences (SEAS) ---- */
    {
        id: 'bsc-electrical-electronic-engineering',
        code: 'EEE',
        name: 'BSc. Electrical & Electronic Engineering',
        schoolId: 'seas',
        degreeLevel: 'Undergraduate',
        description: 'Covers power systems, renewable energy, embedded electronics, signal processing, telecommunications, and industrial automation.',
        semesters: [
            ['Engineering Communication Skills', 'Engineering Mathematics I', 'Engineering Physics I', 'Engineering Drawing & CAD', 'Introduction to Computing'],
            ['Engineering Mathematics II', 'Engineering Physics II', 'Circuit Theory I', 'Materials Science for Engineers', { title: 'Basic Electrical Workshop', category: 'Lab/Practicum' }],
            ['Engineering Mathematics III', 'Circuit Theory II', 'Analog Electronics I', 'Thermodynamics Basics', { title: 'Electronics Bench Lab I', category: 'Lab/Practicum' }],
            ['Differential Equations & Transforms', 'Digital Electronics & Logic', 'Analog Electronics II', 'Electromagnetic Fields I', { title: 'PCB Design & Prototyping Lab', category: 'Lab/Practicum' }],
            ['Signals & Systems', 'Electrical Machines I', 'Microprocessors & Microcontrollers', 'Electromagnetic Fields II', { title: 'Embedded Systems Lab', category: 'Lab/Practicum' }],
            ['Control Systems Engineering I', 'Electrical Machines II', 'Power Electronics', 'Measurement & Instrumentation', { title: 'PLC & Automation Lab', category: 'Lab/Practicum' }],
            ['Power Systems Analysis I', 'Digital Signal Processing', 'Communication Systems I', 'Engineering Research Methods', { title: 'Power Systems Lab', category: 'Lab/Practicum' }],
            ['Power Systems Analysis II', 'Control Systems Engineering II', 'Communication Systems II', 'Renewable Energy & Solar Grid', { title: 'Telecoms & RF Lab', category: 'Lab/Practicum' }],
            ['High Voltage Engineering', 'Smart Grid & Energy Storage', 'Engineering Economics & Law', { title: 'Industrial Attachment (Engineering)', category: 'Lab/Practicum' }, { title: 'Final Year Design Project I', category: 'Capstone' }],
            ['Industrial Ethics & Safety (OSHA)', 'VLSI & Semiconductor Design', 'Engineering Project Leadership', { title: 'Final Year Design Project II', category: 'Capstone' }, { title: 'Engineering Board Defense', category: 'Capstone' }]
        ]
    },
    {
        id: 'bsc-applied-statistics-mathematics',
        code: 'ASM',
        name: 'BSc. Applied Statistics & Mathematics',
        schoolId: 'seas',
        degreeLevel: 'Undergraduate',
        description: 'Builds deep analytical fluency in probability, stochastic processes, statistical modeling, econometrics, actuarial foundations, and data science.',
        semesters: [
            ['Academic Writing & Logic', 'Calculus I', 'Linear Algebra I', 'Introduction to Probability', 'Programming for Data (R/Python)'],
            ['Calculus II', 'Linear Algebra II', 'Mathematical Statistics I', 'Discrete Mathematics', { title: 'Statistical Computing Lab I', category: 'Lab/Practicum' }],
            ['Multivariable Calculus', 'Ordinary Differential Equations', 'Mathematical Statistics II', 'Numerical Analysis I', { title: 'Statistical Computing Lab II', category: 'Lab/Practicum' }],
            ['Real Analysis I', 'Regression Analysis & Linear Models', 'Sampling & Survey Design', 'Operations Research I', { title: 'Applied Modeling Studio I', category: 'Lab/Practicum' }],
            ['Complex Analysis', 'Experimental Design (ANOVA)', 'Time Series Analysis', 'Stochastic Processes I', { title: 'Forecasting & R/Python Lab', category: 'Lab/Practicum' }],
            ['Multivariate Statistical Analysis', 'Econometrics & Causal Inference', 'Bayesian Statistics', 'Operations Research II', { title: 'Data Visualization Lab', category: 'Lab/Practicum' }],
            ['Partial Differential Equations', 'Survival & Reliability Analysis', 'Non-Parametric Statistics', 'Research Methodology', { title: 'Applied Machine Learning Lab', category: 'Lab/Practicum' }],
            ['Actuarial Mathematics I', 'Financial Mathematics', 'Big Data & Statistical Learning', 'Quality Control & Six Sigma', { title: 'Simulation & Monte Carlo Lab', category: 'Lab/Practicum' }],
            ['Spatial Statistics & Geostatistics', 'Statistical Consulting Practice', 'Ethics in Data & AI', { title: 'Industrial Attachment (Analytics)', category: 'Lab/Practicum' }, { title: 'Statistical Research Project I', category: 'Capstone' }],
            ['Advanced Quantitative Methods', 'Risk Theory & Insurance Analytics', 'Applied Math Seminar', { title: 'Statistical Research Project II', category: 'Capstone' }, { title: 'Quantitative Exit Colloquium', category: 'Capstone' }]
        ]
    }
];

const SEED_MAJORS = MAJOR_SPECS.map((spec) => {
    const courses = buildCurriculumFromSemesters(spec.code, spec.semesters);
    return {
        id: spec.id,
        code: spec.code,
        name: spec.name,
        schoolId: spec.schoolId,
        degreeLevel: spec.degreeLevel,
        description: spec.description,
        coursesPerSemester: COURSES_PER_SEMESTER,
        unitsPerCourse: UNITS_PER_COURSE,
        totalSemesters: TOTAL_SEMESTERS,
        totalCoursesRequired: TOTAL_COURSES_FOR_GRADUATION,
        totalUnitsRequired: TOTAL_UNITS_FOR_GRADUATION,
        courses,
        courseCount: courses.length,
        totalUnits: courses.length * UNITS_PER_COURSE,
        isComplete: courses.length >= TOTAL_COURSES_FOR_GRADUATION,
        published: true,
        updatedBy: 'registrar-seed',
        createdAt: '2026-01-10T08:00:00.000Z',
        updatedAt: '2026-01-10T08:00:00.000Z'
    };
});

module.exports = {
    COURSES_PER_SEMESTER,
    UNITS_PER_COURSE,
    TOTAL_COURSES_FOR_GRADUATION,
    TOTAL_UNITS_FOR_GRADUATION,
    TOTAL_SEMESTERS,
    SEED_SCHOOLS,
    SEED_MAJORS,
    buildStarterCurriculum
};
