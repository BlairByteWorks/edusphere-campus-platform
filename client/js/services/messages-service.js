/* ===========================
   CLASS MESSAGING SERVICE
   Faculty Direct & Class Broadcast Messages <-> Student Portal Inbox
   =========================== */

import { apiRequestStrict as apiRequest } from './api-client.js';

class MessagesService {
    async getFacultyMessages() {
        return apiRequest('/api/messages/faculty');
    }

    async sendFacultyMessage(payload) {
        return apiRequest('/api/messages/faculty', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }

    async getStudentMessages() {
        return apiRequest('/api/messages/student');
    }

    async markMessageRead(id) {
        return apiRequest(`/api/messages/${encodeURIComponent(id)}/read`, {
            method: 'POST'
        });
    }
}

const messagesService = new MessagesService();
export default messagesService;
