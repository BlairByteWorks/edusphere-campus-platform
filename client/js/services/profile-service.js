/* ===========================
   PROFILE & DIGITAL ID SERVICE
   Savannah Valley University — Powered by EduSphere
   =========================== */

import { apiRequestStrict as apiRequest } from './api-client.js';

class ProfileService {
    async getProfile() {
        return apiRequest('/api/profile');
    }

    async updateProfile(data) {
        return apiRequest('/api/profile', {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    async changePassword(newPassword) {
        return apiRequest('/api/profile/change-password', {
            method: 'POST',
            body: JSON.stringify({ newPassword })
        });
    }
}

const profileService = new ProfileService();
export default profileService;
