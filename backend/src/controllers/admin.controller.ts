import { Response } from 'express';
import User from '../models/User.model';
import Scholarship from '../models/Scholarship.model';
import Application from '../models/Application.model';
import Document from '../models/Document.model';
import ScraperLog from '../models/ScraperLog.model';
import Notification from '../models/Notification.model';
import CalendarEvent from '../models/CalendarEvent.model';
import ApplicationTracking from '../models/ApplicationTracking.model';
import { AuthRequest } from '../middlewares/auth.middleware';

// Helper to verify admin role
const verifyAdmin = async (userId: string): Promise<boolean> => {
    const user = await User.findById(userId);
    return user?.role === 'ADMIN';
};

// ─── Dashboard Stats ───
export const getAdminStats = async (req: AuthRequest, res: Response) => {
    try {
        const [totalUsers, totalScholarships, totalApplications, pendingVerifications, allApps] = await Promise.all([
            User.countDocuments(),
            Scholarship.countDocuments(),
            Application.countDocuments(),
            Document.countDocuments({ status: 'pending_verification' }),
            Application.find().select('user_id status amount_per_year fund_status').lean()
        ]);

        // Count active users (users with at least one application)
        const userIdsWithApps = new Set(allApps.map(a => a.user_id));
        const activeUsers = userIdsWithApps.size;

        // Calculate total funds released
        const totalFundsReleased = allApps
            .filter(a => a.fund_status === 'transferred' && a.amount_per_year)
            .reduce((sum, a) => sum + (a.amount_per_year || 0), 0);

        // Group by status
        const statusCounts: Record<string, number> = {};
        allApps.forEach(app => {
            statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
        });

        res.json({
            totalUsers,
            totalScholarships,
            totalApplications,
            activeUsers,
            pendingVerifications,
            totalFundsReleased,
            applicationsByStatus: Object.entries(statusCounts).map(([status, count]) => ({ status, count }))
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching admin stats' });
    }
};

// ─── Scraper Logs ───
export const getScraperLogs = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }
        const logs = await ScraperLog.find().sort({ ran_at: -1 }).limit(10);
        res.json(logs);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching scraper logs' });
    }
};

