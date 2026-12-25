/* ===========================
   CROSS-DEPARTMENT REQUESTS SERVICE
   - Fee Balance PDF Email Requests (Student Finance)
   - Official Transcript PDF Email Requests (Office of the Registrar)
   - Password / Account Reset Requests (ICT & Digital Services)
   =========================== */

import { apiRequestStrict as apiRequest } from './api-client.js';

class RequestsService {
    async getMyRequests() {
        return apiRequest('/api/requests/mine');
    }

    async requestFeeStatement(note = '') {
        return apiRequest('/api/requests/fee-statement', {
            method: 'POST',
            body: JSON.stringify({ note })
        });
    }

    async requestOfficialTranscript(note = '') {
        return apiRequest('/api/requests/official-transcript', {
            method: 'POST',
            body: JSON.stringify({ note })
        });
    }

    async requestPasswordReset({ identifier, personalEmail = '', note = '' }) {
        const res = await fetch('/api/requests/password-reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ identifier, personalEmail, note })
        });
        const data = await res.json();
        if (!res.ok || data.success === false) {
            throw new Error(data.error || 'Could not submit password reset request.');
        }
        return data;
    }

    async getDepartmentRequests(department = 'all', status = 'all') {
        const params = new URLSearchParams();
        if (department && department !== 'all') params.set('department', department);
        if (status && status !== 'all') params.set('status', status);
        const qs = params.toString();
        return apiRequest(`/api/requests${qs ? `?${qs}` : ''}`);
    }

    async sendFeeStatementForRequest(id, payload = {}) {
        return apiRequest(`/api/requests/${encodeURIComponent(id)}/send-fee-statement`, {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async sendDirectFeeStatement(uid, payload = {}) {
        return apiRequest(`/api/requests/direct/fee-statement/${encodeURIComponent(uid)}`, {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async sendOfficialTranscriptForRequest(id, payload = {}) {
        return apiRequest(`/api/requests/${encodeURIComponent(id)}/send-official-transcript`, {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async sendDirectOfficialTranscript(uid, payload = {}) {
        return apiRequest(`/api/requests/direct/official-transcript/${encodeURIComponent(uid)}`, {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async fulfillPasswordReset(id, payload = {}) {
        return apiRequest(`/api/requests/${encodeURIComponent(id)}/fulfill-password-reset`, {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async rejectRequest(id, reason = '') {
        return apiRequest(`/api/requests/${encodeURIComponent(id)}/reject`, {
            method: 'POST',
            body: JSON.stringify({ reason })
        });
    }
}

const requestsService = new RequestsService();
export default requestsService;
