/**
 * seed50.ts — Seeds 50 students matching the admin panel's SimStudent dataset.
 * Produces ~120 applications with realistic status + document + tracking data.
 *
 * Run:  npx ts-node prisma/seed50.ts
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// ─── Mirror of the frontend SimStudent generator ────────────────────────────
const SCHOLARSHIP_TITLES = [
    'Azim Premji Foundation Scholarship',
    'Sitaram Jindal Foundation Scholarship',
    'PM Scholarship Scheme (PMSS)',
    'Central Sector Scholarship Scheme',
    'National Means-cum-Merit Scholarship (NMMS)',
    'AICTE Pragati Scholarship for Girls',
];

const COMMUNITIES = ['General', 'OBC', 'SC', 'ST', 'EWS'];

// 50 students — ordered by community distribution (General=15, OBC=14, SC=10, ST=6, EWS=5)
const COMMUNITY_DIST = [
    ...Array(15).fill('General'),
    ...Array(14).fill('OBC'),
    ...Array(10).fill('SC'),
    ...Array(6).fill('ST'),
    ...Array(5).fill('EWS'),
];

const STUDENT_NAMES = [
    'Rahul Sharma',    'Meena Lakshmi',   'Arjun Kumar',     'Priya Singh',     'Vikram Patel',
    'Anjali Reddy',    'Suresh Nair',     'Kavita Joshi',    'Rohit Gupta',     'Deepa Menon',
    'Amit Tiwari',     'Sunita Yadav',    'Rajesh Iyer',     'Pooja Agarwal',   'Sanjay Dubey',
    'Nisha Pillai',    'Mahesh Choudhary','Rekha Devi',      'Sandeep Verma',   'Geeta Kumari',
    'Varun Khanna',    'Lakshmi Prasad',  'Anil Bose',       'Usha Sharma',     'Kiran Patil',
    'Ravi Shankar',    'Asha Nair',       'Mohan Das',       'Shruti Mishra',   'Tarun Banerjee',
    'Pallavi Roy',     'Dinesh Kumar',    'Anita Verma',     'Sachin Jain',     'Smita Ghosh',
    'Harish Mehta',    'Jyoti Srivastava','Naveen Reddy',    'Manju Tiwari',    'Sunil Pandey',
    'Rita Choudhary',  'Abhishek Singh',  'Divya Pillai',    'Pramod Gupta',    'Lalitha Bai',
    'Vivek Misra',     'Chitra Sundaram', 'Gaurav Bhatt',    'Seema Rawat',     'Manoj Thakur',
];

const COURSES = ['B.Tech CSE', 'B.Tech ECE', 'B.Sc Mathematics', 'B.Com (Hons)', 'BA Economics', 'MBBS', 'BCA', 'BE Mechanical'];
const INSTITUTIONS = ['IIT Delhi', 'NIT Trichy', 'Delhi University', 'Bangalore University', 'Anna University', 'Pune University', 'Jadavpur University', 'BITS Pilani'];

// Weighted status pool — 120 total matching SIM_METRICS distribution
const STATUS_POOL: string[] = [
    ...Array(18).fill('submitted'),
    ...Array(22).fill('document_verification'),
    ...Array(15).fill('bank_verification'),
    ...Array(10).fill('allocated'),
    ...Array(12).fill('sanctioned'),
    ...Array(35).fill('fund_transferred'),
    ...Array(8).fill('rejected'),
];
// shuffle deterministically
const shuffled = STATUS_POOL.slice().sort((a, b) => {
    const h = (s: string, n: number) => s.charCodeAt(n % s.length) + n;
    return h(a, STATUS_POOL.indexOf(a)) - h(b, STATUS_POOL.indexOf(b));
});

const PIPELINE_STAGES = ['submitted', 'document_verification', 'bank_verification', 'allocated', 'sanctioned', 'fund_transferred'];

const DOCS_ADVANCED = ['Aadhaar Card', 'Income Certificate', 'Bank Passbook', 'Marksheet', 'Bonafide Certificate', 'Caste Certificate'];
const DOCS_BASIC    = ['Aadhaar Card', 'Income Certificate', 'Bank Passbook', 'Marksheet'];

// Dummy tiny PDF (valid PDF 1.7 minimal)
const DUMMY_PDF = 'data:application/pdf;base64,JVBERi0xLjcKCjEgMCBvYmogICUgZW50cnkgcG9pbnQKPDwKICAvVHlwZSAvQ2F0YWxvZwogIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKCjIgMCBvYmoKPDwKICAvVHlwZSAvUGFnZXMKICAvTWVkaWFCb3ggWyAwIDAgMjAwIDIwMCBdCiAgL0NvdW50IDEKICAvS2lkcyBbIDMgMCBSIF0KPj4KZW5kb2JqCgozIDAgb2JqCjw8CiAgL1R5cGUgL1BhZ2UKICAvUGFyZW50IDIgMCBSCiAgL1Jlc291cmNlcyA8PAogICAgL0ZvbnQgPDwKICAgICAgL0YxIDQgMCBSCiAgICA+PgogID4+CiAgL0NvbnRlbnRzIDUgMCBSCj4+CmVuZG9iagoKNCAwIG9iago8PAogIC9UeXBlIC9Gb250CiAgL1N1YnR5cGUgL1R5cGUxCiAgL0Jhc2VGb250IC9UaW1lcy1Sb21hbgo+PgplbmRvYmoKCjUgMCBvYmoKPDwKICAvTGVuZ3RoIDQ0Cj4+CnN0cmVhbQpCVAo3MCA1MCBURC9GMSAxMiBUZgooSGVsbG8sIHdvcmxkISkgVGoKRVQKZW5kc3RyZWFtCmVuZG9iagoKeHJlZgowIDYKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDEwIDAwMDAwIG4gCjAwMDAwMDAwNzkgMDAwMDAgbiAKMDAwMDAwMDE3MyAwMDAwMCBuIAowMDAwMDAwMzAxIDAwMDAwIG4gCjAwMDAwMDAzOTYgMDAwMDAgbiAKdHJhaWxlcgo8PAogIC9TaXplIDYKICAvUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDkyCiUlRU9GCg==';

async function main() {
    console.log('🌱 seed50.ts — Seeding 50 students + 120 applications...\n');

    // ── 1. Admin user ────────────────────────────────────────────────────────
    const adminPassword = await bcrypt.hash('admin123', 10);
    const admin = await prisma.user.upsert({
        where: { email: 'admin@scholarship.com' },
        update: {},
        create: {
            name: 'System Admin',
            email: 'admin@scholarship.com',
            password: adminPassword,
            role: 'ADMIN',
        },
    });
    console.log(`  ✅ Admin: ${admin.email}`);

    // ── 2. Upsert the 6 target scholarships ─────────────────────────────────
    const scholarshipMap: Record<string, string> = {}; // title → id
    for (const title of SCHOLARSHIP_TITLES) {
        const existing = await prisma.scholarship.findFirst({ where: { title } });
        if (existing) {
            scholarshipMap[title] = existing.id;
            console.log(`  🔄 Scholarship exists: ${title}`);
        } else {
            // Create a minimal version if not yet seeded by seed.ts
            const created = await prisma.scholarship.create({
                data: {
                    title,
                    provider: 'Scholarship Provider',
                    amount: 20000,
                    deadline: new Date('2026-12-31'),
                    category: 'Merit Based',
                    education_level: 'Undergraduate',
                    mode: 'Online',
                    required_documents: JSON.stringify(DOCS_ADVANCED),
                    created_by_admin: true,
                }
            });
            scholarshipMap[title] = created.id;
            console.log(`  ✅ Created scholarship: ${title}`);
        }
    }
    const scholarshipIds = Object.values(scholarshipMap);

    // ── 3. Create 50 students ────────────────────────────────────────────────
    const defaultPassword = await bcrypt.hash('student123', 10);
    const studentRecords: { id: string; name: string; community: string; idx: number }[] = [];

    for (let i = 0; i < STUDENT_NAMES.length; i++) {
        const name = STUDENT_NAMES[i];
        const email = `${name.toLowerCase().replace(/\s+/g, '.')}.${i + 1}@student.edu`;
        const community = COMMUNITY_DIST[i];

        const user = await prisma.user.upsert({
            where: { email },
            update: {},
            create: {
                name,
                email,
                password: defaultPassword,
                role: 'USER',
                phone: `+91${9000000000 + i}`,
                college: INSTITUTIONS[i % INSTITUTIONS.length],
                degree: COURSES[i % COURSES.length],
                gpa: parseFloat((7.5 + (i % 25) * 0.1).toFixed(1)),
                country: 'India',
                field_of_study: COURSES[i % COURSES.length],
            },
        });
        studentRecords.push({ id: user.id, name, community, idx: i });
    }
    console.log(`\n  👤 ${studentRecords.length} students upserted.\n`);

    // ── 4. Create applications (~120 total) ──────────────────────────────────
    let appIndex = 0;
    let created = 0;
    let skipped = 0;

    for (const student of studentRecords) {
        const i = student.idx;
        // 3 apps for first 20 students, 2 for the rest → 20×3 + 30×2 = 120
        const schCount = i < 20 ? 3 : 2;

        for (let s = 0; s < schCount; s++) {
            const scholarshipId = scholarshipIds[(i + s) % scholarshipIds.length];
            const status = shuffled[appIndex % shuffled.length];
            const isTransferred = status === 'fund_transferred';
            const isRejected = status === 'rejected';
            const daysAgo = 5 + (appIndex * 2) % 90; // spread over 90 days

            // Docs verification logic
            const STAGE_IDX = PIPELINE_STAGES.indexOf(status);
            const docsVerified = STAGE_IDX >= 2;  // bank_verification or beyond
            const docStatus = isRejected ? 'rejected'
                : docsVerified ? 'verified'
                : STAGE_IDX === 1 ? 'pending_verification'
                : 'pending_verification';

            try {
                const app = await prisma.application.upsert({
                    where: {
                        user_id_scholarship_id: {
                            user_id: student.id,
                            scholarship_id: scholarshipId,
                        }
                    },
                    update: {
                        status,
                        fund_status: isTransferred ? 'transferred' : null,
                        transfer_date: isTransferred ? new Date() : null,
                        transaction_reference: isTransferred ? `TXN${String(appIndex).padStart(6, '0')}` : null,
                        community: student.community,
                        amount_per_year: isTransferred ? 15000 + (i * 500) : null,
                    },
                    create: {
                        user_id: student.id,
                        scholarship_id: scholarshipId,
                        status,
                        fund_status: isTransferred ? 'transferred' : null,
                        transfer_date: isTransferred ? new Date() : null,
                        transaction_reference: isTransferred ? `TXN${String(appIndex).padStart(6, '0')}` : null,
                        community: student.community,
                        applied_date: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
                        amount_per_year: isTransferred ? 15000 + (i * 500) : null,
                        claim_duration_years: isTransferred ? 1 + (i % 3) : null,
                    },
                });

                // ── Documents for this application ───────────────────────
                const reqDocs = STAGE_IDX >= 3 ? DOCS_ADVANCED : DOCS_BASIC;
                for (const docType of reqDocs) {
                    await prisma.document.upsert({
                        where: { application_id_document_type: { application_id: app.id, document_type: docType } },
                        update: { status: docStatus, verified_by_admin: docsVerified },
                        create: {
                            user_id: student.id,
                            scholarship_id: scholarshipId,
                            application_id: app.id,
                            document_type: docType,
                            file_url: DUMMY_PDF,
                            status: docStatus,
                            verified_by_admin: docsVerified,
                            admin_notes: isRejected ? 'Document rejected — resubmission required.' : null,
                        },
                    });
                }

                // ── ApplicationTracking history ──────────────────────────
                const completedUpTo = isRejected ? 0 : Math.max(0, STAGE_IDX);
                for (let si = 0; si <= completedUpTo; si++) {
                    const stageName = PIPELINE_STAGES[si];
                    const stageStatus = si < completedUpTo ? 'completed'
                        : isTransferred ? 'completed'
                        : 'in_progress';
                    const stageDate = new Date(Date.now() - (daysAgo - si * 3) * 24 * 60 * 60 * 1000);
                    const note = stageStatus === 'completed'
                        ? `${stageName.replace(/_/g, ' ')} completed successfully.`
                        : isTransferred
                            ? `Fund of ₹${(15000 + i * 500).toLocaleString()} transferred. Ref: TXN${String(appIndex).padStart(6, '0')}`
                            : null;

                    await prisma.applicationTracking.create({
                        data: {
                            application_id: app.id,
                            student_id: student.id,
                            scholarship_id: scholarshipId,
                            stage_name: stageName,
                            stage_status: stageStatus,
                            admin_notes: note,
                            update_timestamp: stageDate,
                            updated_by: admin.id,
                        },
                    }).catch(() => { /* skip duplicate on re-seed */ });
                }

                // ── Calendar events ──────────────────────────────────────
                await prisma.calendarEvent.create({
                    data: {
                        type: 'application',
                        title: `Applied: ${SCHOLARSHIP_TITLES[(i + s) % SCHOLARSHIP_TITLES.length]}`,
                        date: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
                        user_id: student.id,
                    },
                }).catch(() => {});

                if (isTransferred) {
                    await prisma.calendarEvent.create({
                        data: {
                            type: 'fund_transfer',
                            title: `Funds Received: ${SCHOLARSHIP_TITLES[(i + s) % SCHOLARSHIP_TITLES.length]}`,
                            date: new Date(),
                            user_id: student.id,
                        },
                    }).catch(() => {});
                }

                created++;
            } catch {
                skipped++;
            }

            appIndex++;
        }
    }

    console.log(`\n  📋 Applications — created: ${created}, skipped (already exist): ${skipped}`);
    console.log(`  🎯 Total applications targeted: ${appIndex}`);
    console.log('\n✅ seed50.ts complete!\n');
    console.log('  Students : 50');
    console.log('  Applications : ~120');
    console.log('  Default password : student123');
    console.log('  Email format   : firstname.lastname.<N>@student.edu\n');
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
