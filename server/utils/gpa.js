/* ===========================
   GPA, SCHEDULE & KES UTILITIES
   Standard 4.0 GPA Scale
   =========================== */

const GRADE_SCALE = [
    { min: 90, letter: 'A',  points: 4.0 },
    { min: 85, letter: 'A-', points: 3.7 },
    { min: 80, letter: 'B+', points: 3.3 },
    { min: 75, letter: 'B',  points: 3.0 },
    { min: 70, letter: 'B-', points: 2.7 },
    { min: 65, letter: 'C+', points: 2.3 },
    { min: 60, letter: 'C',  points: 2.0 },
    { min: 55, letter: 'C-', points: 1.7 },
    { min: 50, letter: 'D+', points: 1.3 },
    { min: 45, letter: 'D',  points: 1.0 },
    { min: 0,  letter: 'F',  points: 0.0 }
];

function calculateQualityPoints(gradePoints, credits = 3) {
    const gp = Number(gradePoints) || 0;
    const cr = Number(credits) || 0;
    return Number((gp * cr).toFixed(2));
}

function scoreToGrade(score, credits = 3) {
    const numeric = Math.max(0, Math.min(100, Number(score) || 0));
    const entry = GRADE_SCALE.find((g) => numeric >= g.min) || GRADE_SCALE[GRADE_SCALE.length - 1];
    return {
        score: numeric,
        letter: entry.letter,
        points: entry.points,
        qualityPoints: calculateQualityPoints(entry.points, credits)
    };
}

function enrichCourseWithPoints(course = {}) {
    const credits = Number(course.credits) || 3;
    const gradePoints = typeof course.gradePoints === 'number'
        ? course.gradePoints
        : (course.gradePoints !== undefined && course.gradePoints !== '' && !Number.isNaN(Number(course.gradePoints))
            ? Number(course.gradePoints)
            : letterToPoints(course.grade));
    const qualityPoints = typeof course.qualityPoints === 'number' && !Number.isNaN(course.qualityPoints)
        ? Number(course.qualityPoints.toFixed(2))
        : calculateQualityPoints(gradePoints, credits);
    return {
        ...course,
        credits,
        gradePoints,
        qualityPoints
    };
}

function letterToPoints(letter) {
    const found = GRADE_SCALE.find((g) => g.letter === String(letter || '').toUpperCase());
    return found ? found.points : 0.0;
}

function calculateTermGPA(courses = []) {
    let totalQualityPoints = 0;
    let totalCredits = 0;

    for (const c of courses) {
        const credits = Number(c.credits) || 0;
        const points = typeof c.gradePoints === 'number' ? c.gradePoints : letterToPoints(c.grade);
        if (credits > 0) {
            totalQualityPoints += points * credits;
            totalCredits += credits;
        }
    }

    const gpa = totalCredits > 0 ? Number((totalQualityPoints / totalCredits).toFixed(2)) : 0.0;
    return { gpa, credits: totalCredits, qualityPoints: Number(totalQualityPoints.toFixed(2)) };
}

function getAcademicStanding(cgpa, totalCredits = null) {
    if (totalCredits !== null && Number(totalCredits) <= 0) return 'New Student';
    if (cgpa >= 3.5) return "Dean's List";
    if (cgpa >= 2.0) return 'Good Standing';
    return 'Academic Probation';
}

function formatKES(amount) {
    const num = Math.round(Number(amount) || 0);
    return `KES ${num.toLocaleString('en-KE')}`;
}

function timeToMinutes(timeStr) {
    if (!timeStr || !String(timeStr).includes(':')) return 0;
    const [h, m] = String(timeStr).split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
}

/**
 * Returns true if two courses share at least one day AND their times overlap.
 */
function checkScheduleConflict(courseA, courseB) {
    if (!courseA || !courseB) return false;
    const daysA = Array.isArray(courseA.days) ? courseA.days : [];
    const daysB = Array.isArray(courseB.days) ? courseB.days : [];
    const sharedDays = daysA.filter((d) => daysB.includes(d));
    if (!sharedDays.length) return false;

    const startA = timeToMinutes(courseA.startTime);
    const endA = timeToMinutes(courseA.endTime);
    const startB = timeToMinutes(courseB.startTime);
    const endB = timeToMinutes(courseB.endTime);

    return startA < endB && startB < endA ? sharedDays : false;
}

module.exports = {
    GRADE_SCALE,
    calculateQualityPoints,
    scoreToGrade,
    letterToPoints,
    enrichCourseWithPoints,
    calculateTermGPA,
    getAcademicStanding,
    formatKES,
    timeToMinutes,
    checkScheduleConflict
};
