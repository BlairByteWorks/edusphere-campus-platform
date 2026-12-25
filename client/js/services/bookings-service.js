/* ===========================
   BOOKINGS SERVICE (Express Admin SDK + Firestore)
   Savannah Valley University — Powered by EduSphere
   Routes room & personal study pod availability and reservations through
   /api/campus-life so students never hit Firestore permission errors.
   =========================== */

import { apiRequest } from './api-client.js';

class BookingsService {
    constructor() {
        this.lastRoomsCache = [];
    }

    init() {
        // Backed by Express /api/campus-life (no client-side Firestore setup needed)
    }

    async getRooms(date = '') {
        try {
            const qs = date ? `?date=${encodeURIComponent(date)}` : '';
            const res = await apiRequest(`/api/campus-life/rooms${qs}`);
            if (res.success === false) {
                return { success: false, error: res.error || 'Failed to load rooms', rooms: [] };
            }
            this.lastRoomsCache = res.rooms || [];
            return { success: true, date: res.date, rooms: this.lastRoomsCache };
        } catch (error) {
            return { success: false, error: error.message, rooms: [] };
        }
    }

    async getRoomById(roomId) {
        const res = await this.getRooms();
        if (!res.success) return { success: false, error: res.error };
        const room = res.rooms.find((r) => r.id === roomId);
        return room ? { success: true, room } : { success: false, error: 'Room not found' };
    }

    async getAvailableSlots(roomId, date) {
        try {
            const res = await apiRequest(`/api/campus-life/rooms/${encodeURIComponent(roomId)}/slots?date=${encodeURIComponent(date || '')}`);
            if (res.success === false) {
                return { success: false, error: res.error || 'Could not load time slots', slots: [] };
            }
            return {
                success: true,
                room: res.room,
                slots: res.slots || [],
                availableSlots: res.availableSlots,
                totalSlots: res.totalSlots,
                nextAvailableSlot: res.nextAvailableSlot,
                status: res.status
            };
        } catch (error) {
            return { success: false, error: error.message, slots: [] };
        }
    }

    async getUserBookings() {
        try {
            const res = await apiRequest('/api/campus-life/bookings/mine');
            if (res.success === false) {
                return { success: false, error: res.error || 'Could not load bookings', bookings: [] };
            }
            return { success: true, bookings: res.bookings || [] };
        } catch (error) {
            return { success: false, error: error.message, bookings: [] };
        }
    }

    async createBooking(bookingData) {
        if (!bookingData.roomId || !bookingData.date || !bookingData.startTime || !bookingData.endTime) {
            return { success: false, error: 'Missing required booking information' };
        }
        try {
            const res = await apiRequest('/api/campus-life/bookings', {
                method: 'POST',
                body: JSON.stringify(bookingData)
            });
            if (res.success === false) {
                return { success: false, error: res.error || 'Could not create booking' };
            }
            return { success: true, bookingId: res.bookingId, booking: res.booking };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async cancelBooking(bookingId) {
        try {
            const res = await apiRequest(`/api/campus-life/bookings/${encodeURIComponent(bookingId)}`, {
                method: 'DELETE'
            });
            if (res.success === false) {
                return { success: false, error: res.error || 'Could not cancel booking' };
            }
            return { success: true };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    timeToMinutes(timeStr) {
        const [hours, minutes] = String(timeStr || '00:00').split(':').map(Number);
        return (hours || 0) * 60 + (minutes || 0);
    }

    formatTime(timeStr) {
        const [hours, minutes] = String(timeStr || '00:00').split(':').map(Number);
        const period = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        return `${displayHours}:${String(minutes || 0).padStart(2, '0')} ${period}`;
    }

    formatDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(String(dateStr).includes('T') ? dateStr : `${dateStr}T00:00:00`);
        return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }
}

const bookingsService = new BookingsService();
export default bookingsService;
