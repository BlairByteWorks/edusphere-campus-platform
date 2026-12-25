/* ===========================
   ACADEMICS API SERVICE
   Courses, Enrollments, Timetable, Transcript & Datasheet
   =========================== */

import { apiRequest, apiDownload } from './api-client.js';

class AcademicsService {
    async getCourses(filters = {}) {
        const params = new URLSearchParams();
        if (filters.search) params.set('search', filters.search);
        if (filters.department && filters.department !== 'all') params.set('department', filters.department);
        if (filters.schoolId && filters.schoolId !== 'all') params.set('schoolId', filters.schoolId);
        if (filters.availability && filters.availability !== 'all') params.set('availability', filters.availability);
        const query = params.toString() ? `?${params.toString()}` : '';
        return apiRequest(`/api/academics/courses${query}`);
    }

    async getEnrollments() {
        return apiRequest('/api/academics/enrollments');
    }

    async registerCourse(courseId) {
        return apiRequest('/api/academics/enrollments', {
            method: 'POST',
            body: JSON.stringify({ courseId })
        });
    }

    async dropCourse(courseId) {
        return apiRequest(`/api/academics/enrollments/${encodeURIComponent(courseId)}`, {
            method: 'DELETE'
        });
    }

    async getTranscript() {
        return apiRequest('/api/academics/transcript');
    }

    async getDatasheet() {
        return apiRequest('/api/academics/datasheet');
    }

    async getOrientationProgram() {
        return apiRequest('/api/academics/orientation');
    }

    async downloadDatasheetExcel(studentId = 'SVU') {
        return apiDownload('/api/academics/datasheet.xlsx', `SVU-Datasheet-${studentId}.xlsx`);
    }

    async downloadDatasheetCsv(studentId = 'SVU') {
        return this.downloadDatasheetExcel(studentId);
    }
}

const academicsService = new AcademicsService();
export default academicsService;