// ─── Trigger Scholarship Scraper (Curated Import) ───
export const triggerScraper = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }

        const REAL_SCHOLARSHIPS = [
            {
                title: 'Central Sector Scholarship Scheme',
                provider: 'Ministry of Education, Govt. of India',
                category: 'Merit Based',
                amount: 12000,
                deadline: new Date('2025-10-31'),
                education_level: 'Undergraduate',
                min_marks: 80,
                max_income: 8,
                mode: 'Online',
                application_link: 'https://scholarships.gov.in',
                source_website: 'https://scholarships.gov.in',
                eligibility_rules: 'Top students in Class 12 Board exams. Family income below ₹8 lakh per annum.',
                required_documents: JSON.stringify(['Aadhaar Card', 'Class 12 Marksheet', 'Income Certificate', 'Bank Passbook', 'Bonafide Certificate']),
                created_by_admin: true,
            },
            {
                title: 'Post-Matric Scholarship for SC Students',
                provider: 'Ministry of Social Justice & Empowerment',
                category: 'SC/ST/OBC',
                amount: 15000,
                deadline: new Date('2025-11-30'),
                education_level: 'Undergraduate',
                min_marks: 0,
                max_income: 2.5,
                mode: 'Online',
                application_link: 'https://scholarships.gov.in',
                source_website: 'https://scholarships.gov.in',
                eligibility_rules: 'SC/ST students. Family income below ₹2.5 lakh. Tuition fee reimbursement + maintenance allowance.',
                required_documents: JSON.stringify(['Caste Certificate', 'Aadhaar Card', 'Income Certificate', 'Previous Marksheet', 'Bank Passbook']),
                created_by_admin: true,
            },
            {
                title: 'Azim Premji Foundation Scholarship',
                provider: 'Azim Premji Foundation',
                category: 'Girl Student',
                amount: 30000,
                deadline: new Date('2025-09-30'),
                education_level: 'Undergraduate',
                min_marks: 60,
                max_income: 3,
                mode: 'Online',
                application_link: 'https://azimpremjiuniversity.edu.in',
                source_website: 'https://azimpremjiuniversity.edu.in',
                eligibility_rules: 'Girl students from government school background. Economically weaker sections.',
                required_documents: JSON.stringify(['Aadhaar Card', 'Class 10/12 Marksheet', 'Income Certificate', 'Government School Certificate', 'Bank Passbook']),
                created_by_admin: true,
            },
            {
                title: 'INSPIRE Scholarship (DST)',
                provider: 'Department of Science & Technology',
                category: 'Merit Based',
                amount: 80000,
                deadline: new Date('2025-12-31'),
                education_level: 'Undergraduate',
                min_marks: 85,
                mode: 'Online',
                application_link: 'https://online-inspire.gov.in',
                source_website: 'https://online-inspire.gov.in',
                eligibility_rules: 'Top 1% in Class 12 Board. Pursuing BSc/BS in Natural/Basic Sciences. ₹80,000/year for 5 years.',
                required_documents: JSON.stringify(['Class 12 Certificate & Marksheet', 'Aadhaar Card', 'Bank Account Details', 'College Admission Letter']),
                created_by_admin: true,
            },
            {
                title: 'AICTE Pragati Scholarship for Girls',
                provider: 'AICTE',
                category: 'Girl Student',
                amount: 50000,
                deadline: new Date('2025-11-15'),
                education_level: 'Undergraduate',
                min_marks: 0,
                max_income: 8,
                mode: 'Online',
                application_link: 'https://www.aicte-india.org/bureaus/pgrc',
                source_website: 'https://www.aicte-india.org',
                eligibility_rules: 'Girl students pursuing Technical Education (degree/diploma). Family income below ₹8 lakh.',
                required_documents: JSON.stringify(['Aadhaar Card', 'Income Certificate', 'Admission Letter', 'Previous Marksheet', 'Bank Passbook']),
                created_by_admin: true,
            },
            {
                title: 'PM Scholarship Scheme (PMSS)',
                provider: 'Ministry of Home Affairs',
                category: 'Need Based',
                amount: 30000,
                deadline: new Date('2025-10-31'),
                education_level: 'Undergraduate',
                min_marks: 60,
                mode: 'Online',
                application_link: 'https://ksb.gov.in',
                source_website: 'https://ksb.gov.in',
                eligibility_rules: 'Wards/widows of ex-servicemen. Minimum 60% in qualifying exam. Professional degree courses.',
                required_documents: JSON.stringify(['Aadhaar Card', 'Ex-Serviceman Certificate / PPO', 'Class 12 Marksheet', 'Admission Proof', 'Bank Passbook']),
                created_by_admin: true,
            },
            {
                title: 'Sitaram Jindal Foundation Scholarship',
                provider: 'Sitaram Jindal Foundation',
                category: 'Need Based',
                amount: 24000,
                deadline: new Date('2025-09-30'),
                education_level: 'Undergraduate',
                min_marks: 50,
                max_income: 4,
                mode: 'Offline',
                application_link: 'https://www.sitaramjindalfoundation.org',
                source_website: 'https://www.sitaramjindalfoundation.org',
                eligibility_rules: 'Economically weak families. Minimum 50% in previous exam.',
                required_documents: JSON.stringify(['Aadhaar Card', 'Income Certificate', 'Previous Marksheet', 'Bank Passbook', 'Bonafide Certificate']),
                created_by_admin: true,
            },
            {
                title: 'Indira Gandhi PG Scholarship for Single Girl Child',
                provider: 'University Grants Commission (UGC)',
                category: 'Girl Student',
                amount: 36200,
                deadline: new Date('2025-10-31'),
                education_level: 'Postgraduate',
                min_marks: 55,
                mode: 'Online',
                application_link: 'https://scholarships.gov.in',
                source_website: 'https://scholarship.ugc.ac.in',
                eligibility_rules: 'Single girl child of parents. Pursuing PG studies. Below 30 years.',
                required_documents: JSON.stringify(['Aadhaar Card', 'Single Girl Child Affidavit', 'Graduation Marksheet', 'Admission Letter', 'Bank Passbook']),
                created_by_admin: true,
            },
            {
                title: 'Maulana Azad National Fellowship (MANF)',
                provider: 'Ministry of Minority Affairs',
                category: 'Minority',
                amount: 31000,
                deadline: new Date('2025-12-15'),
                education_level: 'PhD',
                min_marks: 55,
                max_income: 6,
                mode: 'Online',
                application_link: 'https://scholarships.gov.in',
                source_website: 'https://scholarships.gov.in',
                eligibility_rules: 'Minority communities (Muslim, Christian, Sikh, Buddhist, Jain) pursuing PhD. Income below ₹6 lakh.',
                required_documents: JSON.stringify(['Minority Certificate', 'Aadhaar Card', 'Income Certificate', 'PG Degree', 'UGC-NET/JRF Score', 'Bank Passbook']),
                created_by_admin: true,
            },
            {
                title: 'National Means-cum-Merit Scholarship (NMMS)',
                provider: 'Ministry of Education, Govt. of India',
                category: 'Merit Based',
                amount: 12000,
                deadline: new Date('2025-10-15'),
                education_level: 'School',
                min_marks: 55,
                max_income: 3.5,
                mode: 'Online',
                application_link: 'https://scholarships.gov.in',
                source_website: 'https://scholarships.gov.in',
                eligibility_rules: 'Class 9 students in government schools. Passed Class 8 with 55%+. Family income below ₹3.5 lakh.',
                required_documents: JSON.stringify(['Class 8 Marksheet', 'Aadhaar Card', 'Income Certificate', 'School Certificate', 'Bank Passbook']),
                created_by_admin: true,
            },
        ];

        let added = 0;
        let skipped = 0;
        for (const s of REAL_SCHOLARSHIPS) {
            const exists = await Scholarship.findOne({ title: s.title, provider: s.provider });
            if (!exists) {
                await Scholarship.create(s);
                added++;
            } else {
                skipped++;
            }
        }

        // Log the scraper run
        const log = await ScraperLog.create({
            source: 'scholarships.gov.in + curated-dataset',
            scholarships_found: REAL_SCHOLARSHIPS.length,
            scholarships_added: added,
            status: 'SUCCESS',
        });

        res.json({
            message: `Scraper completed. ${added} scholarships added, ${skipped} already existed.`,
            added,
            skipped,
            logId: log._id.toString(),
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Scraper failed', error });
    }
};

