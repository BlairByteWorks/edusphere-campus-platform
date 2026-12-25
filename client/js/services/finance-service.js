/* ===========================
   FINANCE API SERVICE
   KES Fee Balance, Payments & Receipts
   =========================== */

import { apiRequest } from './api-client.js';

class FinanceService {
    async getSummary() {
        return apiRequest('/api/finance/summary');
    }

    async recordPayment(payload) {
        return apiRequest('/api/finance/payments', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
    }
}

const financeService = new FinanceService();
export default financeService;
