/* ===========================
   SEED DATA: SCHOOL CLASSROOMS & FACULTY / ADJUNCT ROSTER
   Savannah Valley University — Max 45 Students Per Class
   - 30 Lecture Rooms & Labs (6 per School, 30–45 seats each = 1,175 total seats)
   - 35 Lecturers (7 per School: 4 Full-Time Faculty + 3 Adjunct Lecturers)
   =========================== */

const MAX_CLASS_CAPACITY = 45;

const SEED_LECTURE_ROOMS = [
    /* ---- School of Science & Technology (SST) — 6 rooms, 235 seats ---- */
    { id: 'sst-101', code: 'SST-101', name: 'Innovation Hall 204', schoolId: 'sst', type: 'Lecture Hall', capacity: 45, building: 'Innovation Hall', active: true },
    { id: 'sst-102', code: 'SST-102', name: 'Science Wing 108', schoolId: 'sst', type: 'Lecture Hall', capacity: 40, building: 'Science Wing', active: true },
    { id: 'sst-103', code: 'SST-103', name: 'Computing Lecture Room 206', schoolId: 'sst', type: 'Lecture Hall', capacity: 45, building: 'Innovation Hall', active: true },
    { id: 'sst-104', code: 'SST-104', name: 'Data & AI Seminar Room 304', schoolId: 'sst', type: 'Seminar Room', capacity: 35, building: 'Technology Block B', active: true },
    { id: 'sst-lab1', code: 'SST-LAB1', name: 'Computing Lab B-202', schoolId: 'sst', type: 'Computer Lab', capacity: 35, building: 'Technology Block B', active: true },
    { id: 'sst-lab2', code: 'SST-LAB2', name: 'Cybersecurity & Networks Lab 301', schoolId: 'sst', type: 'Computer Lab', capacity: 35, building: 'Technology Block C', active: true },

    /* ---- School of Business & Economics (SBE) — 6 rooms, 250 seats ---- */
    { id: 'sbe-101', code: 'SBE-101', name: 'Executive Suite 102', schoolId: 'sbe', type: 'Lecture Hall', capacity: 45, building: 'Business Complex', active: true },
    { id: 'sbe-102', code: 'SBE-102', name: 'Commerce Seminar 205', schoolId: 'sbe', type: 'Seminar Room', capacity: 45, building: 'Business Complex', active: true },
    { id: 'sbe-103', code: 'SBE-103', name: 'Accounting Lecture Room 208', schoolId: 'sbe', type: 'Lecture Hall', capacity: 45, building: 'Business Complex', active: true },
    { id: 'sbe-104', code: 'SBE-104', name: 'Economics Hall 301', schoolId: 'sbe', type: 'Lecture Hall', capacity: 40, building: 'Business Complex', active: true },
    { id: 'sbe-105', code: 'SBE-105', name: 'Strategy Case Room 305', schoolId: 'sbe', type: 'Seminar Room', capacity: 35, building: 'Business Complex', active: true },
    { id: 'sbe-lab1', code: 'SBE-LAB1', name: 'Finance & Trading Lab 110', schoolId: 'sbe', type: 'Computer Lab', capacity: 40, building: 'Business Complex', active: true },

    /* ---- School of Humanities & Social Sciences (SHSS) — 6 rooms, 235 seats ---- */
    { id: 'shss-101', code: 'SHSS-101', name: 'Humanities Hall 201', schoolId: 'shss', type: 'Lecture Hall', capacity: 45, building: 'Humanities Block', active: true },
    { id: 'shss-102', code: 'SHSS-102', name: 'Diplomacy Room 104', schoolId: 'shss', type: 'Seminar Room', capacity: 40, building: 'Humanities Block', active: true },
    { id: 'shss-103', code: 'SHSS-103', name: 'Social Sciences Room 209', schoolId: 'shss', type: 'Lecture Hall', capacity: 45, building: 'Humanities Block', active: true },
    { id: 'shss-104', code: 'SHSS-104', name: 'Psychology Seminar 212', schoolId: 'shss', type: 'Seminar Room', capacity: 40, building: 'Humanities Block', active: true },
    { id: 'shss-105', code: 'SHSS-105', name: 'Journalism Newsroom 108', schoolId: 'shss', type: 'Studio Lab', capacity: 35, building: 'Media Centre', active: true },
    { id: 'shss-lab1', code: 'SHSS-LAB1', name: 'Broadcast & Media Studio', schoolId: 'shss', type: 'Studio Lab', capacity: 30, building: 'Media Centre', active: true },

    /* ---- School of Nursing & Health Sciences (SNHS) — 6 rooms, 225 seats ---- */
    { id: 'snhs-101', code: 'SNHS-101', name: 'Health Sciences Theatre 101', schoolId: 'snhs', type: 'Lecture Hall', capacity: 45, building: 'Health Sciences Wing', active: true },
    { id: 'snhs-102', code: 'SNHS-102', name: 'Biomedical Lecture Room 105', schoolId: 'snhs', type: 'Lecture Hall', capacity: 45, building: 'Health Sciences Wing', active: true },
    { id: 'snhs-103', code: 'SNHS-103', name: 'Community Health Room 202', schoolId: 'snhs', type: 'Lecture Hall', capacity: 40, building: 'Health Sciences Wing', active: true },
    { id: 'snhs-104', code: 'SNHS-104', name: 'Pharmacology Seminar 206', schoolId: 'snhs', type: 'Seminar Room', capacity: 35, building: 'Clinical Simulation Block', active: true },
    { id: 'snhs-lab1', code: 'SNHS-LAB1', name: 'Clinical Nursing Skills Lab A', schoolId: 'snhs', type: 'Clinical Lab', capacity: 30, building: 'Clinical Simulation Block', active: true },
    { id: 'snhs-lab2', code: 'SNHS-LAB2', name: 'Public Health & Micro Lab B', schoolId: 'snhs', type: 'Science Lab', capacity: 30, building: 'Health Sciences Wing', active: true },

    /* ---- School of Engineering & Applied Sciences (SEAS) — 6 rooms, 230 seats ---- */
    { id: 'seas-101', code: 'SEAS-101', name: 'Academic Block A-110', schoolId: 'seas', type: 'Lecture Hall', capacity: 45, building: 'Academic Block A', active: true },
    { id: 'seas-102', code: 'SEAS-102', name: 'Engineering Design Studio 210', schoolId: 'seas', type: 'Seminar Room', capacity: 40, building: 'Engineering Block', active: true },
    { id: 'seas-103', code: 'SEAS-103', name: 'Applied Mathematics Room 114', schoolId: 'seas', type: 'Lecture Hall', capacity: 45, building: 'Academic Block A', active: true },
    { id: 'seas-104', code: 'SEAS-104', name: 'Signals & Telecoms Room 215', schoolId: 'seas', type: 'Lecture Hall', capacity: 40, building: 'Engineering Block', active: true },
    { id: 'seas-lab1', code: 'SEAS-LAB1', name: 'Power & Electronics Lab', schoolId: 'seas', type: 'Engineering Lab', capacity: 30, building: 'Engineering Block', active: true },
    { id: 'seas-lab2', code: 'SEAS-LAB2', name: 'Control & Robotics Lab', schoolId: 'seas', type: 'Engineering Lab', capacity: 30, building: 'Engineering Block', active: true }
];