// ─── Admin Verification & Lifecycle ───
export const adminGetPendingDocuments = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }
        const docs = await Document.find({ status: 'pending_verification' })
            .sort({ uploaded_at: 1 })
            .lean();

        // Populate user and scholarship data
        const enriched = await Promise.all(docs.map(async (doc) => {
            const [user, scholarship] = await Promise.all([
                User.findById(doc.user_id).select('name email').lean(),
                Scholarship.findById(doc.scholarship_id).select('title').lean()
            ]);
            return {
                ...doc,
                id: doc._id.toString(),
                application: {
                    id: doc.application_id,
                    user: { name: user?.name, email: user?.email },
                    scholarship: { title: scholarship?.title }
                }
            };
        }));

        res.json(enriched);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching pending documents' });
    }
};

export const adminGetAllApplications = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }
        const applications = await Application.find().sort({ createdAt: -1 }).lean();

        // Populate user and scholarship data
        const enriched = await Promise.all(applications.map(async (app) => {
            const [user, scholarship] = await Promise.all([
                User.findById(app.user_id).select('name email').lean(),
                Scholarship.findById(app.scholarship_id).select('title amount').lean()
            ]);
            return {
                ...app,
                id: app._id.toString(),
                user: { name: user?.name, email: user?.email },
                scholarship: { title: scholarship?.title, amount: scholarship?.amount }
            };
        }));

        res.json({ applications: enriched });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching applications' });
    }
};

