import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// 10 Real Indian Scholarships — curated data (2026 deadlines)
const SCHOLARSHIPS = [
    {
        title: 'Central Sector Scholarship Scheme',
        provider: 'Ministry of Education, Govt. of India',
        category: 'Merit Based',
        amount: 12000,
        deadline: new Date('2026-10-31'),
        education_level: 'Undergraduate',
        min_marks: 80,
        max_income: 8,
        mode: 'Online',
        application_link: 'https://scholarships.gov.in',
        source_website: 'https://scholarships.gov.in',
        eligibility_rules: 'Top students in Class 12 Board exams. Pursuing undergraduate studies. Family income below ₹8 lakh per annum.',
        required_documents: JSON.stringify([
            'Aadhaar Card', 'Class 12 Marksheet', 'Income Certificate',
            'Bank Passbook', 'Bonafide Certificate', 'Caste Certificate (if applicable)'
        ]),
        created_by_admin: true,
    },
    {
        title: 'Post-Matric Scholarship for SC Students',
        provider: 'Ministry of Social Justice & Empowerment',
        category: 'SC/ST/OBC',
        amount: 15000,
        deadline: new Date('2026-11-30'),
        education_level: 'Undergraduate',
        min_marks: 0,
        max_income: 2.5,
        mode: 'Online',
        application_link: 'https://scholarships.gov.in',
        source_website: 'https://scholarships.gov.in',
        eligibility_rules: 'SC/ST students pursuing post-matric education. Family income below ₹2.5 lakh per annum.',
        required_documents: JSON.stringify([
            'Caste Certificate', 'Aadhaar Card', 'Income Certificate',
            'Previous Marksheet', 'Bank Passbook', 'Admission Letter', 'Bonafide Certificate'
        ]),
        created_by_admin: true,
    },
    {
        title: 'Azim Premji Foundation Scholarship',
        provider: 'Azim Premji Foundation',
        category: 'Girl Student',
        amount: 30000,
        deadline: new Date('2026-09-30'),
        education_level: 'Undergraduate',
        min_marks: 60,
        max_income: 3,
        mode: 'Online',
        application_link: 'https://azimpremjiuniversity.edu.in',
        source_website: 'https://azimpremjiuniversity.edu.in',
        eligibility_rules: 'Girl students from government school background. Pursuing undergraduate or diploma courses.',
        required_documents: JSON.stringify([
            'Aadhaar Card', 'Class 10/12 Marksheet', 'Income Certificate',
            'Government School Certificate', 'Bank Passbook', 'Photo'
        ]),
        created_by_admin: true,
    },
    {
        title: 'INSPIRE Scholarship (DST)',
        provider: 'Department of Science & Technology',
        category: 'Merit Based',
        amount: 80000,
        deadline: new Date('2026-12-31'),
        education_level: 'Undergraduate',
        min_marks: 85,
        max_income: null,
        mode: 'Online',
        application_link: 'https://online-inspire.gov.in',
        source_website: 'https://online-inspire.gov.in',
        eligibility_rules: 'Top 1% in Class 12 Board. Pursuing BSc/BS/B.Stat/B.Math/Int. M.Sc./M.S. in Natural Sciences.',
        required_documents: JSON.stringify([
            'Class 12 Board Certificate & Marksheet', 'Aadhaar Card',
            'Bank Account Details', 'College Admission Letter', 'Bonafide Certificate'
        ]),
        created_by_admin: true,
    },
    {
        title: 'National Means-cum-Merit Scholarship (NMMS)',
        provider: 'Ministry of Education, Govt. of India',
        category: 'Merit Based',
        amount: 12000,
        deadline: new Date('2026-10-15'),
        education_level: 'School',
        min_marks: 55,
        max_income: 3.5,
        mode: 'Online',
        application_link: 'https://scholarships.gov.in',
        source_website: 'https://scholarships.gov.in',
        eligibility_rules: 'Class 9 students in government schools. Passed Class 8 with 55%+. Family income below ₹3.5 lakh.',
        required_documents: JSON.stringify([
            'Class 8 Marksheet', 'Aadhaar Card', 'Income Certificate', 'School Certificate', 'Bank Passbook'
        ]),
        created_by_admin: true,
    },
    {
        title: 'PM Scholarship Scheme (PMSS)',
        provider: 'Ministry of Home Affairs / Defence',
        category: 'Need Based',
        amount: 30000,
        deadline: new Date('2026-10-31'),
        education_level: 'Undergraduate',
        min_marks: 60,
        max_income: null,
        mode: 'Online',
        application_link: 'https://ksb.gov.in',
        source_website: 'https://ksb.gov.in',
        eligibility_rules: 'Wards/widows of ex-servicemen. Minimum 60% in qualifying exam. Professional degree courses.',
        required_documents: JSON.stringify([
            'Aadhaar Card', 'Ex-Serviceman Certificate / PPO', 'Class 12 Marksheet',
            'College Admission Proof', 'Bank Passbook', 'Photo'
        ]),
        created_by_admin: true,
    },
    {
        title: 'AICTE Pragati Scholarship for Girls',
        provider: 'AICTE',
        category: 'Girl Student',
        amount: 50000,
        deadline: new Date('2026-11-15'),
        education_level: 'Undergraduate',
        min_marks: 0,
        max_income: 8,
        mode: 'Online',
        application_link: 'https://www.aicte-india.org/bureaus/pgrc',
        source_website: 'https://www.aicte-india.org',
        eligibility_rules: 'Girl students pursuing Technical Education (degree/diploma). Family income below ₹8 lakh.',
        required_documents: JSON.stringify([
            'Aadhaar Card', 'Income Certificate', 'Admission Letter (AICTE-approved institute)',
            'Previous Year Marksheet', 'Bank Passbook', 'Bonafide Certificate'
        ]),
        created_by_admin: true,
    },
    {
        title: 'Sitaram Jindal Foundation Scholarship',
        provider: 'Sitaram Jindal Foundation',
        category: 'Need Based',
        amount: 24000,
        deadline: new Date('2026-09-30'),
        education_level: 'Undergraduate',
        min_marks: 50,
        max_income: 4,
        mode: 'Offline',
        application_link: 'https://www.sitaramjindalfoundation.org',
        source_website: 'https://www.sitaramjindalfoundation.org',
        eligibility_rules: 'Economically weak families. Minimum 50% in previous exam.',
        required_documents: JSON.stringify([
            'Aadhaar Card', 'Income Certificate', 'Previous Marksheet',
            'Bank Passbook', 'Bonafide Certificate', 'Photo', 'Application Form'
        ]),
        created_by_admin: true,
    },
    {
        title: 'Indira Gandhi PG Scholarship for Single Girl Child',
        provider: 'University Grants Commission (UGC)',
        category: 'Girl Student',
        amount: 36200,
        deadline: new Date('2026-10-31'),
        education_level: 'Postgraduate',
        min_marks: 55,
        max_income: null,
        mode: 'Online',
        application_link: 'https://scholarships.gov.in',
        source_website: 'https://scholarship.ugc.ac.in',
        eligibility_rules: 'Single girl child of parents. Pursuing PG studies. Below 30 years.',
        required_documents: JSON.stringify([
            'Aadhaar Card', 'Single Girl Child Affidavit (from parents)',
            'Graduation Marksheet', 'Admission Letter', 'Bank Passbook', 'Bonafide Certificate'
        ]),
        created_by_admin: true,
    },
    {
        title: 'Maulana Azad National Fellowship (MANF)',
        provider: 'Ministry of Minority Affairs',
        category: 'Minority',
        amount: 31000,
        deadline: new Date('2026-12-15'),
        education_level: 'PhD',
        min_marks: 55,
        max_income: 6,
        mode: 'Online',
        application_link: 'https://scholarships.gov.in',
        source_website: 'https://scholarships.gov.in',
        eligibility_rules: 'Minority communities (Muslim, Christian, Sikh, Buddhist, Jain) pursuing PhD. Income below ₹6 lakh.',
        required_documents: JSON.stringify([
            'Minority Community Certificate', 'Aadhaar Card', 'Income Certificate',
            'Postgraduate Degree Certificate', 'UGC-NET/JRF Score Card',
            'Bank Passbook', 'Research Admission Letter'
        ]),
        created_by_admin: true,
    },
];

async function main() {
    console.log('🌱 Upserting scholarships with 2026 deadlines...');
    let updated = 0;
    let inserted = 0;

    for (const s of SCHOLARSHIPS) {
        const existing = await prisma.scholarship.findFirst({
            where: { title: s.title, provider: s.provider }
        });
        if (existing) {
            await prisma.scholarship.update({ where: { id: existing.id }, data: { deadline: s.deadline } });
            console.log(`  🔄 Updated: ${s.title} → ${s.deadline.toISOString().substring(0, 10)}`);
            updated++;
        } else {
            await prisma.scholarship.create({ data: s });
            console.log(`  ✅ Inserted: ${s.title}`);
            inserted++;
        }
    }

    console.log(`\n✨ Done! ${inserted} inserted, ${updated} updated.`);
}

main()
    .catch(e => { console.error(e); process.exit(1); })
    .finally(() => prisma.$disconnect());
