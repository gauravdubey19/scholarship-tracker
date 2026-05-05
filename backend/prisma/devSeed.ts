import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
    console.log('Starting dev seed...');

    // 1. Ensure Admin exists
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
    console.log(`Admin user created/verified: ${admin.email}`);

    // 2. Create 20 Demo Students  (SC:5, OBC:6, General:7, ST:2)
    const defaultPassword = await bcrypt.hash('student123', 10);

    const studentsData = [
        // SC (5)
        { name: 'Arjun Kumar',     email: 'arjun@test.com',     password: defaultPassword, role: 'USER', community: 'SC' },
        { name: 'Priya Pandian',   email: 'priya@test.com',     password: defaultPassword, role: 'USER', community: 'SC' },
        { name: 'Suresh Babu',     email: 'suresh@test.com',    password: defaultPassword, role: 'USER', community: 'SC' },
        { name: 'Lalitha Devi',    email: 'lalitha@test.com',   password: defaultPassword, role: 'USER', community: 'SC' },
        { name: 'Ramesh Raj',      email: 'ramesh@test.com',    password: defaultPassword, role: 'USER', community: 'SC' },
        // OBC (6)
        { name: 'Meena Lakshmi',   email: 'meena@test.com',     password: defaultPassword, role: 'USER', community: 'OBC' },
        { name: 'Kavitha Reddy',   email: 'kavitha@test.com',   password: defaultPassword, role: 'USER', community: 'OBC' },
        { name: 'Santosh Yadav',   email: 'santosh@test.com',   password: defaultPassword, role: 'USER', community: 'OBC' },
        { name: 'Pooja Verma',     email: 'pooja@test.com',     password: defaultPassword, role: 'USER', community: 'OBC' },
        { name: 'Mahesh Kumar',    email: 'mahesh@test.com',    password: defaultPassword, role: 'USER', community: 'OBC' },
        { name: 'Sunita Patel',    email: 'sunita@test.com',    password: defaultPassword, role: 'USER', community: 'OBC' },
        // General (7)
        { name: 'Rahul Sharma',    email: 'rahul@test.com',     password: defaultPassword, role: 'USER', community: 'General' },
        { name: 'Anjali Singh',    email: 'anjali@test.com',    password: defaultPassword, role: 'USER', community: 'General' },
        { name: 'Vikram Patel',    email: 'vikram@test.com',    password: defaultPassword, role: 'USER', community: 'General' },
        { name: 'Neha Gupta',      email: 'neha@test.com',      password: defaultPassword, role: 'USER', community: 'General' },
        { name: 'Aditya Joshi',    email: 'aditya@test.com',    password: defaultPassword, role: 'USER', community: 'General' },
        { name: 'Siddharth Rao',   email: 'siddharth@test.com', password: defaultPassword, role: 'USER', community: 'General' },
        { name: 'Deepika Nair',    email: 'deepika@test.com',   password: defaultPassword, role: 'USER', community: 'General' },
        // ST (2)
        { name: 'Bimal Oraon',     email: 'bimal@test.com',     password: defaultPassword, role: 'USER', community: 'ST' },
        { name: 'Asha Tribal',     email: 'asha@test.com',      password: defaultPassword, role: 'USER', community: 'ST' },
    ];

    const students: Record<string, any> = {};
    for (const data of studentsData) {
        const { community: _c, ...createData } = data as any; // community is on Application, not User
        const s = await prisma.user.upsert({
            where: { email: data.email },
            update: {},
            create: createData
        });
        students[s.name] = { ...s, community: data.community };
    }
    console.log(`Created ${studentsData.length} demo students.`);

    // 3. Get Scholarships
    const scholarships = await prisma.scholarship.findMany({ take: 10 });
    if (scholarships.length < 1) {
        console.log('No scholarships found. Run main seed script first.');
        return;
    }

    // Dummy PDF Base64
    const dummyPdf = 'data:application/pdf;base64,JVBERi0xLjcKCjEgMCBvYmogICUgZW50cnkgcG9pbnQKPDwKICAvVHlwZSAvQ2F0YWxvZwogIC9QYWdlcyAyIDAgUgo+PgplbmRvYmoKCjIgMCBvYmoKPDwKICAvVHlwZSAvUGFnZXMKICAvTWVkaWFCb3ggWyAwIDAgMjAwIDIwMCBdCiAgL0NvdW50IDEKICAvS2lkcyBbIDMgMCBSIF0KPj4KZW5kb2JqCgozIDAgb2JqCjw8CiAgL1R5cGUgL1BhZ2UKICAvUGFyZW50IDIgMCBSCiAgL1Jlc291cmNlcyA8PAogICAgL0ZvbnQgPDwKICAgICAgL0YxIDQgMCBSCiAgICA+PgogID4+CiAgL0NvbnRlbnRzIDUgMCBSCj4+CmVuZG9iagoKNCAwIG9iago8PAogIC9UeXBlIC9Gb250CiAgL1N1YnR5cGUgL1R5cGUxCiAgL0Jhc2VGb250IC9UaW1lcy1Sb21hbgo+PgplbmRvYmoKCjUgMCBvYmoKPDwKICAvTGVuZ3RoIDQ0Cj4+CnN0cmVhbQpCVAo3MCA1MCBURC9GMSAxMiBUZgooSGVsbG8sIHdvcmxkISkgVGoKRVQKZW5kc3RyZWFtCmVuZG9iagoKeHJlZgowIDYKMDAwMDAwMDAwMCA2NTUzNSBmIAowMDAwMDAwMDEwIDAwMDAwIG4gCjAwMDAwMDAwNzkgMDAwMDAgbiAKMDAwMDAwMDE3MyAwMDAwMCBuIAowMDAwMDAwMzAxIDAwMDAwIG4gCjAwMDAwMDAzOTYgMDAwMDAgbiAKdHJhaWxlcgo8PAogIC9TaXplIDYKICAvUm9vdCAxIDAgUgo+PgpzdGFydHhyZWYKNDkyCiUlRU9GCg==';

    // Status rotation for realistic data spread
    const STATUSES = [
        { status: 'fund_transferred',     fund_status: 'transferred', docsVerified: true  },
        { status: 'bank_verification',    fund_status: null,           docsVerified: true  },
        { status: 'shortlisting',         fund_status: null,           docsVerified: true  },
        { status: 'document_verification',fund_status: null,           docsVerified: false },
        { status: 'submitted',            fund_status: null,           docsVerified: false },
        { status: 'rejected',             fund_status: null,           docsVerified: false },
    ];

    const TRACKING_STAGES = ['submitted', 'document_verification', 'shortlisting', 'bank_verification', 'fund_transferred'];

    const studentList = Object.values(students);
    let appIndex = 0;
    for (const student of studentList) {
        const statusConfig = STATUSES[appIndex % STATUSES.length];
        const scholarship = scholarships[appIndex % scholarships.length];
        const daysAgo = 10 + (appIndex * 3); // stagger submissions

        const app = await prisma.application.upsert({
            where: {
                user_id_scholarship_id: {
                    user_id: student.id,
                    scholarship_id: scholarship.id
                }
            },
            update: {
                status: statusConfig.status,
                fund_status: statusConfig.fund_status,
                transfer_date: statusConfig.status === 'fund_transferred' ? new Date() : null,
                transaction_reference: statusConfig.status === 'fund_transferred' ? `REF${100000 + appIndex}` : null,
                community: student.community,
            },
            create: {
                user_id: student.id,
                scholarship_id: scholarship.id,
                status: statusConfig.status,
                fund_status: statusConfig.fund_status,
                transfer_date: statusConfig.status === 'fund_transferred' ? new Date() : null,
                transaction_reference: statusConfig.status === 'fund_transferred' ? `REF${100000 + appIndex}` : null,
                community: student.community,
                applied_date: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
            }
        });

        // Seed Documents
        const reqDocs: string[] = scholarship.required_documents ? JSON.parse(scholarship.required_documents) : ['Aadhaar Card', 'Income Certificate'];
        for (const docType of reqDocs) {
            await prisma.document.upsert({
                where: { application_id_document_type: { application_id: app.id, document_type: docType } },
                update: {},
                create: {
                    user_id: student.id,
                    scholarship_id: scholarship.id,
                    application_id: app.id,
                    document_type: docType,
                    file_url: dummyPdf,
                    status: statusConfig.docsVerified ? 'verified' : 'pending_verification',
                    verified_by_admin: statusConfig.docsVerified,
                }
            });
        }

        // Seed ApplicationTracking history
        const currentStageIdx = TRACKING_STAGES.indexOf(statusConfig.status);
        const stagesCompleted = currentStageIdx === -1 ? 0 : currentStageIdx;
        for (let si = 0; si <= stagesCompleted; si++) {
            const stageName = TRACKING_STAGES[si];
            const stageStatus = si < stagesCompleted ? 'completed' : (statusConfig.status === 'rejected' ? 'rejected' : 'in_progress');
            const stageDate = new Date(Date.now() - (daysAgo - si * 2) * 24 * 60 * 60 * 1000);
            const trackingNote = si < stagesCompleted
                ? `${stageName.replace(/_/g, ' ')} completed successfully.`
                : si === stagesCompleted && statusConfig.status === 'fund_transferred'
                    ? `Funds of ₹${scholarship.amount?.toLocaleString() ?? '—'} transferred. Transaction: REF${100000 + appIndex}`
                    : null;

            await prisma.applicationTracking.create({
                data: {
                    application_id: app.id,
                    student_id: student.id,
                    scholarship_id: scholarship.id,
                    stage_name: stageName,
                    stage_status: stageStatus,
                    admin_notes: trackingNote,
                    update_timestamp: stageDate,
                    updated_by: admin.id,
                }
            }).catch(() => { /* skip duplicate tracking entries on re-seed */ });
        }

        // Calendar event for submission
        await prisma.calendarEvent.create({
            data: {
                type: 'application',
                title: `Applied: ${scholarship.title}`,
                date: app.applied_date || new Date(),
                user_id: student.id,
            }
        }).catch(() => {});

        if (statusConfig.status === 'fund_transferred') {
            await prisma.calendarEvent.create({
                data: {
                    type: 'fund_transfer',
                    title: `Funds Received: ${scholarship.title}`,
                    date: new Date(),
                    user_id: student.id,
                }
            }).catch(() => {});
        }

        console.log(`  [${appIndex + 1}/20] ${student.name} (${student.community}) → ${scholarship.title} [${statusConfig.status}]`);
        appIndex++;
    }

    console.log('\nDev seed completed successfully! 20 students seeded.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
