/* ===========================
   HELPDESK TICKETING SERVICE
   Express + Firestore / Local JSON Store
   =========================== */

import { apiRequestStrict as apiRequest } from './api-client.js';

class HelpdeskService {
    async getTickets(scope = 'mine') {
        const query = scope === 'all' ? '?scope=all' : '';
        return apiRequest(`/api/helpdesk/tickets${query}`);
    }

    async createTicket({ category, priority, subject, description }) {
        return apiRequest('/api/helpdesk/tickets', {
            method: 'POST',
            body: JSON.stringify({ category, priority, subject, description })
        });
    }

    async replyTicket(ticketId, message, authorRole = 'student') {
        return apiRequest(`/api/helpdesk/tickets/${encodeURIComponent(ticketId)}/reply`, {
            method: 'POST',
            body: JSON.stringify({ message, authorRole })
        });
    }

    async updateTicket(ticketId, { status, resolutionNote }) {
        return apiRequest(`/api/helpdesk/tickets/${encodeURIComponent(ticketId)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status, resolutionNote })
        });
    }
}

const helpdeskService = new HelpdeskService();
export default helpdeskService;
