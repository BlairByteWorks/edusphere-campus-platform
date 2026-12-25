/* ===========================
   ROOM BOOKINGS VIEW
   EduSphere - Smart Campus Platform
   =========================== */

import authService from '../services/auth-service.js';
import bookingsService from '../services/bookings-service.js';
import { getTimeOfDayGreeting } from '../utils/ui-utils.js';

/**
 * Room Bookings view
 * Allows users to browse and book rooms with real-time availability
 */
export default class BookingsView {
    constructor() {
        this.rooms = [];
        this.filteredRooms = [];
        this.userBookings = [];
        this.filters = {
            date: '',
            time: 'all',
            type: 'all',
            search: ''
        };
        this.searchDebounceTimer = null;
        this.currentView = 'browse'; // browse, my-bookings
    }

    /**
     * Render the main layout
     */
    render() {
        const user = authService.getCurrentUser();

        return `
            <div class="bookings-container">
                <header class="page-header">
                    <div class="page-header-content">
                        <h1 class="page-title">Room Bookings</h1>
                        <p class="page-subtitle">Reserve study rooms, labs, and facilities across campus</p>
                    </div>
                    ${user ? `
                        <div class="user-info">
                            <span class="user-welcome">${getTimeOfDayGreeting()}, ${this.escapeHtml(user.displayName || user.email.split('@')[0])}</span>
                        </div>
                    ` : ''}
                </header>

                <!-- View Tabs -->
                <section class="bookings-tabs">
                    <button class="tab-btn active" data-view="browse" id="browseTab">
                        Browse Rooms
                    </button>
                    <button class="tab-btn" data-view="my-bookings" id="myBookingsTab">
                        My Bookings
                    </button>
                </section>

                <!-- Browse View -->
                <div id="browseView" class="tab-content active">
                    <section class="bookings-filters">
                        <div class="search-box">
                            <input 
                                type="search" 
                                id="roomSearch" 
                                class="search-input"
                                placeholder="Search rooms (e.g., Library, Lab)..."
                                aria-label="Search rooms">
                            <span class="search-icon">🔍</span>
                        </div>

                        <div class="filter-group">
                            <label class="filter-label">Date:</label>
                            <input type="date" id="dateFilter" class="filter-input">
                        </div>

                        <div class="filter-group">
                            <label class="filter-label">Type:</label>
                            <select id="typeFilter" class="filter-select">
                                <option value="all">All Spaces (Pods, Rooms, Labs &amp; Halls)</option>
                                <option value="Study Pod">Personal Study Pods</option>
                                <option value="Study">Group Study Rooms</option>
                                <option value="Lab">Computer &amp; Media Labs</option>
                                <option value="Event">Event Halls &amp; Auditoriums</option>
                            </select>
                        </div>

                        <button class="btn btn-secondary" id="clearFiltersBtn">
                            Clear Filters
                        </button>
                    </section>

                    <section class="bookings-section">
                        <div id="bookingsGrid" class="bookings-grid">
                            <div class="loading-container">
                                <div class="loading-spinner"></div>
                                <p>Loading rooms...</p>
                            </div>
                        </div>
                    </section>
                </div>

                <!-- My Bookings View -->
                <div id="myBookingsView" class="tab-content">
                    <div class="my-bookings-content">
                        <!-- Will be populated dynamically -->
                    </div>
                </div>

                <!-- Booking Modal -->
                <div id="bookingModal" class="modal hidden" role="dialog" aria-modal="true">
                    <div class="modal-overlay" id="modalOverlay"></div>
                    <div class="modal-content modal-large">
                        <button class="modal-close" id="modalClose">✕</button>
                        <div id="modalBody"></div>
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Initialize view
     */
    async init() {
        // Set default date to today
        const today = new Date().toISOString().split('T')[0];
        this.filters.date = today;
        
        await this.loadRooms();
        
        const dateInput = document.getElementById('dateFilter');
        if (dateInput) dateInput.value = today;

        this.attachEventListeners();
        
        // Expose instance globally
        window.bookingsViewInstance = this;
    }

    /**
     * Load rooms from Firebase
     */
    async loadRooms() {
        try {
            const result = await bookingsService.getRooms(this.filters.date);
            
            if (result.success) {
                this.rooms = result.rooms;
                this.filteredRooms = [...this.rooms];
                this.applyFilters();
            } else {
                this.showError(result.error || 'Failed to load rooms. Please try again later.');
            }
        } catch (error) {
            console.error('Error loading rooms:', error);
            this.showError('An unexpected error occurred.');
        }
    }

    async updateRoomStatuses() {
        const result = await bookingsService.getRooms(this.filters.date);
        if (result.success) {
            this.rooms = result.rooms;
            this.applyFilters();
        }
    }

    /**
     * Render the grid of cards
     */
    renderRooms() {
        const grid = document.getElementById('bookingsGrid');
        if (!grid) return;

        if (this.filteredRooms.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🚪</div>
                    <h3>No rooms found</h3>
                    <p>Try adjusting your filters or search terms.</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.filteredRooms.map((room) => {
            const isFull = room.status === 'Full';
            const statusText = isFull ? 'Fully Booked' : (room.status || 'Available');
            const total = Number(room.totalSlots) || 12;
            const avail = Number(room.availableSlots ?? total);
            const usedPct = Math.min(100, Math.round(((total - avail) / Math.max(total, 1)) * 100));
            const openLabel = `${bookingsService.formatTime(room.openTime || '08:00')} – ${bookingsService.formatTime(room.closeTime || '20:00')}`;
            const nextLabel = room.nextAvailableSlot
                ? `${bookingsService.formatTime(room.nextAvailableSlot.start)} – ${bookingsService.formatTime(room.nextAvailableSlot.end)}`
                : 'No slots left today';
            const capLabel = Number(room.capacity) === 1 ? '1 Person (Solo Pod)' : `${room.capacity} People`;
            const mediaStyle = room.imageUrl
                ? `background: linear-gradient(180deg, rgba(15,27,61,0.18), rgba(15,27,61,0.62)), url('${room.imageUrl}') center/cover no-repeat;`
                : `background: ${room.gradient};`;

            return `
            <article class="room-card" tabindex="0" data-room-id="${room.id}">
                <div class="room-image" style="${mediaStyle}; position:relative; height:170px; display:flex; align-items:flex-end; justify-content:space-between; padding:0.75rem 0.9rem;">
                    <span class="room-badge" style="background:rgba(15,27,61,0.88); color:#fde68a; border:1px solid rgba(253,230,138,0.45); margin:0; font-size:0.7rem; font-weight:800; padding:0.25rem 0.55rem; border-radius:999px;">${this.escapeHtml(room.type)}</span>
                    <span style="background:${isFull ? '#dc2626' : (room.status === 'Limited' ? '#d97706' : '#059669')}; color:#fff; font-size:0.7rem; font-weight:800; text-transform:uppercase; letter-spacing:0.05em; padding:0.25rem 0.6rem; border-radius:999px;">${this.escapeHtml(statusText)}</span>
                </div>
                <div class="room-details">
                    <h3 style="margin-top:0.15rem;">${this.escapeHtml(room.name)}</h3>
                    <p class="room-desc">${this.escapeHtml(room.description)}</p>
                    
                    <div class="room-meta" style="display:flex; flex-direction:column; gap:0.3rem; font-size:0.8rem;">
                        <span class="meta-item"><strong>Capacity:</strong> ${this.escapeHtml(capLabel)}</span>
                        <span class="meta-item"><strong>Hours:</strong> ${this.escapeHtml(openLabel)}</span>
                        ${room.building ? `<span class="meta-item"><strong>Location:</strong> ${this.escapeHtml(room.building)}${room.floor ? ` · ${this.escapeHtml(room.floor)}` : ''}</span>` : ''}
                    </div>

                    <div style="margin:0.75rem 0; font-size:0.76rem;">
                        <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem; font-weight:700; color:${isFull ? '#dc2626' : 'var(--color-text-secondary)'};">
                            <span>${avail} / ${total} slots open (${this.formatDateShort(this.filters.date)})</span>
                            <span>${usedPct}% booked</span>
                        </div>
                        <div style="height:6px; border-radius:999px; background:#e2e8f0; overflow:hidden;">
                            <div style="width:${usedPct}%; height:100%; background:${isFull ? '#dc2626' : (usedPct >= 75 ? '#d97706' : '#1e3a8a')};"></div>
                        </div>
                        <div style="margin-top:0.3rem; color:${isFull ? '#dc2626' : '#059669'}; font-weight:700;">
                            ${isFull ? 'Fully booked for this date — choose another date' : `Next available: ${this.escapeHtml(nextLabel)}`}
                        </div>
                    </div>

                    <button class="btn-book" style="${isFull ? 'background:#475569;' : ''}" onclick="window.bookingsViewInstance.openBookingModal('${room.id}')">
                        ${isFull ? 'View Schedule / Change Date' : 'Book Time Slot'}
                    </button>
                </div>
            </article>
        `;
        }).join('');
    }

    /**
     * Open the Booking Modal
     */
    async openBookingModal(roomId) {
        const user = authService.getCurrentUser();
        if (!user) {
            this.showToast("Please login to book a room", 'error');
            window.location.hash = '#login';
            return;
        }

        const room = this.rooms.find(r => r.id === roomId);
        if (!room) return;

        const modal = document.getElementById('bookingModal');
        const modalBody = document.getElementById('modalBody');
        
        // Show loading
        modalBody.innerHTML = '<div class="loading-container"><div class="loading-spinner"></div><p>Loading availability...</p></div>';
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';

        // Get available slots
        const slotsResult = await bookingsService.getAvailableSlots(roomId, this.filters.date);
        
        if (!slotsResult.success) {
            modalBody.innerHTML = `<div class="error-state"><p>${slotsResult.error}</p></div>`;
            return;
        }

        const slots = slotsResult.slots;
        const availableSlots = slots.filter(s => s.available);

        const openLabel = `${bookingsService.formatTime(room.openTime || '08:00')} – ${bookingsService.formatTime(room.closeTime || '20:00')}`;
        const headerStyle = room.imageUrl
            ? `background: linear-gradient(180deg, rgba(15,27,61,0.35), rgba(15,27,61,0.88)), url('${room.imageUrl}') center/cover no-repeat;`
            : `background: ${room.gradient};`;

        modalBody.innerHTML = `
            <div class="booking-form-container">
                <div class="modal-header-custom" style="${headerStyle} padding: 1.65rem 1.5rem; border-radius: 10px 10px 0 0; color: white; margin: -1.5rem -1.5rem 1.25rem -1.5rem;">
                    <span style="display:inline-block; background:#f59e0b; color:#0f1b3d; font-size:0.7rem; font-weight:800; text-transform:uppercase; padding:0.2rem 0.6rem; border-radius:999px; margin-bottom:0.45rem;">${this.escapeHtml(room.type)}</span>
                    <h2 style="color:#fff; margin:0 0 0.25rem;">${this.escapeHtml(room.name)}</h2>
                    <p style="margin:0; font-size:0.86rem; opacity:0.92;">Capacity: ${Number(room.capacity) === 1 ? '1 Person (Solo)' : `${room.capacity} People`} &middot; Open ${this.escapeHtml(openLabel)}${room.building ? ` &middot; ${this.escapeHtml(room.building)}` : ''}</p>
                </div>

                ${Array.isArray(room.facilities) && room.facilities.length ? `
                    <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-bottom:1rem;">
                        ${room.facilities.map((f) => `<span style="background:var(--color-surface); color:var(--color-text); border:1px solid var(--color-border-light); font-size:0.72rem; font-weight:700; padding:0.22rem 0.55rem; border-radius:999px;">${this.escapeHtml(f)}</span>`).join('')}
                    </div>
                ` : ''}

                <div class="form-group">
                    <label class="form-label">Select Date</label>
                    <input type="date" id="bookingDate" class="form-input" value="${this.filters.date}" required min="${new Date().toISOString().split('T')[0]}">
                    <small class="form-hint">Showing schedule for: ${bookingsService.formatDate(this.filters.date)} (${availableSlots.length} of ${slots.length} slots open)</small>
                </div>
                
                ${availableSlots.length === 0 ? `
                    <div class="no-slots-message" style="padding:1.25rem; background:rgba(220,38,38,0.07); border:1px solid rgba(220,38,38,0.28); border-radius:10px; text-align:center;">
                        <h3 style="color:#dc2626; margin:0 0 0.35rem;">Fully Booked on ${bookingsService.formatDate(this.filters.date)}</h3>
                        <p style="margin:0 0 0.9rem; font-size:0.88rem;">Please pick another date above to check open hourly slots.</p>
                        <button type="button" class="btn btn-secondary" onclick="window.bookingsViewInstance.closeModal()">Close</button>
                    </div>
                ` : `
                    <form id="bookingForm">
                        <div class="form-group">
                            <label class="form-label">Select Time Slot</label>
                            <div class="time-slots-grid">
                                ${slots.map(slot => `
                                    <label class="time-slot ${slot.available ? '' : 'disabled'}">
                                        <input 
                                            type="radio" 
                                            name="timeSlot" 
                                            value="${slot.start}-${slot.end}"
                                            ${!slot.available ? 'disabled' : ''}
                                            required>
                                        <span class="slot-time">
                                            ${bookingsService.formatTime(slot.start)} - ${bookingsService.formatTime(slot.end)}
                                        </span>
                                        <span class="slot-status">${slot.available ? '✓ Available' : '✕ Booked'}</span>
                                    </label>
                                `).join('')}
                            </div>
                        </div>

                        <div class="form-group">
                            <label class="form-label">Purpose of Booking *</label>
                            <textarea id="bookingPurpose" class="form-input" rows="3" placeholder="e.g., Solo exam revision, Group project discussion" required maxlength="200"></textarea>
                            <small class="form-hint">Max 200 characters</small>
                        </div>

                        <div class="form-actions">
                            <button type="button" class="btn btn-secondary" onclick="window.bookingsViewInstance.closeModal()">Cancel</button>
                            <button type="submit" class="btn btn-primary">Confirm Booking</button>
                        </div>
                    </form>
                `}
            </div>
        `;

        // Date change always reloads availability (even when full!)
        const dateInput = document.getElementById('bookingDate');
        if (dateInput) {
            dateInput.addEventListener('change', async (e) => {
                this.filters.date = e.target.value;
                await this.updateRoomStatuses();
                this.openBookingModal(roomId);
            });
        }

        // Add form submit handler
        const form = document.getElementById('bookingForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleBookingSubmit(room);
            });
        }
    }

    /**
     * Handle booking form submission
     */
    async handleBookingSubmit(room) {
        const user = authService.getCurrentUser();
        if (!user) return;

        const form = document.getElementById('bookingForm');
        const submitBtn = form.querySelector('button[type="submit"]');
        
        // Get form data
        const date = document.getElementById('bookingDate').value;
        const timeSlot = form.querySelector('input[name="timeSlot"]:checked')?.value;
        const purpose = document.getElementById('bookingPurpose').value.trim();

        if (!timeSlot) {
            this.showToast('Please select a time slot', 'error');
            return;
        }

        const [startTime, endTime] = timeSlot.split('-');

        // Show loading state
        submitBtn.disabled = true;
        submitBtn.textContent = 'Booking...';

        try {
            const result = await bookingsService.createBooking(
                {
                    roomId: room.id,
                    roomName: room.name,
                    date: date,
                    startTime: startTime,
                    endTime: endTime,
                    purpose: purpose
                },
                user.uid,
                user.displayName || user.email
            );

            if (result.success) {
                this.showToast(`Successfully booked ${room.name}!`, 'success');
                this.closeModal();
                await this.loadRooms(); // Refresh room statuses
            } else {
                this.showToast(result.error, 'error');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Confirm Booking';
            }
        } catch (error) {
            console.error('Error submitting booking:', error);
            this.showToast('Failed to create booking', 'error');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Confirm Booking';
        }
    }

    /**
     * Render My Bookings view
     */
    async renderMyBookingsView() {
        const user = authService.getCurrentUser();
        if (!user) return;

        const content = document.querySelector('.my-bookings-content');
        if (!content) return;

        content.innerHTML = '<div class="loading-container"><div class="loading-spinner"></div><p>Loading your bookings...</p></div>';

        try {
            const result = await bookingsService.getUserBookings(user.uid);

            if (result.success) {
                this.userBookings = result.bookings;

                // Separate upcoming and past bookings
                const today = new Date().toISOString().split('T')[0];
                const upcoming = this.userBookings.filter(b => b.date >= today);
                const past = this.userBookings.filter(b => b.date < today);

                content.innerHTML = `
                    <div class="my-bookings-sections">
                        <section class="my-bookings-section">
                            <h2 class="section-title">Upcoming Bookings (${upcoming.length})</h2>
                            ${upcoming.length > 0 ? `
                                <div class="bookings-list">
                                    ${upcoming.map(booking => this.renderBookingCard(booking)).join('')}
                                </div>
                            ` : `
                                <div class="empty-state-small">
                                    <p>You have no upcoming bookings.</p>
                                    <button class="btn btn-primary" onclick="window.bookingsViewInstance.switchView('browse')">
                                        Browse Rooms
                                    </button>
                                </div>
                            `}
                        </section>

                        ${past.length > 0 ? `
                            <section class="my-bookings-section">
                                <h2 class="section-title">Past Bookings (${past.length})</h2>
                                <div class="bookings-list">
                                    ${past.map(booking => this.renderBookingCard(booking, true)).join('')}
                                </div>
                            </section>
                        ` : ''}
                    </div>
                `;
            } else {
                content.innerHTML = '<div class="error-state"><p>Failed to load your bookings</p></div>';
            }
        } catch (error) {console.error('Error loading user bookings:', error);
        content.innerHTML = '<div class="error-state"><p>An error occurred</p></div>';
    }
}

/**
 * Render single booking card
 */
renderBookingCard(booking, isPast = false) {
    return `
        <div class="booking-card ${isPast ? 'past' : ''}">
            <div class="booking-header">
                <h3>${this.escapeHtml(booking.roomName)}</h3>
                ${!isPast ? '<span class="booking-status">Confirmed</span>' : '<span class="booking-status past-status">Completed</span>'}
            </div>
            <div class="booking-details">
                <div class="booking-detail-item">
                    <span class="detail-icon">📅</span>
                    <span>${bookingsService.formatDate(booking.date)}</span>
                </div>
                <div class="booking-detail-item">
                    <span class="detail-icon">⏰</span>
                    <span>${bookingsService.formatTime(booking.startTime)} - ${bookingsService.formatTime(booking.endTime)}</span>
                </div>
                <div class="booking-detail-item">
                    <span class="detail-icon">📝</span>
                    <span>${this.escapeHtml(booking.purpose)}</span>
                </div>
            </div>
            ${!isPast ? `
                <div class="booking-actions">
                    <button class="btn btn-secondary btn-sm" onclick="window.bookingsViewInstance.cancelBooking('${booking.id}')">
                        Cancel Booking
                    </button>
                </div>
            ` : ''}
        </div>
    `;
}

/**
 * Cancel a booking
 */
async cancelBooking(bookingId) {
    if (!confirm('Are you sure you want to cancel this booking?')) {
        return;
    }

    const user = authService.getCurrentUser();
    if (!user) return;

    try {
        const result = await bookingsService.cancelBooking(bookingId, user.uid);

        if (result.success) {
            this.showToast('Booking cancelled successfully', 'info');
            await this.renderMyBookingsView();
            await this.loadRooms(); // Refresh room availability
        } else {
            this.showToast(result.error, 'error');
        }
    } catch (error) {
        console.error('Error cancelling booking:', error);
        this.showToast('Failed to cancel booking', 'error');
    }
}

/**
 * Switch between views
 */
switchView(view) {
    this.currentView = view;

    // Update tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.view === view);
    });

    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    if (view === 'browse') {
        document.getElementById('browseView').classList.add('active');
    } else if (view === 'my-bookings') {
        document.getElementById('myBookingsView').classList.add('active');
        this.renderMyBookingsView();
    }
}

/**
 * Close modal
 */
closeModal() {
    document.getElementById('bookingModal').classList.add('hidden');
    document.body.style.overflow = '';
}

/**
 * Attach Event Listeners
 */
attachEventListeners() {
    // Search
    const searchInput = document.getElementById('roomSearch');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(this.searchDebounceTimer);
            this.searchDebounceTimer = setTimeout(() => {
                this.filters.search = e.target.value.toLowerCase();
                this.applyFilters();
            }, 300);
        });
    }

    // Date filter
    document.getElementById('dateFilter')?.addEventListener('change', async (e) => {
        this.filters.date = e.target.value;
        await this.updateRoomStatuses();
        this.renderRooms();
    });

    // Type filter
    document.getElementById('typeFilter')?.addEventListener('change', (e) => {
        this.filters.type = e.target.value;
        this.applyFilters();
    });

    // Clear filters
    document.getElementById('clearFiltersBtn')?.addEventListener('click', () => {
        document.getElementById('roomSearch').value = '';
        document.getElementById('typeFilter').value = 'all';
        this.filters.search = '';
        this.filters.type = 'all';
        this.applyFilters();
    });

    // Tab buttons
    document.getElementById('browseTab')?.addEventListener('click', () => this.switchView('browse'));
    document.getElementById('myBookingsTab')?.addEventListener('click', () => this.switchView('my-bookings'));

    // Modal close
    document.getElementById('modalClose')?.addEventListener('click', () => this.closeModal());
    document.getElementById('modalOverlay')?.addEventListener('click', () => this.closeModal());

    // Keyboard shortcut
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            this.closeModal();
        }
    });
}

/**
 * Apply filters
 */
applyFilters() {
    this.filteredRooms = this.rooms.filter(room => {
        const matchesType = this.filters.type === 'all' || room.type === this.filters.type;
        const matchesSearch = room.name.toLowerCase().includes(this.filters.search) || 
                              room.description.toLowerCase().includes(this.filters.search);
        return matchesType && matchesSearch;
    });
    this.renderRooms();
}

/**
 * Helper methods
 */
escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

formatDateShort(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

showError(message) {
    const grid = document.getElementById('bookingsGrid');
    if (grid) {
        grid.innerHTML = `
            <div class="error-state">
                <div class="error-icon">⚠️</div>
                <h3>Oops! Something went wrong</h3>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="location.reload()">Retry</button>
            </div>
        `;
    }
}

showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 100);
    
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

destroy() {
    window.bookingsViewInstance = null;
}
}