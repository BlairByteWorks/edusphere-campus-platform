/* ===========================
   COMING SOON / PHASE PREVIEW VIEW
   EduSphere - Smart Campus Platform
   =========================== */

import { escapeHtml } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';

const MODULE_META = {
    profile: {
        iconName: 'idCard',
        title: 'Digital Campus Profile & ID',
        phase: 'Phase 2',
        description: 'Your unified EduSphere identity card with QR check-in, role details, department info, and personal notifications center.',
        features: [
            'Digital Student / Staff ID card with scannable QR code',
            'Editable department, student ID, and year of study',
            'Unified Notifications Center across events, clubs & bookings',
            'Saved campus preferences and quick shortcuts'
        ]
    },
    academics: {
        iconName: 'bookOpen',
        title: 'Academics Hub',
        phase: 'Phase 3',
        description: 'Stay ahead of your semester with a personal class timetable, GPA & grade calculator, deadline tracker, and shared resource library.',
        features: [
            'Weekly visual class timetable builder',
            'Interactive GPA / CGPA & weighted grade calculator',
            'Assignment & exam deadline tracker with reminders',
            'Course notes & past papers shared library'
        ]
    },
    marketplace: {
        iconName: 'shoppingBag',
        title: 'Marketplace & Lost-and-Found',
        phase: 'Phase 4',
        description: 'A trusted campus-only board to buy, sell, or trade textbooks and essentials — plus a live Lost & Found tracker.',
        features: [
            'Textbooks, electronics & dorm essentials listings',
            'Category filters, price tags, and seller contact links',
            'Lost & Found board with Found/Claimed/Resolved workflow',
            'Report and manage your own active listings'
        ]
    },
    community: {
        iconName: 'megaphone',
        title: 'Campus Feed, Announcements & Polls',
        phase: 'Phase 4',
        description: 'Official campus notices, pinned alerts, emergency banners, and interactive student polls in one real-time stream.',
        features: [
            'Official pinned announcements and exam updates',
            'Department & club broadcast updates',
            'Live campus polls and quick student voting',
            'Emergency notice banner integration'
        ]
    },
    services: {
        iconName: 'bus',
        title: 'Dining, Transit & Campus Directory',
        phase: 'Phase 5',
        description: 'Everything around campus at a glance: daily cafeteria menus, shuttle schedules, and a building directory linked to Room Bookings.',
        features: [
            'Daily dining hall & café menus with dietary tags',
            'Campus shuttle / bus timetable & route stops',
            'Interactive campus buildings directory',
            'Direct jump links into Room Bookings'
        ]
    },
    admin: {
        iconName: 'shield',
        title: 'Campus Admin Console',
        phase: 'Phase 2 & 5',
        description: 'Configure your university branding, manage rooms, oversee users and roles, moderate listings, and publish official announcements.',
        features: [
            'University branding & contact editor',
            'Create, edit & delete bookable rooms',
            'User role management (Student / Club Admin / Faculty / Admin)',
            'Support ticket queue & event approval controls'
        ]
    }
};

export function createComingSoonView(moduleKey) {
    const meta = MODULE_META[moduleKey] || {
        iconName: 'sparkles',
        title: 'Upcoming EduSphere Module',
        phase: 'Coming Soon',
        description: 'This module is part of the EduSphere roadmap and will be built right on top of this modular architecture.',
        features: []
    };

    return class ComingSoonView {
        render() {
            const featureList = meta.features.length
                ? `<ul class="coming-soon-features">
                        ${meta.features.map((f) => `<li><span class="check-icon">${icon('check', 16)}</span> ${escapeHtml(f)}</li>`).join('')}
                   </ul>`
                : '';

            return `
                <section class="container coming-soon-section">
                    <div class="coming-soon-card">
                        <span class="phase-badge">${escapeHtml(meta.phase)}</span>
                        <div class="coming-soon-icon" style="color: var(--color-primary); display:flex; justify-content:center;">${icon(meta.iconName, 48)}</div>
                        <h1 class="coming-soon-title">${escapeHtml(meta.title)}</h1>
                        <p class="coming-soon-description">${escapeHtml(meta.description)}</p>
                        ${featureList}
                        <div class="coming-soon-actions">
                            <a href="#home" class="btn btn-primary">← Back to Home</a>
                            <a href="#events" class="btn btn-secondary">Explore Live Modules</a>
                        </div>
                    </div>
                </section>
            `;
        }
    };
}

export default createComingSoonView;
