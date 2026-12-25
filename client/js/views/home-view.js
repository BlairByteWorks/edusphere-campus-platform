/* ===========================
   PUBLIC UNIVERSITY MARKETING HOMEPAGE (#home)
   Savannah Valley University — Powered by EduSphere
   Strictly public showcase (zero sign-in-only links like clubs, bookings, finance, or IDs).
   Clubs, lab/room bookings, academics, transcripts, and fee statements live inside #portal
   once a student is admitted and issued @svu.ac.ke credentials.
   =========================== */

import authService from '../services/auth-service.js';
import catalogService from '../services/catalog-service.js';
import campusConfigService from '../config/campus-config.js';
import { renderBrandMark } from '../components/navigation.js';
import {
    getUpcomingSemesters,
    printAllSchoolsFeeStructure,
    printAcademicCalendar
} from '../utils/document-printer.js';
import { escapeHtml, showToast } from '../utils/ui-utils.js';
import { icon } from '../utils/icons.js';

function formatKES(amount) {
    return `KES ${Math.round(Number(amount) || 0).toLocaleString('en-KE')}`;
}

const SCHOOL_ICONS = {
    sst: 'globe',
    sbe: 'wallet',
    shss: 'bookOpen',
    snhs: 'activity',
    seas: 'layers'
};

class HomeView {
    constructor() {
        this.heroTimer = null;
        this.currentSlide = 0;
        this.isDestroyed = false;
        this.schools = [];
        this.majors = [];
        this.feeStructures = [];
        this.academicCalendar = null;
        this.totalCoursesCount = 500;
        this.activeSchoolId = '';
    }

