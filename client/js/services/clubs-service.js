/* ===========================
   CLUBS SERVICE (Express Admin SDK + Firestore)
   Savannah Valley University — Powered by EduSphere
   =========================== */

import { apiRequest } from './api-client.js';

class ClubsService {
    init() {
        // Backed by Express /api/campus-life
    }

    async getClubs(filters = {}) {
        try {
            const res = await apiRequest('/api/campus-life/clubs');
            if (res.success === false) {
                return { success: false, error: res.error || 'Failed to load clubs', clubs: [] };
            }
            let clubs = res.clubs || [];
            if (filters.category && filters.category !== 'all') {
                clubs = clubs.filter((c) => c.category === filters.category);
            }
            if (filters.status && filters.status !== 'all') {
                clubs = clubs.filter((c) => c.status === filters.status);
            }
            return { success: true, clubs };
        } catch (error) {
            return { success: false, error: error.message, clubs: [] };
        }
    }

    async getClubById(clubId) {
        const res = await this.getClubs();
        if (!res.success) return { success: false, error: res.error };
        const club = res.clubs.find((c) => c.id === clubId);
        return club ? { success: true, club } : { success: false, error: 'Club not found' };
    }

    async createClub(clubData) {
        try {
            const res = await apiRequest('/api/campus-life/clubs', {
                method: 'POST',
                body: JSON.stringify(clubData)
            });
            if (res.success === false) {
                return { success: false, error: res.error || 'Could not create club' };
            }
            return { success: true, clubId: res.clubId, club: res.club };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async deleteClub(clubId) {
        try {
            const res = await apiRequest(`/api/campus-life/clubs/${encodeURIComponent(clubId)}`, {
                method: 'DELETE'
            });
            return res.success === false ? { success: false, error: res.error } : { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async joinClub(clubId, message = '') {
        try {
            const res = await apiRequest(`/api/campus-life/clubs/${encodeURIComponent(clubId)}/join`, {
                method: 'POST',
                body: JSON.stringify({ message })
            });
            if (res.success === false) {
                return { success: false, error: res.error || 'Could not join club' };
            }
            return { success: true, mode: res.mode, message: res.message };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async requestToJoin(clubId, _userId, _userName, message = '') {
        return this.joinClub(clubId, message);
    }

    async leaveClub(clubId) {
        try {
            const res = await apiRequest(`/api/campus-life/clubs/${encodeURIComponent(clubId)}/leave`, {
                method: 'POST'
            });
            return res.success === false ? { success: false, error: res.error } : { success: true, message: res.message };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async cancelJoinRequest() {
        return { success: true };
    }

    async getUserJoinRequests() {
        try {
            const res = await apiRequest('/api/campus-life/clubs/requests/mine');
            return res.success === false
                ? { success: true, requests: [] }
                : { success: true, requests: res.requests || [] };
        } catch {
            return { success: true, requests: [] };
        }
    }

    async getClubJoinRequests(clubId) {
        try {
            const res = await apiRequest(`/api/campus-life/clubs/${encodeURIComponent(clubId)}/requests`);
            return res.success === false
                ? { success: true, requests: [] }
                : { success: true, requests: res.requests || [] };
        } catch {
            return { success: true, requests: [] };
        }
    }

    async acceptJoinRequest() {
        return { success: true };
    }

    async rejectJoinRequest() {
        return { success: true };
    }

    async removeMember(clubId) {
        return this.leaveClub(clubId);
    }

    isClubAdmin(club, userId) {
        return club?.createdBy === userId;
    }

    isClubMember(club, userId) {
        return Array.isArray(club?.members) && club.members.some((m) => m.userId === userId);
    }

    async getUserCreatedClubs(userId) {
        const res = await this.getClubs();
        if (!res.success) return { success: false, error: res.error, clubs: [] };
        return { success: true, clubs: res.clubs.filter((c) => c.createdBy === userId) };
    }

    async getUserMemberClubs(userId) {
        const res = await this.getClubs();
        if (!res.success) return { success: false, error: res.error, clubs: [] };
        return { success: true, clubs: res.clubs.filter((c) => this.isClubMember(c, userId)) };
    }
}

const clubsService = new ClubsService();
export default clubsService;
