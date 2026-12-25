/* ===========================
   ADMIN & REGISTRAR CONSOLE SERVICE
   Courses CRUD, Grade Entry (4.0 GPA), KES Payment Verification
   =========================== */

import { apiRequestStrict as apiRequest, apiDownload } from './api-client.js';

class AdminService {
    async getStatus() {
        return apiRequest('/api/admin/status');
    }

    async getUsers() {
        return apiRequest('/api/admin/users');
    }

    async createUser(data) {
        return apiRequest('/api/admin/users', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async updateUser(uid, data) {
        return apiRequest(`/api/admin/users/${encodeURIComponent(uid)}`, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    async issuePassword(uid, password = '') {
        return apiRequest(`/api/admin/users/${encodeURIComponent(uid)}/password`, {
            method: 'POST',
            body: JSON.stringify(password ? { password } : {})
        });
    }

    async createResetLink(uid) {
        return apiRequest(`/api/admin/users/${encodeURIComponent(uid)}/reset-link`, {
            method: 'POST',
            body: JSON.stringify({})
        });
    }

    async deleteUser(uid) {
        return apiRequest(`/api/admin/users/${encodeURIComponent(uid)}`, {
            method: 'DELETE'
        });
    }

    async submitRegistration(data) {
        return apiRequest('/api/registrations', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async getRegistrations(status = 'all') {
        const query = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
        return apiRequest(`/api/registrations${query}`);
    }

    async approveRegistration(id, password = '') {
        return apiRequest(`/api/registrations/${encodeURIComponent(id)}/provision`, {
            method: 'POST',
            body: JSON.stringify(password ? { password } : {})
        });
    }

    async admitRegistration(id) {
        return apiRequest(`/api/registrations/${encodeURIComponent(id)}/admit`, {
            method: 'POST',
            body: JSON.stringify({})
        });
    }

    async resendAdmissionEmail(id) {
        return apiRequest(`/api/registrations/${encodeURIComponent(id)}/resend-admission-email`, {
            method: 'POST',
            body: JSON.stringify({})
        });
    }

    async provisionRegistration(id, password = '') {
        return apiRequest(`/api/registrations/${encodeURIComponent(id)}/provision`, {
            method: 'POST',
            body: JSON.stringify(password ? { password } : {})
        });
    }

    async updateStudentClearance(uid, { status, note = '' }) {
        return apiRequest(`/api/admin/students/${encodeURIComponent(uid)}/clearance`, {
            method: 'PATCH',
            body: JSON.stringify({ status, note })
        });
    }

    async resendRegistrationEmail(id) {
        return apiRequest(`/api/registrations/${encodeURIComponent(id)}/resend-email`, {
            method: 'POST',
            body: JSON.stringify({})
        });
    }

    async markRegistrationShared(id) {
        return apiRequest(`/api/registrations/${encodeURIComponent(id)}/mark-shared`, {
            method: 'POST',
            body: JSON.stringify({})
        });
    }

    async rejectRegistration(id, reason = '') {
        return apiRequest(`/api/registrations/${encodeURIComponent(id)}/reject`, {
            method: 'POST',
            body: JSON.stringify({ reason })
        });
    }

    async getEmailSettings() {
        return apiRequest('/api/admin/email-settings');
    }

    async saveEmailSettings(data) {
        return apiRequest('/api/admin/email-settings', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async getCourses() {
        return apiRequest('/api/admin/courses');
    }

    async createCourse(courseData) {
        return apiRequest('/api/admin/courses', {
            method: 'POST',
            body: JSON.stringify(courseData)
        });
    }

    async updateCourse(courseId, courseData) {
        return apiRequest(`/api/admin/courses/${encodeURIComponent(courseId)}`, {
            method: 'PUT',
            body: JSON.stringify(courseData)
        });
    }

    async deleteCourse(courseId) {
        return apiRequest(`/api/admin/courses/${encodeURIComponent(courseId)}`, {
            method: 'DELETE'
        });
    }

    async getStudents() {
        return apiRequest('/api/admin/students');
    }

    async recordGrade(uid, gradeData) {
        return apiRequest(`/api/admin/students/${encodeURIComponent(uid)}/grades`, {
            method: 'POST',
            body: JSON.stringify(gradeData)
        });
    }

    async getPayments(status = 'all') {
        const query = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
        return apiRequest(`/api/admin/payments${query}`);
    }

    async updatePaymentStatus(uid, paymentId, status, extra = {}) {
        return apiRequest(`/api/admin/payments/${encodeURIComponent(uid)}/${encodeURIComponent(paymentId)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status, ...extra })
        });
    }

    async getFeeStructures() {
        return apiRequest('/api/admin/fee-structures');
    }

    async saveFeeStructure(data) {
        return apiRequest('/api/admin/fee-structures', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async deleteFeeStructure(id) {
        return apiRequest(`/api/admin/fee-structures/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });
    }

    async getSchools() {
        return apiRequest('/api/admin/schools');
    }

    async saveSchool(data) {
        return apiRequest('/api/admin/schools', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async deleteSchool(id) {
        return apiRequest(`/api/admin/schools/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });
    }

    async getMajors(schoolId = '') {
        const query = schoolId && schoolId !== 'all' ? `?schoolId=${encodeURIComponent(schoolId)}` : '';
        return apiRequest(`/api/admin/majors${query}`);
    }

    async saveMajor(data) {
        return apiRequest('/api/admin/majors', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async deleteMajor(id) {
        return apiRequest(`/api/admin/majors/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });
    }

    async getLectureRooms(schoolId = '') {
        const query = schoolId && schoolId !== 'all' ? `?schoolId=${encodeURIComponent(schoolId)}` : '';
        return apiRequest(`/api/admin/rooms${query}`);
    }

    async saveLectureRoom(data) {
        return apiRequest('/api/admin/rooms', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async deleteLectureRoom(id) {
        return apiRequest(`/api/admin/rooms/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });
    }

    async getLecturers({ schoolId = '', employmentType = '' } = {}) {
        const params = new URLSearchParams();
        if (schoolId && schoolId !== 'all') params.set('schoolId', schoolId);
        if (employmentType && employmentType !== 'all') params.set('employmentType', employmentType);
        const qs = params.toString();
        return apiRequest(`/api/admin/lecturers${qs ? `?${qs}` : ''}`);
    }

    async saveLecturer(data) {
        return apiRequest('/api/admin/lecturers', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async deleteLecturer(id) {
        return apiRequest(`/api/admin/lecturers/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });
    }

    async provisionLecturerAccount(id, body = {}) {
        return apiRequest(`/api/admin/lecturers/${encodeURIComponent(id)}/provision`, {
            method: 'POST',
            body: JSON.stringify(body)
        });
    }

    async assignLecturerCourses(id, courseIds = []) {
        return apiRequest(`/api/admin/lecturers/${encodeURIComponent(id)}/assign-courses`, {
            method: 'POST',
            body: JSON.stringify({ courseIds })
        });
    }

    async downloadFacultyDirectoryExcel({ schoolId = '', employmentType = '' } = {}) {
        const params = new URLSearchParams();
        if (schoolId && schoolId !== 'all') params.set('schoolId', schoolId);
        if (employmentType && employmentType !== 'all') params.set('employmentType', employmentType);
        const qs = params.toString();
        return apiDownload(`/api/admin/lecturers/export${qs ? `?${qs}` : ''}`, 'SVU-Faculty-Directory.xlsx');
    }

    async downloadClassRosterExcel(courseId, courseCode = 'CLASS') {
        const safe = String(courseCode || courseId).replace(/[^a-zA-Z0-9_-]/g, '-');
        return apiDownload(`/api/admin/courses/${encodeURIComponent(courseId)}/roster/export`, `SVU-Roster-${safe}.xlsx`);
    }

    async getGradeSubmissions({ status = 'all', studentUid = '', semester = '', courseId = '' } = {}) {
        const params = new URLSearchParams();
        if (status && status !== 'all') params.set('status', status);
        if (studentUid) params.set('studentUid', studentUid);
        if (semester) params.set('semester', semester);
        if (courseId) params.set('courseId', courseId);
        const qs = params.toString();
        return apiRequest(`/api/admin/grade-submissions${qs ? `?${qs}` : ''}`);
    }

    async submitGradeToRegistrar(payload) {
        return apiRequest('/api/admin/grade-submissions', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async compileStudentGrades(uid, { semester = '', submissionIds = [] } = {}) {
        return apiRequest(`/api/admin/grade-submissions/compile/${encodeURIComponent(uid)}`, {
            method: 'POST',
            body: JSON.stringify({ semester, submissionIds })
        });
    }

    async returnGradeSubmission(id, reason = '') {
        return apiRequest(`/api/admin/grade-submissions/${encodeURIComponent(id)}/return`, {
            method: 'POST',
            body: JSON.stringify({ reason })
        });
    }

    async getAcademicCalendar() {
        return apiRequest('/api/admin/calendar');
    }

    async saveAcademicCalendarEvent(data) {
        return apiRequest('/api/admin/calendar', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async deleteAcademicCalendarEvent(id) {
        return apiRequest(`/api/admin/calendar/${encodeURIComponent(id)}`, {
            method: 'DELETE'
        });
    }

    async getOrientationProgram() {
        return apiRequest('/api/admin/orientation');
    }

    async saveOrientationProgram(data) {
        return apiRequest('/api/admin/orientation', {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }
}

const adminService = new AdminService();
export default adminService;