    render() {
        const campus = campusConfigService.get();
        const campusLabel = campus.campusName || 'Savannah Valley University';
        const contacts = campus.contacts || {};
        const itSupport = contacts.itSupport || {};
        const upcomingSemesters = getUpcomingSemesters(new Date(), 3);
        const nextIntake = upcomingSemesters[0];

        const quickPillars = [
            {
                iconName: 'graduationCap',
                title: 'Admissions & Apply',
                desc: 'Online application & offer letters',
                link: 'apply'
            },
            {
                iconName: 'layers',
                title: '5 Schools & Majors',
                desc: '50-course curricula & fee sheets',
                link: 'programs'
            },
            {
                iconName: 'fileText',
                title: 'All 500+ Courses',
                desc: 'Printable PDF & CSV catalog',
                link: 'courses'
            },
            {
                iconName: 'award',
                title: 'Athletics & Campus Life',
                desc: 'Basketball, football, rugby & more',
                scroll: 'athletics'
            }
        ];

        const admissionSteps = [
            {
                num: '01',
                title: 'Submit Online Application',
                desc: 'Complete the online application with your academic records and passport photograph.'
            },
            {
                num: '02',
                title: 'Admissions Review',
                desc: 'Our Registrar reviews your application and notifies successful applicants by email.'
            },
            {
                num: '03',
                title: 'Portal & Enrollment',
                desc: 'Admitted students receive portal access to complete clearance, register for courses, and begin classes.'
            }
        ];

        const campusFacilities = [
            {
                tag: 'Main Library',
                meta: 'Open Daily · 8 AM – 10 PM',
                plaque: 'SAVANNAH VALLEY UNIVERSITY · MAIN LIBRARY',
                title: 'Savannah Valley University Library',
                summary: 'A sunlit multi-level research commons featuring quiet reading halls, global e-journals, digital archives, and collaborative study suites.',
                image: 'assets/images/svu-library-branded.jpg',
                alt: 'Savannah Valley University Library exterior with architectural signage'
            },
            {
                tag: 'Campus & Architecture',
                meta: 'Nairobi, Kenya',
                plaque: 'SAVANNAH VALLEY UNIVERSITY · MAIN CAMPUS',
                title: 'Modern Lecture Halls & Quadrangle',
                summary: 'Purpose-built academic complexes capped at 45 students per class for direct mentorship, interactive seminars, and clash-free timetables.',
                image: 'assets/images/svu-campus-gate.jpg',
                alt: 'Grand main entrance gate of Savannah Valley University'
            },
            {
                tag: 'Research & Innovation',
                meta: '5 Dedicated Schools',
                plaque: 'SVU STEM & CLINICAL RESEARCH LABS',
                title: 'STEM, Computing & Clinical Laboratories',
                summary: 'Hands-on robotics, software engineering, power electronics, and nursing simulation labs equipped for real-world East African careers.',
                image: 'assets/images/svu-science-lab.jpg',
                alt: 'African university students collaborating in a modern SVU science and innovation laboratory'
            }
        ];

        const athleticsShowcase = [
            {
                sport: 'Football',
                team: 'SVU Stadium Pitch',
                highlight: "Dean's Cup · Inter-University League",
                title: 'Varsity Football (Soccer) Programme',
                summary: "Lush manicured campus pitch hosting inter-school Dean's Cup derbies, university league fixtures, and evening fitness clinics.",
                image: 'assets/images/svu-football.jpg?v=2',
                alt: 'African university student-athletes playing varsity football in SVU navy and gold uniforms on the campus stadium pitch'
            },
            {
                sport: 'Basketball',
                team: 'SVU Lions Court',
                highlight: 'National University League',
                title: 'Varsity Basketball Championship Squads',
                summary: "Men's and women's competitive teams training daily on our sunlit outdoor courts and competing across national university leagues.",
                image: 'assets/images/svu-basketball.jpg?v=2',
                alt: 'African university men and women student-athletes playing varsity basketball in SVU navy and gold uniforms on the outdoor campus court'
            },
            {
                sport: 'Rugby 7s & 15s',
                team: 'SVU Rugby Grounds',
                highlight: 'Kenya University 7s Circuit',
                title: 'Competitive University Rugby',
                summary: 'High-energy sevens and fifteens rugby programmes emphasizing discipline, teamwork, athletic conditioning, and sportsmanship.',
                image: 'assets/images/svu-rugby.jpg?v=2',
                alt: 'African university student-athletes playing varsity rugby 7s in SVU navy and gold striped jerseys on the campus pitch'
            }
        ];

        const lifeHighlights = [
            {
                iconName: 'calendar',
                title: 'Three-Trimester Academic Year',
                desc: 'Accelerate your degree across Fall (Sep–Dec), Spring (Jan–Apr), and Summer (May–Aug) with structured breaks and national holidays.'
            },
            {
                iconName: 'globe',
                title: 'Global & Industry Linkages',
                desc: 'Annual Innovation Symposium, Career Fair, attachment placements, and research partnerships across East Africa.'
            },
            {
                iconName: 'award',
                title: 'Leadership & Vibrant Campus',
                desc: 'Annual Cultural Week, Matriculation Ceremony, Inter-School Sports Festival, and community outreach initiatives.'
            },
            {
                iconName: 'shield',
                title: 'Safe, Inclusive & Connected',
                desc: '24/7 campus security, student wellness clinic, high-speed campus Wi-Fi, and dedicated faculty advising from Week 1.'
            }
        ];

        return `
            <div class="es-home-page">
                <!-- FULL-BLEED 5-IMAGE BRANDED HERO -->
                <section class="es-hero-banner" aria-labelledby="hero-title">
                    <div class="es-hero-slides" id="heroSlides">
                        <img src="assets/images/svu-campus-gate.jpg" alt="Main entrance gate of Savannah Valley University" class="es-hero-slide active" loading="eager">
                        <img src="assets/images/svu-library-branded.jpg" alt="Savannah Valley University Library glass atrium" class="es-hero-slide" loading="eager">
                        <img src="assets/images/hero-campus.jpg" alt="Sunlit modern academic quad at Savannah Valley University" class="es-hero-slide" loading="eager">
                        <img src="assets/images/svu-football.jpg?v=2" alt="Varsity football match on the Savannah Valley University stadium pitch" class="es-hero-slide" loading="eager">
                        <img src="assets/images/hero-student-life.jpg" alt="Outdoor amphitheater and student plaza at Savannah Valley University" class="es-hero-slide" loading="eager">
                    </div>

                    <div class="es-hero-scrim" aria-hidden="true"></div>
                    <div class="es-hero-bottom-fade" aria-hidden="true"></div>

                    <div class="es-hero-overlay">
                        <span class="es-eyebrow">
                            <span class="es-eyebrow-dot" aria-hidden="true"></span>
                            ${escapeHtml(campusLabel)} &middot; ${escapeHtml(nextIntake ? `${nextIntake.shortTerm} Admissions Open` : 'Admissions Open')}
                        </span>

                        <h1 id="hero-title" class="es-hero-title">
                            Advancing Knowledge,<br><span class="es-hero-accent">Empowering Futures.</span>
                        </h1>

                        <p class="es-hero-subtitle">
                            An accredited, vibrant East African university uniting academic rigor, modern laboratories, competitive athletics, and ethical leadership.
                        </p>

                        <div class="es-hero-actions">
                            <a href="#apply" class="btn es-btn-amber es-btn-lg">Apply for Admission ${icon('arrowRight', 17)}</a>
                            <a href="#programs" class="btn es-btn-hero-glass es-btn-lg">Explore Schools &amp; Fees</a>
                        </div>
                        <p class="es-hero-welcome" style="margin-top:0.2rem;">
                            Already admitted? <a href="#portal" style="color:#fde68a;font-weight:700;text-decoration:underline;">Sign in to Student Portal &rarr;</a>
                        </p>

                        <!-- Public Program & Course Finder -->
                        <form class="es-hero-search-form" id="heroCourseSearchForm" role="search" aria-label="Search degrees and courses">
                            <span class="es-hero-search-icon" aria-hidden="true">${icon('search', 18)}</span>
                            <input
                                type="search"
                                id="heroCourseSearchInput"
                                class="es-hero-search-input"
                                placeholder="Find a degree or course (e.g. Nursing, Computer Technology, Finance)..."
                                autocomplete="off">
                            <button type="submit" class="es-hero-search-btn">Find Course</button>
                        </form>
                    </div>

                    <div class="es-hero-progress" id="heroProgress" role="tablist" aria-label="Campus showcase slides">
                        <button type="button" class="es-progress-track is-active" data-slide="0" role="tab" aria-selected="true" aria-label="Campus view 1"><span class="es-progress-fill"></span></button>
                        <button type="button" class="es-progress-track" data-slide="1" role="tab" aria-selected="false" aria-label="Campus view 2"><span class="es-progress-fill"></span></button>
                        <button type="button" class="es-progress-track" data-slide="2" role="tab" aria-selected="false" aria-label="Campus view 3"><span class="es-progress-fill"></span></button>
                        <button type="button" class="es-progress-track" data-slide="3" role="tab" aria-selected="false" aria-label="Campus view 4"><span class="es-progress-fill"></span></button>
                        <button type="button" class="es-progress-track" data-slide="4" role="tab" aria-selected="false" aria-label="Campus view 5"><span class="es-progress-fill"></span></button>
                    </div>
                </section>

                <!-- FLOATING 4-PILLAR PUBLIC GATEWAY -->
                <section class="es-metrics-section" aria-label="Quick university access">
                    <div class="es-pillar-bar">
                        ${quickPillars.map((p) => `
                            <article class="es-pillar-item" ${p.link ? `data-link="${p.link}"` : `data-scroll="${p.scroll}"`} tabindex="0" role="button">
                                <span class="es-pillar-icon">${icon(p.iconName, 20)}</span>
                                <div class="es-pillar-copy">
                                    <span class="es-pillar-title">${escapeHtml(p.title)}</span>
                                    <span class="es-pillar-desc">${escapeHtml(p.desc)}</span>
                                </div>
                            </article>
                        `).join('')}
                    </div>
                </section>

                <!-- INTERACTIVE 5-SCHOOL EXPLORER -->
                <section class="es-section" aria-labelledby="schools-explorer-title">
                    <div class="es-section-header">
                        <span class="es-section-kicker">Academic Excellence</span>
                        <h2 id="schools-explorer-title" class="es-section-title">Explore Our 5 Academic Schools</h2>
                        <p class="es-section-subtitle">Every undergraduate major comprises 50 structured courses (3 units each, 5 courses per semester) designed for industry mastery.</p>
                    </div>

                    <div id="homeSchoolsExplorer">
                        <div class="portal-card" style="text-align:center;padding:2rem;">
                            <p class="portal-subtitle">Loading schools, majors, and official fee schedules...</p>
                        </div>
                    </div>
                </section>

                <!-- UNIVERSITY BY THE NUMBERS -->
                <section class="es-impact-section" aria-label="University key figures">
                    <div class="es-impact-band">
                        <div class="es-impact-grid">
                            <div class="es-impact-item">
                                <strong class="es-impact-val" id="impactSchoolsVal">5</strong>
                                <span class="es-impact-label">Academic Schools</span>
                            </div>
                            <div class="es-impact-item">
                                <strong class="es-impact-val" id="impactCoursesVal">500+</strong>
                                <span class="es-impact-label">Accredited Courses</span>
                            </div>
                            <div class="es-impact-item">
                                <strong class="es-impact-val">Max 45</strong>
                                <span class="es-impact-label">Students Per Class</span>
                            </div>
                            <div class="es-impact-item">
                                <strong class="es-impact-val">3 Intakes</strong>
                                <span class="es-impact-label">Spring &middot; Summer &middot; Fall</span>
                            </div>
                            <div class="es-impact-item">
                                <strong class="es-impact-val">4.0 GPA</strong>
                                <span class="es-impact-label">International Scale</span>
                            </div>
                        </div>
                    </div>
                </section>

                <!-- BRANDED CAMPUS FACILITIES & LEARNING SPACES -->
                <section class="es-section" id="campus-life" aria-labelledby="campus-life-title">
                    <div class="es-section-header">
                        <span class="es-section-kicker">Campus &amp; Facilities</span>
                        <h2 id="campus-life-title" class="es-section-title">A Campus Built for Discovery</h2>
                        <p class="es-section-subtitle">Tour our flagship library, sunlit lecture complexes, and modern science and clinical laboratories.</p>
                    </div>

                    <div class="es-spotlight-grid">
                        ${campusFacilities.map((item) => `
                            <article class="es-spotlight-card">
                                <div class="es-spotlight-media">
                                    <img src="${item.image}" alt="${escapeHtml(item.alt)}" loading="lazy">
                                    ${item.plaque ? `
                                        <div class="es-campus-plaque" aria-hidden="true">
                                            <img src="assets/images/svu-seal.svg" alt="" class="es-campus-plaque-seal">
                                            <span>${escapeHtml(item.plaque)}</span>
                                        </div>
                                    ` : ''}
                                </div>
                                <div class="es-spotlight-body">
                                    <div class="es-news-meta">
                                        <span class="es-news-cat">${escapeHtml(item.tag)}</span>
                                        <span class="es-news-date">${escapeHtml(item.meta)}</span>
                                    </div>
                                    <h3 class="es-spotlight-title">${escapeHtml(item.title)}</h3>
                                    <p class="es-spotlight-desc">${escapeHtml(item.summary)}</p>
                                </div>
                            </article>
                        `).join('')}
                    </div>
                </section>

                <!-- ACTIVE VARSITY ATHLETICS: BASKETBALL, FOOTBALL & RUGBY -->
                <section class="es-section" id="athletics" aria-labelledby="athletics-title">
                    <div class="es-section-header">
                        <span class="es-section-kicker">Athletics &amp; Student Spirit</span>
                        <h2 id="athletics-title" class="es-section-title">Active, Competitive &amp; Thriving Sports Culture</h2>
                        <p class="es-section-subtitle">Championship varsity athletics across basketball, football, and rugby — building resilience, camaraderie, and school pride.</p>
                    </div>

                    <div class="es-athletics-bento">
                        ${athleticsShowcase.map((item, idx) => `
                            <article class="es-ath-tile ${idx === 0 ? 'is-featured' : ''}">
                                <img src="${item.image}" alt="${escapeHtml(item.alt)}" loading="lazy">
                                <div class="es-ath-scrim" aria-hidden="true"></div>
                                <div class="es-ath-top">
                                    <span class="es-ath-sport-pill">${escapeHtml(item.sport)}</span>
                                    <span class="es-ath-venue-chip">${icon('mapPin', 12)} ${escapeHtml(item.team)}</span>
                                </div>
                                <div class="es-ath-content">
                                    <span class="es-ath-kicker">${escapeHtml(item.highlight)}</span>
                                    <h3 class="es-ath-title">${escapeHtml(item.title)}</h3>
                                    <p class="es-ath-desc">${escapeHtml(item.summary)}</p>
                                </div>
                            </article>
                        `).join('')}
                    </div>

                    <div class="es-admitted-note">
                        ${icon('users', 18)}
                        <span><strong>Student Clubs, Societies &amp; Lab Reservations:</strong> Over 35 active student clubs, leadership societies, and library/lab room bookings are unlocked exclusively inside the <strong>Student Portal</strong> once you are admitted.</span>
                        <a href="#apply" class="btn btn-primary btn-sm">Apply to Join SVU</a>
                    </div>
                </section>

                <!-- ADMISSIONS PATHWAY & LIVE 3-SEMESTER CALENDAR + PUBLIC DOWNLOADS -->
                <section class="es-section" aria-labelledby="admissions-title">
                    <div class="es-section-header">
                        <span class="es-section-kicker">Admissions &amp; Calendar</span>
                        <h2 id="admissions-title" class="es-section-title">Your Path to Savannah Valley University</h2>
                        <p class="es-section-subtitle">Three annual intakes, official stamped offer letters, and downloadable prospectus documents.</p>
                    </div>

                    <div class="es-admissions-grid">
                        <div class="es-calendar-card">
                            <div class="es-calendar-head">
                                <h3>${icon('calendar', 18)} Upcoming Academic Calendar</h3>
                                <span class="es-calendar-tag">3-Semester Year</span>
                            </div>
                            <div class="es-calendar-list">
                                ${upcomingSemesters.map((sem, idx) => `
                                    <article class="es-calendar-item ${idx === 0 ? 'is-next' : ''}">
                                        <div class="es-cal-top">
                                            <strong>${escapeHtml(sem.intakeLabel)}</strong>
                                            ${idx === 0 ? '<span class="es-cal-badge">Open Now</span>' : '<span class="es-cal-badge is-upcoming">Upcoming</span>'}
                                        </div>
                                        <div class="es-cal-dates">
                                            <span>Reporting: <strong>${escapeHtml(sem.reportingDate)}</strong></span>
                                            <span>Registration Deadline: <strong>${escapeHtml(sem.registrationDeadline)}</strong></span>
                                        </div>
                                    </article>
                                `).join('')}
                            </div>
                            <div class="es-calendar-actions">
                                <a href="#apply" class="btn es-btn-amber">Start Application ${icon('arrowRight', 15)}</a>
                                <button type="button" class="btn btn-secondary btn-sm" id="homeAllFeesPdfBtn" disabled>${icon('wallet', 14)} Fee Structure (PDF)</button>
                                <button type="button" class="btn btn-secondary btn-sm" id="homeCalPdfBtn" disabled>${icon('calendar', 14)} Year Calendar (PDF)</button>
                            </div>
                        </div>

                        <div class="es-steps-card">
                            <h3>${icon('check', 18)} How Admissions Work</h3>
                            <ol class="es-step-list">
                                ${admissionSteps.map((step) => `
                                    <li class="es-step-item">
                                        <span class="es-step-num">${step.num}</span>
                                        <div>
                                            <strong>${escapeHtml(step.title)}</strong>
                                            <p>${escapeHtml(step.desc)}</p>
                                        </div>
                                    </li>
                                `).join('')}
                            </ol>
                        </div>
                    </div>
                </section>

                <!-- WHY SAVANNAH VALLEY UNIVERSITY (PUBLIC HIGHLIGHTS) -->
                <section class="es-section" aria-labelledby="why-svu-title">
                    <div class="es-section-header">
                        <span class="es-section-kicker">Why Choose SVU</span>
                        <h2 id="why-svu-title" class="es-section-title">Designed to Prepare Global Graduates</h2>
                        <p class="es-section-subtitle">Discover the academic structure, campus support, and student traditions that define Savannah Valley University.</p>
                    </div>

                    <div class="es-ecosystem-grid es-ecosystem-grid-4">
                        ${lifeHighlights.map((item) => `
                            <article class="es-eco-card" style="cursor:default;">
                                <div class="es-eco-top">
                                    <span class="es-eco-icon es-eco-icon-live">${icon(item.iconName, 22)}</span>
                                </div>
                                <h3 class="es-eco-title">${escapeHtml(item.title)}</h3>
                                <p class="es-eco-desc">${escapeHtml(item.desc)}</p>
                            </article>
                        `).join('')}
                    </div>
                </section>

                <!-- BOTTOM PUBLIC CTA BANNER -->
                <section class="es-cta-section" aria-label="Begin your application">
                    <div class="es-cta-banner">
                        <div class="es-cta-copy">
                            <h2 class="es-cta-title">Ready to join Savannah Valley University?</h2>
                            <p class="es-cta-desc">
                                Explore our 5 schools, download the complete 500+ course catalog, or submit your ${escapeHtml(nextIntake ? nextIntake.shortTerm : '')} application online today.
                            </p>
                        </div>
                        <div class="es-cta-actions">
                            <a href="#apply" class="btn es-btn-amber es-btn-lg">Apply Now ${icon('arrowRight', 16)}</a>
                            <a href="#programs" class="btn es-btn-outline-light es-btn-lg">Schools &amp; Fees</a>
                        </div>
                    </div>
                </section>

                <!-- CLEAN 4-COLUMN EDGE-TO-EDGE PUBLIC FOOTER -->
                <footer class="footer" role="contentinfo">
                    <div class="footer-inner">
                        <div class="footer-grid">
                            <div class="footer-col">
                                <h3 class="footer-brand">
                                    ${renderBrandMark('footer')}
                                    <span class="logo-wordmark">
                                        <span class="logo-text">${escapeHtml(campusLabel)}</span>
                                        <span class="logo-university">Nairobi, Kenya</span>
                                    </span>
                                </h3>
                                <p class="footer-text">
                                    Committed to academic rigor, ethical leadership, championship athletics, and innovation across East Africa. Three-trimester calendar: Fall (Sep–Dec), Spring (Jan–Apr), and Summer (May–Aug).
                                </p>
                            </div>

                            <div class="footer-col">
                                <h3 class="footer-heading">Academics &amp; Admissions</h3>
                                <nav aria-label="Academics and Admissions links">
                                    <ul class="footer-links" role="list">
                                        <li><a href="#programs" class="footer-link">5 Schools &amp; Majors</a></li>
                                        <li><a href="#courses" class="footer-link">All Courses Offered</a></li>
                                        <li><a href="#apply" class="footer-link">Apply Online</a></li>
                                        <li><a href="#programs" class="footer-link">Tuition &amp; Fee Schedules</a></li>
                                    </ul>
                                </nav>
                            </div>

                            <div class="footer-col">
                                <h3 class="footer-heading">Campus Experience</h3>
                                <nav aria-label="Campus Experience links">
                                    <ul class="footer-links" role="list">
                                        <li><a href="#home" class="footer-link" data-home-scroll="campus-life">Library &amp; Laboratories</a></li>
                                        <li><a href="#home" class="footer-link" data-home-scroll="athletics">Basketball, Football &amp; Rugby</a></li>
                                        <li><a href="#portal" class="footer-link">Admitted Student Portal</a></li>
                                        <li><a href="#portal" class="footer-link">Faculty &amp; Staff Login</a></li>
                                    </ul>
                                </nav>
                            </div>

                            <div class="footer-col">
                                <h3 class="footer-heading">Admissions &amp; Finance Desk</h3>
                                <ul class="footer-contact-list" role="list">
                                    <li class="footer-contact-item">
                                        ${icon('clock', 16)}
                                        <span>${escapeHtml(campus.libraryHours || 'Monday – Sunday, 8:00 AM – 10:00 PM')}</span>
                                    </li>
                                    <li class="footer-contact-item">
                                        ${icon('mail', 16)}
                                        <a href="mailto:registrar@svu.ac.ke">registrar@svu.ac.ke</a>
                                    </li>
                                    <li class="footer-contact-item">
                                        ${icon('wallet', 16)}
                                        <a href="mailto:finance@svu.ac.ke">finance@svu.ac.ke</a>
                                    </li>
                                    <li class="footer-contact-item">
                                        ${icon('phone', 16)}
                                        <a href="tel:${escapeHtml(itSupport.phone || '')}">${escapeHtml(itSupport.phone || '+254 700 100 300')}</a>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        <div class="footer-bottom">
                            <p class="footer-copyright">
                                <span>&copy; ${new Date().getFullYear()} ${escapeHtml(campusLabel)}. All rights reserved.</span>
                            </p>
                            <span class="powered-by-edusphere">Powered by <strong>EduSphere</strong></span>
                            <span class="footer-status-pill">
                                <span class="footer-status-dot" aria-hidden="true"></span>
                                ${authService.isDemoMode() ? 'Demo Environment' : 'Admissions Open · 2026/2027'}
                            </span>
                        </div>
                    </div>
                </footer>
            </div>
        `;
    }