export const adminAdvanceApplicationStatus = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }
        const { id } = req.params;
        const { status, notes } = req.body;

        const application = await Application.findByIdAndUpdate(
            id,
            {
                status: String(status),
                notes: notes ? String(notes) : undefined
            },
            { new: true }
        ).lean();

        if (application) {
            const [user, scholarship] = await Promise.all([
                User.findById(application.user_id).lean(),
                Scholarship.findById(application.scholarship_id).lean()
            ]);

            // Create tracking entry for this stage transition
            await ApplicationTracking.create({
                application_id: application._id.toString(),
                student_id: application.user_id,
                scholarship_id: application.scholarship_id,
                stage_name: String(status),
                stage_status: 'completed',
                updated_by: req.user!.id,
                admin_notes: notes ? String(notes) : undefined
            });

            await Notification.create({
                user_id: application.user_id,
                type: 'PIPELINE_UPDATE',
                message: `Status Update: Your application for ${scholarship?.title} is now in '${String(status).replace(/_/g, ' ')}'.`,
                scheduled_time: new Date()
            });

            res.json({
                ...application,
                id: application._id.toString(),
                user,
                scholarship
            });
        } else {
            res.status(404).json({ message: 'Application not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Error updating application status' });
    }
};

export const adminReleaseFunds = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }
        const { id } = req.params;
        const transactionReference = `TXN-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

        const application = await Application.findByIdAndUpdate(
            id,
            {
                status: 'fund_transferred',
                fund_status: 'transferred',
                transfer_date: new Date(),
                transaction_reference: transactionReference
            },
            { new: true }
        ).lean();

        if (application) {
            const [user, scholarship] = await Promise.all([
                User.findById(application.user_id).lean(),
                Scholarship.findById(application.scholarship_id).lean()
            ]);

            await Notification.create({
                user_id: application.user_id,
                type: 'FUND_TRANSFER',
                message: `Success! Funds for ${scholarship?.title} have been transferred. Ref: ${transactionReference}`,
                scheduled_time: new Date()
            });

            await CalendarEvent.create({
                type: 'fund_transfer',
                title: `Funds Released: ${user?.name} (${scholarship?.title})`,
                date: new Date(),
                user_id: application.user_id
            });

            res.json({
                ...application,
                id: application._id.toString(),
                user,
                scholarship
            });
        } else {
            res.status(404).json({ message: 'Application not found' });
        }
    } catch (error) {
        res.status(500).json({ message: 'Error releasing funds' });
    }
};

// ─── All Users ───
export const getAllUsers = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }
        const users = await User.find()
            .select('_id name email college role createdAt')
            .sort({ createdAt: -1 })
            .lean();

        // Count applications for each user
        const enriched = await Promise.all(users.map(async (user) => {
            const appCount = await Application.countDocuments({ user_id: user._id.toString() });
            return {
                id: user._id.toString(),
                name: user.name,
                email: user.email,
                college: user.college,
                role: user.role,
                createdAt: user.createdAt,
                _count: { applications: appCount }
            };
        }));

        res.json(enriched);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching users' });
    }
};

// ─── Manage Scholarships (Admin) ───
export const adminCreateScholarship = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }

        const {
            title, provider, deadline, amount, eligibility_rules, application_link,
            source_website, category, required_documents, mode, min_marks, max_income, education_level
        } = req.body;

        const scholarship = await Scholarship.create({
            title,
            provider,
            deadline: new Date(deadline),
            amount: amount ? parseFloat(String(amount)) : undefined,
            eligibility_rules,
            application_link,
            source_website,
            category: category || undefined,
            required_documents: Array.isArray(required_documents)
                ? JSON.stringify(required_documents)
                : required_documents || undefined,
            mode: mode || undefined,
            min_marks: min_marks ? parseFloat(String(min_marks)) : undefined,
            max_income: max_income ? parseFloat(String(max_income)) : undefined,
            education_level: education_level || undefined,
            created_by_admin: true,
        });

        res.status(201).json(scholarship);
    } catch (error) {
        res.status(500).json({ message: 'Error creating scholarship' });
    }
};

export const adminDeleteScholarship = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }
        const id = req.params.id as string;
        await Application.deleteMany({ scholarship_id: id });
        await Scholarship.findByIdAndDelete(id);
        res.json({ message: 'Scholarship and related applications deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting scholarship' });
    }
};

// ─── All Scholarships list for admin ───
export const adminGetScholarships = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }
        const scholarships = await Scholarship.find().sort({ createdAt: -1 });
        res.json(scholarships);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching scholarships' });
    }
};

// ─── Students with their documents (for Admin Verification Portal) ───
export const adminGetStudentsWithDocuments = async (req: AuthRequest, res: Response) => {
    try {
        if (!(await verifyAdmin(req.user!.id))) {
            return res.status(403).json({ message: 'Admin access required' });
        }

        const { scholarship_id, community, doc_status, student_name } = req.query;

        // Build query for applications
        const appQuery: Record<string, any> = {};
        if (scholarship_id && scholarship_id !== 'all') appQuery.scholarship_id = String(scholarship_id);
        if (community && community !== 'all') appQuery.community = String(community);

        const applications = await Application.find(appQuery).lean();

        // Filter applications that have at least one document
        const appIds = applications.map(a => a._id.toString());
        const docsGrouped = await Document.aggregate([
            { $match: { application_id: { $in: appIds } } },
            { $group: { _id: '$application_id', docs: { $push: '$$ROOT' } } }
        ]);

        const docsMap = new Map(docsGrouped.map(g => [g._id, g.docs]));

        // Filter applications with documents
        let appsWithDocs = applications.filter(app => docsMap.has(app._id.toString()));

        // Filter by student name if provided
        if (student_name) {
            const userIds = appsWithDocs.map(a => a.user_id);
            const users = await User.find({
                _id: { $in: userIds },
                name: { $regex: String(student_name), $options: 'i' }
            }).select('_id').lean();
            const matchingUserIds = new Set(users.map(u => u._id.toString()));
            appsWithDocs = appsWithDocs.filter(a => matchingUserIds.has(a.user_id));
        }

        // Enrich with user and scholarship data
        const results = await Promise.all(appsWithDocs.map(async (app) => {
            const [user, scholarship] = await Promise.all([
                User.findById(app.user_id).select('_id name email college').lean(),
                Scholarship.findById(app.scholarship_id).select('_id title category required_documents').lean()
            ]);

            const docs = docsMap.get(app._id.toString()) || [];
            const verifiedDocs = docs.filter((d: any) => d.status === 'verified').length;
            const pendingDocs = docs.filter((d: any) => d.status === 'pending_verification').length;
            const rejectedDocs = docs.filter((d: any) => d.status === 'rejected').length;

            return {
                applicationId: app._id.toString(),
                applicationStatus: app.status,
                community: app.community,
                submissionDate: app.applied_date || app.createdAt,
                student: {
                    id: user?._id.toString(),
                    name: user?.name,
                    email: user?.email,
                    college: user?.college
                },
                scholarship: {
                    id: scholarship?._id.toString(),
                    title: scholarship?.title,
                    category: scholarship?.category,
                    required_documents: scholarship?.required_documents
                },
                documents: docs,
                totalDocs: docs.length,
                verifiedDocs,
                pendingDocs,
                rejectedDocs
            };
        }));

        // Post-filter by doc_status if provided
        let finalResults = results;
        if (doc_status && doc_status !== 'all') {
            finalResults = results.filter(r =>
                r.documents.some((d: any) => d.status === String(doc_status))
            );
        }

        res.json(finalResults);
    } catch (error) {
        console.error('Error fetching student documents:', error);
        res.status(500).json({ message: 'Error fetching student documents' });
    }
};

// ─── Application Tracking History ───
export const getApplicationTracking = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const user_id = req.user!.id;

        const application = await Application.findById(id);
        if (!application) return res.status(404).json({ message: 'Application not found' });

        const user = await User.findById(user_id);
        if (user?.role !== 'ADMIN' && application.user_id !== user_id) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        const tracking = await ApplicationTracking.find({ application_id: id })
            .sort({ update_timestamp: 1 });

        res.json(tracking);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching tracking history' });
    }
};
