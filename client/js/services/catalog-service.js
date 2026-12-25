/* ===========================
   PUBLIC ACADEMIC CATALOG SERVICE
   Fetches the 5 Schools, 50-Course Majors & School Fee Structures
   (No login required — accessible to applicants & students)
   =========================== */

class CatalogService {
    async getPublicCatalog() {
        const res = await fetch('/api/catalog/public');
        const data = await res.json();
        if (!res.ok || data.success === false) {
            throw new Error(data.error || 'Could not load academic catalog.');
        }
        return data;
    }

    async getMajorDetail(id) {
        const res = await fetch(`/api/catalog/majors/${encodeURIComponent(id)}`);
        const data = await res.json();
        if (!res.ok || data.success === false) {
            throw new Error(data.error || 'Could not load major details.');
        }
        return data;
    }

    buildQuery(filters = {}) {
        const params = new URLSearchParams();
        if (filters.schoolId && filters.schoolId !== 'all') params.set('schoolId', filters.schoolId);
        if (filters.majorId && filters.majorId !== 'all') params.set('majorId', filters.majorId);
        if (filters.semester && filters.semester !== 'all') params.set('semester', String(filters.semester));
        if (filters.category && filters.category !== 'all') params.set('category', filters.category);
        if (filters.search && String(filters.search).trim()) params.set('search', String(filters.search).trim());
        const qs = params.toString();
        return qs ? `?${qs}` : '';
    }

    async getAllCourses(filters = {}) {
        const res = await fetch(`/api/catalog/courses${this.buildQuery(filters)}`);
        const data = await res.json();
        if (!res.ok || data.success === false) {
            throw new Error(data.error || 'Could not load university courses catalog.');
        }
        return data;
    }

    async downloadCoursesExcel(filters = {}) {
        const url = `/api/catalog/courses/export${this.buildQuery(filters)}`;
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error('Could not export courses Excel workbook.');
        }
        const blob = await res.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        const suffix = filters.schoolId && filters.schoolId !== 'all' ? `-${filters.schoolId.toUpperCase()}` : '';
        link.download = `SVU-Courses-Catalog${suffix}.xlsx`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(objectUrl);
    }

    async downloadCoursesCsv(filters = {}) {
        return this.downloadCoursesExcel(filters);
    }

    async getCalendarAndOrientation() {
        const res = await fetch('/api/catalog/calendar-orientation');
        const data = await res.json();
        if (!res.ok || data.success === false) {
            throw new Error(data.error || 'Could not load academic calendar and orientation program.');
        }
        return data;
    }
}

const catalogService = new CatalogService();
export default catalogService;