    init() {
        this.isDestroyed = false;
        this.startHeroSlideshow();
        this.loadPublicData();
    }

    async loadPublicData() {
        const host = document.getElementById('homeSchoolsExplorer');
        try {
            const [res, calOriRes] = await Promise.all([
                catalogService.getPublicCatalog(),
                catalogService.getCalendarAndOrientation().catch(() => null)
            ]);
            if (this.isDestroyed) return;

            this.schools = res.schools || [];
            this.majors = res.majors || [];
            this.feeStructures = res.feeStructures || [];
            this.totalCoursesCount = this.majors.reduce((sum, m) => sum + (m.courseCount ?? (m.courses || []).length), 0);

            if (calOriRes?.success) {
                this.academicCalendar = calOriRes.calendar || null;
            }

            if (this.feeStructures.length) document.getElementById('homeAllFeesPdfBtn')?.removeAttribute('disabled');
            if (this.academicCalendar) document.getElementById('homeCalPdfBtn')?.removeAttribute('disabled');

            if (!this.activeSchoolId && this.schools.length > 0) {
                this.activeSchoolId = this.schools[0].id;
            }

            const schoolsVal = document.getElementById('impactSchoolsVal');
            const coursesVal = document.getElementById('impactCoursesVal');
            if (schoolsVal && this.schools.length) schoolsVal.textContent = String(this.schools.length);
            if (coursesVal && this.totalCoursesCount) coursesVal.textContent = `${this.totalCoursesCount}`;

            if (host) this.renderSchoolsExplorer();
        } catch {
            if (this.isDestroyed) return;
            const liveHost = document.getElementById('homeSchoolsExplorer');
            if (liveHost) {
                liveHost.innerHTML = `
                    <div class="portal-card" style="text-align:center;padding:2rem;">
                        <p class="portal-subtitle">Explore our 5 academic schools, 50-course degree majors, and official fee schedules.</p>
                        <div style="margin-top:0.85rem;display:flex;justify-content:center;gap:0.75rem;flex-wrap:wrap;">
                            <a href="#programs" class="btn btn-primary">Explore Programs &amp; Fees</a>
                            <a href="#courses" class="btn btn-secondary">All Courses Sheet</a>
                        </div>
                    </div>
                `;
            }
        }
    }