const SEED_LECTURERS = [
    /* ---- School of Science & Technology (SST) — 4 Faculty + 3 Adjunct ---- */
    { id: 'lec-aochieng', staffNumber: '2026200001', name: 'Dr. Amara Ochieng', email: 'aochieng@svu.ac.ke', schoolId: 'sst', employmentType: 'faculty', title: 'Senior Lecturer', specialization: 'Software Engineering & Architecture', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-dkamau', staffNumber: '2026200002', name: 'Prof. David Kamau', email: 'dkamau@svu.ac.ke', schoolId: 'sst', employmentType: 'faculty', title: 'Professor & Dean', specialization: 'Databases & Cloud Infrastructure', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-snjoroge', staffNumber: '2026200003', name: 'Dr. Samuel Njoroge', email: 'snjoroge@svu.ac.ke', schoolId: 'sst', employmentType: 'faculty', title: 'Lecturer', specialization: 'Data Science & Machine Learning', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-dodhiambo', staffNumber: '2026200004', name: 'Dr. Dennis Odhiambo', email: 'dodhiambo@svu.ac.ke', schoolId: 'sst', employmentType: 'faculty', title: 'Senior Lecturer', specialization: 'Cybersecurity & Distributed Systems', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-wmwangi', staffNumber: '2026300001', name: 'Ms. Wanjiku Mwangi', email: 'wmwangi@svu.ac.ke', schoolId: 'sst', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Mobile & Full-Stack Development', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-vkiprono', staffNumber: '2026300002', name: 'Mr. Victor Kiprono', email: 'vkiprono@svu.ac.ke', schoolId: 'sst', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Cloud DevOps & Site Reliability', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-pauma', staffNumber: '2026300003', name: 'Ms. Pauline Auma', email: 'pauma@svu.ac.ke', schoolId: 'sst', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'UI/UX Design & Product Systems', maxCoursesPerTerm: 2, active: true },

    /* ---- School of Business & Economics (SBE) — 4 Faculty + 3 Adjunct ---- */
    { id: 'lec-gachieng', staffNumber: '2026200005', name: 'Dr. Grace Achieng', email: 'gachieng@svu.ac.ke', schoolId: 'sbe', employmentType: 'faculty', title: 'Associate Professor & Dean', specialization: 'Entrepreneurship & Venture Strategy', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-mkariuki', staffNumber: '2026200006', name: 'Dr. Miriam Kariuki', email: 'mkariuki@svu.ac.ke', schoolId: 'sbe', employmentType: 'faculty', title: 'Senior Lecturer', specialization: 'Corporate Finance & Banking', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-bmwenda', staffNumber: '2026200007', name: 'Prof. Benson Mwenda', email: 'bmwenda@svu.ac.ke', schoolId: 'sbe', employmentType: 'faculty', title: 'Professor', specialization: 'Macroeconomics & Public Policy', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-lwairimu', staffNumber: '2026200008', name: 'Dr. Lillian Wairimu', email: 'lwairimu@svu.ac.ke', schoolId: 'sbe', employmentType: 'faculty', title: 'Lecturer', specialization: 'Strategic Marketing & Operations', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-jmutiso', staffNumber: '2026300004', name: 'CPA Joseph Mutiso', email: 'jmutiso@svu.ac.ke', schoolId: 'sbe', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Taxation, Audit & IFRS Reporting', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-bmugo', staffNumber: '2026300005', name: 'CFA Beatrice Mugo', email: 'bmugo@svu.ac.ke', schoolId: 'sbe', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Investment & Portfolio Management', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-habdullahi', staffNumber: '2026300006', name: 'Mr. Hassan Abdullahi', email: 'habdullahi@svu.ac.ke', schoolId: 'sbe', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Supply Chain & Logistics Strategy', maxCoursesPerTerm: 2, active: true },

    /* ---- School of Humanities & Social Sciences (SHSS) — 4 Faculty + 3 Adjunct ---- */
    { id: 'lec-fkiprop', staffNumber: '2026200009', name: 'Dr. Faith Kiprop', email: 'fkiprop@svu.ac.ke', schoolId: 'shss', employmentType: 'faculty', title: 'Senior Lecturer & Dean', specialization: 'Ethics, Society & Media Law', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-conyango', staffNumber: '2026200010', name: 'Prof. Charles Onyango', email: 'conyango@svu.ac.ke', schoolId: 'shss', employmentType: 'faculty', title: 'Professor', specialization: 'African Politics & Governance', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-mnduta', staffNumber: '2026200011', name: 'Dr. Mercy Nduta', email: 'mnduta@svu.ac.ke', schoolId: 'shss', employmentType: 'faculty', title: 'Senior Lecturer', specialization: 'Developmental Psychology', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-gkaranja', staffNumber: '2026200012', name: 'Dr. George Karanja', email: 'gkaranja@svu.ac.ke', schoolId: 'shss', employmentType: 'faculty', title: 'Lecturer', specialization: 'Peace, Conflict & Security Studies', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-pomondi', staffNumber: '2026300007', name: 'Amb. Peter Omondi', email: 'pomondi@svu.ac.ke', schoolId: 'shss', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Diplomacy & International Law', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-kbarasa', staffNumber: '2026300008', name: 'Mr. Kevin Barasa', email: 'kbarasa@svu.ac.ke', schoolId: 'shss', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Broadcast & Investigative Journalism', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-nmohammed', staffNumber: '2026300009', name: 'Ms. Nadia Mohammed', email: 'nmohammed@svu.ac.ke', schoolId: 'shss', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Digital Storytelling & PR Strategy', maxCoursesPerTerm: 2, active: true },

    /* ---- School of Nursing & Health Sciences (SNHS) — 4 Faculty + 3 Adjunct ---- */
    { id: 'lec-bwanjiku', staffNumber: '2026200013', name: 'Prof. Beatrice Wanjiku', email: 'bwanjiku@svu.ac.ke', schoolId: 'snhs', employmentType: 'faculty', title: 'Professor & Dean', specialization: 'Medical-Surgical Nursing & Leadership', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-echebet', staffNumber: '2026200014', name: 'Dr. Esther Chebet', email: 'echebet@svu.ac.ke', schoolId: 'snhs', employmentType: 'faculty', title: 'Senior Lecturer', specialization: 'Epidemiology & Public Health', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-cmwikali', staffNumber: '2026200015', name: 'Dr. Caroline Mwikali', email: 'cmwikali@svu.ac.ke', schoolId: 'snhs', employmentType: 'faculty', title: 'Senior Lecturer', specialization: 'Human Anatomy & Physiology', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-iwekesa', staffNumber: '2026200016', name: 'Dr. Isaac Wekesa', email: 'iwekesa@svu.ac.ke', schoolId: 'snhs', employmentType: 'faculty', title: 'Lecturer', specialization: 'Pharmacology & Clinical Nutrition', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-lwambui', staffNumber: '2026300010', name: 'RN. Lucy Wambui', email: 'lwambui@svu.ac.ke', schoolId: 'snhs', employmentType: 'adjunct', title: 'Clinical Adjunct Instructor', specialization: 'Clinical Skills & Critical Care Rotations', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-afarah', staffNumber: '2026300011', name: 'Dr. Ahmed Farah', email: 'afarah@svu.ac.ke', schoolId: 'snhs', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Global Health & Disease Surveillance', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-jnyakio', staffNumber: '2026300012', name: 'RN. Joyce Nyakio', email: 'jnyakio@svu.ac.ke', schoolId: 'snhs', employmentType: 'adjunct', title: 'Clinical Adjunct Instructor', specialization: 'Reproductive Health & Midwifery', maxCoursesPerTerm: 2, active: true },

    /* ---- School of Engineering & Applied Sciences (SEAS) — 4 Faculty + 3 Adjunct ---- */
    { id: 'lec-botieno', staffNumber: '2026200017', name: 'Eng. Brian Otieno', email: 'botieno@svu.ac.ke', schoolId: 'seas', employmentType: 'faculty', title: 'Senior Lecturer', specialization: 'Networks, Power & Embedded Systems', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-pmutua', staffNumber: '2026200018', name: 'Prof. Peter Mutua', email: 'pmutua@svu.ac.ke', schoolId: 'seas', employmentType: 'faculty', title: 'Professor', specialization: 'Probability & Applied Statistics', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-snyambura', staffNumber: '2026200019', name: 'Dr. Sylvia Nyambura', email: 'snyambura@svu.ac.ke', schoolId: 'seas', employmentType: 'faculty', title: 'Lecturer', specialization: 'Control Systems & Signal Processing', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-tkiplagat', staffNumber: '2026200020', name: 'Eng. Dr. Titus Kiplagat', email: 'tkiplagat@svu.ac.ke', schoolId: 'seas', employmentType: 'faculty', title: 'Associate Professor', specialization: 'High Voltage & Power Systems', maxCoursesPerTerm: 4, active: true },
    { id: 'lec-dkipchoge', staffNumber: '2026300013', name: 'Eng. Daniel Kipchoge', email: 'dkipchoge@svu.ac.ke', schoolId: 'seas', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Renewable Energy & Smart Grids', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-mkioko', staffNumber: '2026300014', name: 'Eng. Maryanne Kioko', email: 'mkioko@svu.ac.ke', schoolId: 'seas', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'PCB Design & Industrial Automation', maxCoursesPerTerm: 2, active: true },
    { id: 'lec-fochieng', staffNumber: '2026300015', name: 'Mr. Felix Ochieng', email: 'fochieng@svu.ac.ke', schoolId: 'seas', employmentType: 'adjunct', title: 'Adjunct Lecturer', specialization: 'Actuarial & Quantitative Modeling', maxCoursesPerTerm: 2, active: true }
];

module.exports = {
    MAX_CLASS_CAPACITY,
    SEED_LECTURE_ROOMS,
    SEED_LECTURERS
};
