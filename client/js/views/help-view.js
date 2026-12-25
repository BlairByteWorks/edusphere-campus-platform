/* ===========================
   HELP VIEW (Knowledge Base + Express Support Ticketing)
   Savannah Valley University — Powered by EduSphere
   =========================== */

import campusConfigService from '../config/campus-config.js';
import authService from '../services/auth-service.js';
import helpdeskService from '../services/helpdesk-service.js';
import { escapeHtml, showToast } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';

function formatStatusLabel(status) {
    return String(status || 'open').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

class HelpView {
    constructor() {
        this.searchTerm = '';
        this.campus = campusConfigService.get();
        this.faqs = this.buildFaqs(this.campus);
        this.tickets = [];
        this.isDestroyed = false;
    }

    buildFaqs(campus) {
        const portalName = escapeHtml(campus.portalName || 'Student Portal');
        const portalUrl = escapeHtml(campus.portalUrl || 'https://portal.svu.ac');
        const wifiSsid = escapeHtml(campus.wifiSsid || 'SVU-Campus-WiFi');
        const libraryHours = escapeHtml(campus.libraryHours || 'Monday – Sunday, 8:00 AM – 10:00 PM');
        const itPhone = escapeHtml(campus.contacts?.itSupport?.phone || '+254 700 100 200');
        const itEmail = escapeHtml(campus.contacts?.itSupport?.email || 'itsupport@svu.ac.ke');

        return [
            {
                id: 1,
                category: 'Academic',
                question: 'How do I register for next semester classes?',
                answer: `Open the <strong>Academics Hub</strong> from the top navigation bar to browse courses, check for timetable clashes, register, and download your official PDF/CSV datasheet.`
            },
            {
                id: 2,
                category: 'IT Support',
                question: 'How do I reset my campus email password?',
                answer: `Contact IT Support at <a href="tel:${itPhone}">${itPhone}</a> or email <a href="mailto:${itEmail}">${itEmail}</a>, submit a support ticket below, or visit <a href="${portalUrl}" target="_blank" rel="noopener noreferrer">${portalUrl}</a>.`
            },
            {
                id: 3,
                category: 'Facilities',
                question: 'What are the library opening hours?',
                answer: `The campus library is open <strong>${libraryHours}</strong>. Extended hours may apply during midterm and final exam periods.`
            },
            {
                id: 4,
                category: 'Financial',
                question: 'Where can I view my tuition balance (KES)?',
                answer: `You can view live KES invoices, pending and verified receipts, and download your official Fee Statement under the <strong>Finance</strong> section of the ${portalName}.`
            },
            {
                id: 5,
                category: 'IT Support',
                question: 'How do I connect to Campus Wi-Fi?',
                answer: `Select the wireless network named <strong>"${wifiSsid}"</strong> and sign in using your campus ID and standard account password.`
            },
            {
                id: 6,
                category: 'Clubs',
                question: 'How can I join or start a student club?',
                answer: 'Open <strong>Student Clubs</strong> under Explore to browse active organizations, send a join request, or register a new society.'
            },
            {
                id: 7,
                category: 'Facilities',
                question: 'How do I book a study room or lab space?',
                answer: 'Navigate to <strong>Room Bookings</strong> under Explore, choose a space and date, pick an open time slot, and confirm your reservation instantly.'
            }
        ];
    }

    /**
     * Render the Help Page
     */
    render() {
        const { itSupport, registrar, safety } = this.campus.contacts;
        const user = authService.getCurrentUser();

        return `
            <div class="help-container">
                <section class="help-search-section">
                    <h1 class="help-search-title">How can we help you?</h1>
                    <p class="help-search-subtitle">
                        Search ${escapeHtml(this.campus.campusName || 'Savannah Valley University')} guides, submit a support ticket, or reach a desk below
                    </p>

                    <div class="help-search-box">
                        <span class="help-search-icon" aria-hidden="true">${icon('search', 18)}</span>
                        <input
                            type="text"
                            id="helpSearch"
                            class="help-search-input"
                            placeholder="Search for issues (e.g. 'password', 'library', 'wifi', 'fees')..."
                            aria-label="Search help topics">
                    </div>
                </section>

                <section class="contact-grid">
                    <div class="contact-card">
                        <span class="contact-icon contact-icon-svg" aria-hidden="true">${icon('layers', 28)}</span>
                        <h3 class="contact-title">${escapeHtml(itSupport.title)}</h3>
                        <p class="contact-desc">${escapeHtml(itSupport.desc)}</p>
                        <a href="tel:${escapeHtml(itSupport.phone)}" class="contact-link">${escapeHtml(itSupport.phone)}</a>
                        <br>
                        <a href="mailto:${escapeHtml(itSupport.email)}" class="contact-link">${escapeHtml(itSupport.email)}</a>
                    </div>

                    <div class="contact-card">
                        <span class="contact-icon contact-icon-svg" aria-hidden="true">${icon('graduationCap', 28)}</span>
                        <h3 class="contact-title">${escapeHtml(registrar.title)}</h3>
                        <p class="contact-desc">${escapeHtml(registrar.desc)}</p>
                        <a href="tel:${escapeHtml(registrar.phone)}" class="contact-link">${escapeHtml(registrar.phone)}</a>
                        <br>
                        <a href="mailto:${escapeHtml(registrar.email)}" class="contact-link">${escapeHtml(registrar.email)}</a>
                    </div>

                    <div class="contact-card">
                        <span class="contact-icon contact-icon-svg" aria-hidden="true">${icon('shield', 28)}</span>
                        <h3 class="contact-title">${escapeHtml(safety.title)}</h3>
                        <p class="contact-desc">${escapeHtml(safety.desc)}</p>
                        <a href="tel:${escapeHtml(safety.phone)}" class="contact-link">${escapeHtml(safety.phone)}</a>
                        <p class="contact-desc" style="margin-top: 10px; font-size: 0.9em;">
                            ${escapeHtml(safety.emergencyNote || '')}
                        </p>
                    </div>
                </section>

                <!-- EXPRESS-BACKED SUPPORT TICKETING -->
                <section class="ticket-section" aria-labelledby="ticketSectionTitle">
                    <div class="section-header">
                        <h2 id="ticketSectionTitle">Campus Support Tickets</h2>
                        <p class="portal-subtitle">Submit requests directly to IT Support, the Registrar, or Student Finance and track replies live.</p>
                    </div>

                    ${user ? `
                        <div class="ticket-grid">
                            <div class="portal-card">
                                <h3 class="card-title">Submit a New Ticket</h3>
                                <form id="newTicketForm" class="admin-form-grid" style="margin-top:0.85rem;">
                                    <div class="form-group">
                                        <label class="form-label" for="tktCategory">Department</label>
                                        <select id="tktCategory" class="form-input">
                                            <option value="IT Support">IT Support</option>
                                            <option value="Registrar & Grades">Registrar &amp; Grades</option>
                                            <option value="Finance & KES Fees">Finance &amp; KES Fees</option>
                                            <option value="Facilities & Rooms">Facilities &amp; Rooms</option>
                                            <option value="Student Life">Student Life &amp; Clubs</option>
                                        </select>
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label" for="tktPriority">Priority</label>
                                        <select id="tktPriority" class="form-input">
                                            <option value="low">Low</option>
                                            <option value="normal" selected>Normal</option>
                                            <option value="high">High</option>
                                            <option value="urgent">Urgent</option>
                                        </select>
                                    </div>
                                    <div class="form-group admin-col-span-2">
                                        <label class="form-label" for="tktSubject">Subject</label>
                                        <input id="tktSubject" class="form-input" type="text" required minlength="3" placeholder="e.g. Unable to verify M-Pesa fee receipt">
                                    </div>
                                    <div class="form-group admin-col-span-2">
                                        <label class="form-label" for="tktDescription">Description</label>
                                        <textarea id="tktDescription" class="form-input" rows="4" required minlength="5" placeholder="Include relevant course codes, receipt references, or details..."></textarea>
                                    </div>
                                    <div class="admin-col-span-2">
                                        <button type="submit" class="btn btn-primary" id="submitTicketBtn" style="width:100%;justify-content:center;">
                                            ${icon('messageCircle', 16)} Submit Support Ticket
                                        </button>
                                    </div>
                                </form>
                            </div>

                            <div class="portal-card">
                                <div class="card-head">
                                    <div>
                                        <h3 class="card-title">My Support Tickets</h3>
                                        <p class="card-subtitle">Real-time status &amp; threaded replies</p>
                                    </div>
                                </div>
                                <div id="myTicketsContainer" class="ticket-list">
                                    <p class="portal-subtitle">Loading your tickets...</p>
                                </div>
                            </div>
                        </div>
                    ` : `
                        <div class="portal-card ticket-guest-card">
                            <div>
                                <h3>Need personalized help?</h3>
                                <p class="portal-subtitle">Sign in with your Savannah Valley University account to submit support tickets and track live replies from staff.</p>
                            </div>
                            <a href="#login" class="btn btn-primary">${icon('user', 16)} Sign In to Submit Ticket</a>
                        </div>
                    `}
                </section>

                <section class="faq-section">
                    <div class="section-header">
                        <h2>Frequently Asked Questions</h2>
                    </div>
                    <div id="faqList" class="faq-list"></div>
                </section>
            </div>
        `;
    }

    init() {
        this.isDestroyed = false;
        this.renderFAQs();
        window.helpViewInstance = this;

        if (authService.isAuthenticated()) {
            this.loadMyTickets();
        }
    }

    async loadMyTickets() {
        const container = document.getElementById('myTicketsContainer');
        if (!container) return;

        try {
            const res = await helpdeskService.getTickets('mine');
            if (this.isDestroyed) return;
            this.tickets = res.tickets || [];
            this.renderMyTickets();
        } catch (error) {
            if (this.isDestroyed) return;
            container.innerHTML = `<p class="portal-subtitle">Could not load tickets: ${escapeHtml(error.message || 'Server unreachable')}</p>`;
        }
    }

    renderMyTickets() {
        const container = document.getElementById('myTicketsContainer');
        if (!container) return;

        if (this.tickets.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>You have no support tickets yet. Submit one on the left anytime you need help.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.tickets.map((t) => `
            <article class="ticket-card">
                <div class="ticket-card-top">
                    <div>
                        <div class="ticket-meta-row">
                            <span class="ticket-no">${escapeHtml(t.ticketNo)}</span>
                            <span class="ticket-cat">${escapeHtml(t.category)}</span>
                            <span class="ticket-priority-${escapeHtml(t.priority)}">${escapeHtml(formatStatusLabel(t.priority))}</span>
                        </div>
                        <h4 class="ticket-subject">${escapeHtml(t.subject)}</h4>
                    </div>
                    <span class="ticket-status-${escapeHtml(t.status)}">${escapeHtml(formatStatusLabel(t.status))}</span>
                </div>
                <p class="ticket-desc">${escapeHtml(t.description)}</p>
                ${(t.replies || []).length ? `
                    <div class="ticket-thread">
                        ${t.replies.map((r) => `
                            <div class="ticket-reply ${r.authorRole === 'admin' || r.authorRole === 'faculty' ? 'is-staff' : ''}">
                                <div class="ticket-reply-head">
                                    <strong>${escapeHtml(r.authorName)}</strong>
                                    <span>${escapeHtml(formatStatusLabel(r.authorRole))} &middot; ${escapeHtml((r.createdAt || '').slice(0, 10))}</span>
                                </div>
                                <p>${escapeHtml(r.message)}</p>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
                ${t.status !== 'closed' ? `
                    <form class="ticket-reply-form" data-reply-form="${escapeHtml(t.id)}">
                        <input class="form-input" type="text" placeholder="Add a follow-up reply..." required>
                        <button type="submit" class="btn btn-secondary btn-sm">Reply</button>
                    </form>
                ` : ''}
            </article>
        `).join('');

        container.querySelectorAll('[data-reply-form]').forEach((form) => {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const input = form.querySelector('input');
                const message = input?.value.trim();
                if (!message) return;
                try {
                    await helpdeskService.replyTicket(form.dataset.replyForm, message, authService.getRole() || 'student');
                    showToast('Reply added to ticket', 'success');
                    await this.loadMyTickets();
                } catch (err) {
                    showToast(err.message || 'Could not post reply', 'error');
                }
            });
        });
    }

    renderFAQs() {
        const container = document.getElementById('faqList');
        if (!container) return;

        const term = this.searchTerm.toLowerCase();
        const filtered = this.faqs.filter((faq) => {
            return (
                faq.question.toLowerCase().includes(term) ||
                faq.answer.toLowerCase().includes(term) ||
                faq.category.toLowerCase().includes(term)
            );
        });

        if (filtered.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No results found</h3>
                    <p>Try searching for a different keyword or submit a support ticket above.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filtered
            .map(
                (faq) => `
                <div class="faq-item" id="faq-${faq.id}">
                    <button class="faq-question" type="button" onclick="window.helpViewInstance.toggleAccordion(${faq.id})">
                        <span>
                            <span class="badge" style="margin-right: 10px; background: var(--color-surface-hover); color: var(--color-text-secondary);">${escapeHtml(faq.category)}</span>
                            ${escapeHtml(faq.question)}
                        </span>
                        <span class="faq-toggle">+</span>
                    </button>
                    <div class="faq-answer">
                        <div class="faq-answer-content">${faq.answer}</div>
                    </div>
                </div>
            `
            )
            .join('');
    }

    toggleAccordion(id) {
        const item = document.getElementById(`faq-${id}`);
        if (item) {
            document.querySelectorAll('.faq-item').forEach((el) => {
                if (el.id !== `faq-${id}`) el.classList.remove('active');
            });
            item.classList.toggle('active');
        }
    }

    attachEventListeners() {
        const searchInput = document.getElementById('helpSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchTerm = e.target.value.trim();
                this.renderFAQs();
            });
        }

        document.getElementById('newTicketForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('submitTicketBtn');
            if (btn) btn.disabled = true;

            const payload = {
                category: document.getElementById('tktCategory').value,
                priority: document.getElementById('tktPriority').value,
                subject: document.getElementById('tktSubject').value.trim(),
                description: document.getElementById('tktDescription').value.trim()
            };

            try {
                const res = await helpdeskService.createTicket(payload);
                showToast(res.message || 'Support ticket submitted', 'success');
                e.target.reset();
                await this.loadMyTickets();
            } catch (err) {
                showToast(err.message || 'Could not submit ticket', 'error');
            } finally {
                if (btn) btn.disabled = false;
            }
        });
    }

    destroy() {
        this.isDestroyed = true;
        window.helpViewInstance = null;
    }
}

export default HelpView;