    renderSchoolsExplorer() {
        const host = document.getElementById('homeSchoolsExplorer');
        if (!host || !this.schools.length) return;

        const school = this.schools.find((s) => s.id === this.activeSchoolId) || this.schools[0];
        this.activeSchoolId = school.id;
        const schoolMajors = school.majors || this.majors.filter((m) => m.schoolId === school.id);
        const fee = school.feeStructure || this.feeStructures.find(
            (f) => f.scope === 'school' && (f.schoolId === school.id || f.school === school.name)
        ) || null;

        host.innerHTML = `
            <div class="es-schools-shell">
                <div class="es-school-tabs" role="tablist" aria-label="Academic Schools">
                    ${this.schools.map((s) => {
                        const count = (s.majors || this.majors.filter((m) => m.schoolId === s.id)).length;
                        const active = s.id === school.id;
                        return `
                            <button
                                type="button"
                                class="es-school-tab ${active ? 'is-active' : ''}"
                                data-home-school="${escapeHtml(s.id)}"
                                role="tab"
                                aria-selected="${String(active)}">
                                <span class="es-school-tab-icon">${icon(SCHOOL_ICONS[s.id] || 'layers', 18)}</span>
                                <span class="es-school-tab-text">
                                    <strong>${escapeHtml(s.code)}</strong>
                                    <small>${count} Major${count === 1 ? '' : 's'}</small>
                                </span>
                            </button>
                        `;
                    }).join('')}
                </div>

                <div class="es-school-panel" role="tabpanel">
                    <div class="es-school-panel-top">
                        <div>
                            <span class="es-school-badge">${escapeHtml(school.code)} &middot; ${schoolMajors.length} Published Major${schoolMajors.length === 1 ? '' : 's'}</span>
                            <h3 class="es-school-name">${escapeHtml(school.name)}</h3>
                            <p class="es-school-desc">${escapeHtml(school.description || '')}</p>
                            <div class="es-school-dean">${icon('user', 14)} Dean: <strong>${escapeHtml(school.dean || 'Office of the Dean')}</strong></div>
                        </div>

                        <div class="es-school-fee-box ${fee ? '' : 'is-pending'}">
                            ${fee ? `
                                <span>Official Fee Schedule</span>
                                <strong>${escapeHtml(formatKES(fee.totalPerSemester))}<small>/sem</small></strong>
                                <small>${fee.ratePerUnit ? `${escapeHtml(formatKES(fee.ratePerUnit))} / unit &middot; ` : ''}15 units + levies</small>
                            ` : `
                                <span>School Fee Schedule</span>
                                <strong style="font-size:0.98rem;">Available via Finance</strong>
                                <small>Set per credit unit &amp; published to #programs</small>
                            `}
                        </div>
                    </div>

                    <div class="es-school-majors-grid">
                        ${schoolMajors.map((m) => `
                            <a href="#programs" class="es-school-major-card">
                                <div class="es-major-card-head">
                                    <span class="es-major-code">${escapeHtml(m.code)}</span>
                                    <span class="es-major-units">${escapeHtml(String(m.courseCount ?? (m.courses || []).length))} Courses &middot; ${escapeHtml(String(m.totalUnits ?? 150))} Units</span>
                                </div>
                                <h4>${escapeHtml(m.name)}</h4>
                                <p>${escapeHtml(m.description || 'Structured 10-semester undergraduate programme.')}</p>
                            </a>
                        `).join('') || '<p class="portal-subtitle">No majors published yet.</p>'}
                    </div>

                    <div class="es-school-panel-actions">
                        <a href="#programs" class="btn btn-primary btn-sm">${icon('graduationCap', 15)} View Full Prospectus</a>
                        <a href="#courses?schoolId=${encodeURIComponent(school.id)}" class="btn btn-secondary btn-sm">${icon('bookOpen', 15)} Browse ${escapeHtml(school.code)} Courses</a>
                        <button type="button" class="btn btn-secondary btn-sm" id="homeExportSchoolCsv">${icon('download', 15)} Export ${escapeHtml(school.code)} CSV</button>
                    </div>
                </div>
            </div>
        `;

        host.querySelectorAll('[data-home-school]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.activeSchoolId = btn.dataset.homeSchool;
                this.renderSchoolsExplorer();
            });
        });

        document.getElementById('homeExportSchoolCsv')?.addEventListener('click', async () => {
            try {
                await catalogService.downloadCoursesCsv({ schoolId: school.id });
                showToast(`${school.code} courses sheet CSV downloaded.`, 'success');
            } catch (err) {
                showToast(err.message || 'Could not download CSV.', 'error');
            }
        });
    }

    goToSlide(index) {
        const slides = document.querySelectorAll('#heroSlides .es-hero-slide');
        const tracks = document.querySelectorAll('#heroProgress .es-progress-track');
        if (!slides.length) return;

        this.currentSlide = ((index % slides.length) + slides.length) % slides.length;

        slides.forEach((slide, i) => {
            slide.classList.toggle('active', i === this.currentSlide);
        });

        tracks.forEach((track, i) => {
            const fill = track.querySelector('.es-progress-fill');
            track.classList.remove('is-active');
            track.setAttribute('aria-selected', String(i === this.currentSlide));
            if (i === this.currentSlide) {
                if (fill) void fill.offsetWidth;
                track.classList.add('is-active');
            }
        });
    }

    startHeroSlideshow() {
        const SLIDE_DURATION_MS = 15000;
        if (this.heroTimer) {
            clearInterval(this.heroTimer);
            this.heroTimer = null;
        }
        const slides = document.querySelectorAll('#heroSlides .es-hero-slide');
        if (slides.length < 2) return;

        this.goToSlide(0);
        this.heroTimer = setInterval(() => {
            this.goToSlide(this.currentSlide + 1);
        }, SLIDE_DURATION_MS);

        document.querySelectorAll('#heroProgress .es-progress-track').forEach((track) => {
            track.addEventListener('click', () => {
                const targetIndex = parseInt(track.dataset.slide, 10);
                if (!Number.isNaN(targetIndex)) {
                    this.goToSlide(targetIndex);
                    if (this.heroTimer) clearInterval(this.heroTimer);
                    this.heroTimer = setInterval(() => {
                        this.goToSlide(this.currentSlide + 1);
                    }, SLIDE_DURATION_MS);
                }
            });
        });
    }

    attachEventListeners() {
        document.getElementById('heroCourseSearchForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const q = document.getElementById('heroCourseSearchInput')?.value.trim() || '';
            window.location.hash = q ? `#courses?q=${encodeURIComponent(q)}` : '#courses';
        });

        document.getElementById('homeAllFeesPdfBtn')?.addEventListener('click', () => {
            if (this.feeStructures.length) {
                printAllSchoolsFeeStructure({ feeStructures: this.feeStructures, schools: this.schools });
            }
        });
        document.getElementById('homeCalPdfBtn')?.addEventListener('click', () => {
            if (this.academicCalendar) printAcademicCalendar(this.academicCalendar);
        });

        document.querySelectorAll('[data-home-scroll]').forEach((el) => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                const target = document.getElementById(el.dataset.homeScroll);
                if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });

        document.querySelectorAll('.es-pillar-item').forEach((card) => {
            const link = card.dataset.link;
            const scrollId = card.dataset.scroll;
            const go = () => {
                if (link) window.location.hash = `#${link}`;
                else if (scrollId) document.getElementById(scrollId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            };
            card.addEventListener('click', go);
            card.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    go();
                }
            });
        });
    }

    destroy() {
        this.isDestroyed = true;
        if (this.heroTimer) {
            clearInterval(this.heroTimer);
            this.heroTimer = null;
        }
    }
}

export default HomeView;
