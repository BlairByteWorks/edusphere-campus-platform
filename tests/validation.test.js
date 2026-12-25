// EduSphere input validation tests
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

describe('EduSphere Input Validation Tests', () => {
    test('should return true for valid email addresses', () => {
        expect(validateEmail('student@edusphere.edu')).toBe(true);
        expect(validateEmail('alex.rivera@university.edu')).toBe(true);
    });

    test('should return false for invalid email addresses', () => {
        expect(validateEmail('invalid-email')).toBe(false);
        expect(validateEmail('missing@dot')).toBe(false);
        expect(validateEmail('@missingusername.com')).toBe(false);
    });
});
