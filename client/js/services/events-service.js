/* ===========================
   EVENTS SERVICE (Express Admin SDK + Firestore)
   Savannah Valley University — Powered by EduSphere
   =========================== */

import { apiRequest } from './api-client.js';

class EventsService {
    init() {
        // Backed by Express /api/campus-life
    }

    async getEvents(filters = {}) {
        try {
            const res = await apiRequest('/api/campus-life/events');
            if (res.success === false) {
                return { success: false, error: res.error || 'Failed to load events', events: [] };
            }
            let events = res.events || [];
            if (filters.category && filters.category !== 'all') {
                events = events.filter((e) => e.category === filters.category);
            }
            if (filters.startDate) {
                events = events.filter((e) => e.date >= filters.startDate);
            }
            return { success: true, events };
        } catch (error) {
            return { success: false, error: error.message, events: [] };
        }
    }

    async getEventById(eventId) {
        const res = await this.getEvents();
        if (!res.success) return { success: false, error: res.error };
        const event = res.events.find((e) => e.id === eventId);
        return event ? { success: true, event } : { success: false, error: 'Event not found' };
    }

    async registerForEvent(eventId) {
        try {
            const res = await apiRequest(`/api/campus-life/events/${encodeURIComponent(eventId)}/register`, {
                method: 'POST'
            });
            if (res.success === false) {
                return { success: false, error: res.error || 'Could not register for event' };
            }
            return { success: true, message: res.message };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async unregisterFromEvent(eventId) {
        try {
            const res = await apiRequest(`/api/campus-life/events/${encodeURIComponent(eventId)}/unregister`, {
                method: 'POST'
            });
            if (res.success === false) {
                return { success: false, error: res.error || 'Could not cancel registration' };
            }
            return { success: true, message: res.message };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }
}

const eventsService = new EventsService();
export default eventsService;
