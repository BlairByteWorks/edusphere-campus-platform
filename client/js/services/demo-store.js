/* ===========================
   LOCAL DEMO STORE
   EduSphere - Smart Campus Platform
   =========================== */

/**
 * Lightweight localStorage-backed store used ONLY when Firebase
 * credentials have not been configured yet (Demo Mode).
 */

const PREFIX = 'edusphere_demo_';

function getFutureDate(daysFromNow) {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    return d.toISOString().split('T')[0];
}

function getSeedData() {
    const nowIso = new Date().toISOString();

    return {
        users: [
            {
                uid: 'demo-student-1',
                email: 'student@edusphere.edu',
                displayName: 'Alex Rivera',
                role: 'student',
                studentId: 'STU-2026-1042',
                department: 'Computer Science',
                yearOfStudy: 'Year 3',
                createdAt: nowIso
            },
            {
                uid: 'demo-faculty-1',
                email: 'faculty@edusphere.edu',
                displayName: 'Dr. Jordan Lee',
                role: 'faculty',
                studentId: 'FAC-1008',
                department: 'Engineering & Technology',
                yearOfStudy: 'Faculty',
                createdAt: nowIso
            },
            {
                uid: 'demo-admin-1',
                email: 'admin@edusphere.edu',
                displayName: 'Morgan Taylor',
                role: 'admin',
                studentId: 'ADM-0001',
                department: 'Campus Operations',
                yearOfStudy: 'Staff',
                createdAt: nowIso
            }
        ],
        events: [
            {
                id: 'evt-1',
                title: 'Global Innovation & Tech Summit',
                description: 'Keynotes, live demos, and networking with industry leaders, founders, and campus researchers.',
                category: 'career',
                date: getFutureDate(3),
                time: '10:00',
                location: 'Main Auditorium, Building A',
                organizer: 'Career & Innovation Office',
                capacity: 200,
                requirements: 'Bring your student ID for check-in.',
                imageUrl: '',
                socialLinks: {},
                registeredUsers: ['demo-faculty-1'],
                createdBy: 'demo-admin-1',
                createdAt: nowIso,
                updatedAt: nowIso
            },
            {
                id: 'evt-2',
                title: 'Web Engineering Hands-On Workshop',
                description: 'Build modern, accessible full-stack web apps with modular JavaScript and cloud databases.',
                category: 'workshop',
                date: getFutureDate(6),
                time: '14:00',
                location: 'Innovation Lab 204',
                organizer: 'Developers Society',
                capacity: 40,
                requirements: 'Laptop recommended.',
                imageUrl: '',
                socialLinks: {},
                registeredUsers: [],
                createdBy: 'demo-student-1',
                createdAt: nowIso,
                updatedAt: nowIso
            },
            {
                id: 'evt-3',
                title: 'Campus Cultural Showcase',
                description: 'An evening celebrating student music, art, cuisine, and traditions from around the world.',
                category: 'cultural',
                date: getFutureDate(10),
                time: '17:30',
                location: 'Central Quad Amphitheater',
                organizer: 'Student Union',
                capacity: 300,
                requirements: 'Open to all students and staff.',
                imageUrl: '',
                socialLinks: {},
                registeredUsers: ['demo-student-1'],
                createdBy: 'demo-admin-1',
                createdAt: nowIso,
                updatedAt: nowIso
            },
            {
                id: 'evt-4',
                title: 'Inter-Department Basketball Finals',
                description: 'Cheer on your department teams as they compete for the semester championship trophy.',
                category: 'sports',
                date: getFutureDate(14),
                time: '16:00',
                location: 'University Sports Complex',
                organizer: 'Athletics Department',
                capacity: 250,
                requirements: 'Free entry with campus ID.',
                imageUrl: '',
                socialLinks: {},
                registeredUsers: [],
                createdBy: 'demo-admin-1',
                createdAt: nowIso,
                updatedAt: nowIso
            }
        ],
        clubs: [
            {
                id: 'club-1',
                name: 'AI & Robotics Society',
                description: 'Weekly build nights, hackathons, and collaborative robotics and machine learning projects.',
                category: 'technology',
                meetingDay: 'Wednesday',
                meetingTime: '17:00',
                meetingLocation: 'Engineering Hall 302',
                capacity: 60,
                contactEmail: 'robotics@edusphere.edu',
                contactPhone: '',
                socialLinks: {},
                requirements: 'All majors and skill levels welcome.',
                imageUrl: '',
                createdBy: 'demo-student-1',
                createdByName: 'Alex Rivera',
                members: [
                    {
                        userId: 'demo-student-1',
                        userName: 'Alex Rivera',
                        role: 'President',
                        joinedAt: nowIso
                    }
                ],
                memberCount: 1,
                status: 'active',
                createdAt: nowIso,
                updatedAt: nowIso
            },
            {
                id: 'club-2',
                name: 'Debate & Diplomacy Union',
                description: 'Sharpen your public speaking, critical thinking, and policy debate skills in friendly tournaments.',
                category: 'academic',
                meetingDay: 'Thursday',
                meetingTime: '16:00',
                meetingLocation: 'Humanities Room 108',
                capacity: 45,
                contactEmail: 'debate@edusphere.edu',
                contactPhone: '',
                socialLinks: {},
                requirements: 'No prior experience required.',
                imageUrl: '',
                createdBy: 'demo-faculty-1',
                createdByName: 'Dr. Jordan Lee',
                members: [
                    {
                        userId: 'demo-faculty-1',
                        userName: 'Dr. Jordan Lee',
                        role: 'Advisor',
                        joinedAt: nowIso
                    }
                ],
                memberCount: 1,
                status: 'active',
                createdAt: nowIso,
                updatedAt: nowIso
            },
            {
                id: 'club-3',
                name: 'Green Campus Collective',
                description: 'Lead sustainability drives, community gardens, and climate awareness campaigns across campus.',
                category: 'volunteer',
                meetingDay: 'Tuesday',
                meetingTime: '15:30',
                meetingLocation: 'Student Center Loft',
                capacity: 80,
                contactEmail: 'green@edusphere.edu',
                contactPhone: '',
                socialLinks: {},
                requirements: 'Passion for sustainability.',
                imageUrl: '',
                createdBy: 'demo-admin-1',
                createdByName: 'Morgan Taylor',
                members: [
                    {
                        userId: 'demo-admin-1',
                        userName: 'Morgan Taylor',
                        role: 'Coordinator',
                        joinedAt: nowIso
                    }
                ],
                memberCount: 1,
                status: 'active',
                createdAt: nowIso,
                updatedAt: nowIso
            },
            {
                id: 'club-4',
                name: 'Photography & Media Guild',
                description: 'Capture campus life, learn visual storytelling, and collaborate on short films and exhibitions.',
                category: 'arts',
                meetingDay: 'Friday',
                meetingTime: '14:30',
                meetingLocation: 'Creative Arts Studio B',
                capacity: 35,
                contactEmail: 'media@edusphere.edu',
                contactPhone: '',
                socialLinks: {},
                requirements: 'Phone camera or DSLR welcome.',
                imageUrl: '',
                createdBy: 'demo-admin-1',
                createdByName: 'Morgan Taylor',
                members: [
                    {
                        userId: 'demo-admin-1',
                        userName: 'Morgan Taylor',
                        role: 'President',
                        joinedAt: nowIso
                    }
                ],
                memberCount: 1,
                status: 'active',
                createdAt: nowIso,
                updatedAt: nowIso
            }
        ],
        club_join_requests: [],
        rooms: [
            {
                id: 'room-1',
                name: 'Collaborative Study Pod A',
                capacity: 6,
                type: 'Study',
                icon: '📚',
                gradient: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
                description: 'Quiet glass-walled study room ideal for small group discussions and exam prep.',
                facilities: ['Whiteboard', 'Power Outlets', 'High-Speed Wi-Fi'],
                building: 'Central Library',
                floor: 'Floor 2'
            },
            {
                id: 'room-2',
                name: 'Collaborative Study Pod B',
                capacity: 10,
                type: 'Study',
                icon: '💡',
                gradient: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)',
                description: 'Bright collaborative room equipped for group presentations and project sprints.',
                facilities: ['Smart Display', 'Whiteboard', 'HDMI Cable'],
                building: 'Central Library',
                floor: 'Floor 3'
            },
            {
                id: 'room-3',
                name: 'Digital Innovation Lab 204',
                capacity: 24,
                type: 'Lab',
                icon: '💻',
                gradient: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
                description: 'Modern computing lab with dual-monitor workstations for coding and design workshops.',
                facilities: ['Workstations', 'Projector', 'Fast Fiber'],
                building: 'Science & Tech Wing',
                floor: 'Floor 2'
            },
            {
                id: 'room-4',
                name: 'Media & Podcast Studio',
                capacity: 4,
                type: 'Lab',
                icon: '🎙️',
                gradient: 'linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)',
                description: 'Acoustic-treated studio for recording podcasts, interviews, and video coursework.',
                facilities: ['Microphones', 'Acoustic Panels', 'Lighting Kit'],
                building: 'Creative Arts Center',
                floor: 'Floor 1'
            },
            {
                id: 'room-5',
                name: 'Seminar Hall 101',
                capacity: 60,
                type: 'Event',
                icon: '🏛️',
                gradient: 'linear-gradient(135deg, #0f766e 0%, #0d9488 100%)',
                description: 'Multi-purpose seminar hall suited for guest lectures, panels, and club general meetings.',
                facilities: ['PA System', 'Projector', 'Movable Seating'],
                building: 'Academic Block A',
                floor: 'Ground Floor'
            },
            {
                id: 'room-6',
                name: 'Student Union Conference Room',
                capacity: 18,
                type: 'Event',
                icon: '🤝',
                gradient: 'linear-gradient(135deg, #4338ca 0%, #6366f1 100%)',
                description: 'Boardroom-style space reserved for club executives, committees, and planning sessions.',
                facilities: ['Conference Screen', 'Video Camera', 'Whiteboard'],
                building: 'Student Center',
                floor: 'Floor 2'
            }
        ],
        bookings: []
    };
}

class DemoStore {
    getCollection(name) {
        const key = `${PREFIX}${name}`;
        try {
            const raw = localStorage.getItem(key);
            if (raw !== null) {
                return JSON.parse(raw);
            }
        } catch (error) {
            console.warn(`DemoStore read error for ${name}:`, error);
        }

        const seed = getSeedData();
        const initial = seed[name] ? structuredClone(seed[name]) : [];
        this.saveCollection(name, initial);
        return initial;
    }

    saveCollection(name, items) {
        const key = `${PREFIX}${name}`;
        try {
            localStorage.setItem(key, JSON.stringify(items));
        } catch (error) {
            console.error(`DemoStore write error for ${name}:`, error);
        }
    }

    generateId(prefix = 'id') {
        return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    }

    resetDemoData() {
        const seed = getSeedData();
        Object.keys(seed).forEach((name) => {
            this.saveCollection(name, seed[name]);
        });
        return true;
    }
}

export const demoStore = new DemoStore();
export default demoStore;
