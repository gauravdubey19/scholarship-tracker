import { Response } from 'express';
import Application from '../models/Application.model';
import Scholarship from '../models/Scholarship.model';
import User from '../models/User.model';
import Document from '../models/Document.model';
import { AuthRequest } from '../middlewares/auth.middleware';

export const getSuccessRate = async (req: AuthRequest, res: Response) => {
    try {
        const user_id = req.user!.id;

        const applications = await Application.find({ user_id }).lean();
        const scholarshipIds = applications.map(a => a.scholarship_id);
        const scholarships = await Scholarship.find({ _id: { $in: scholarshipIds } }).lean();
        const scholarshipMap = new Map(scholarships.map(s => [s._id.toString(), s]));

        const total = applications.length;
        const accepted = applications.filter(a => a.status === 'Accepted').length;
        const rejected = applications.filter(a => a.status === 'Rejected').length;
        const submitted = applications.filter(a =>
            ['Submitted', 'Under Review', 'Accepted', 'Rejected'].includes(a.status)
        ).length;

        // Average scholarship amount
        const amounts = applications
            .map(a => scholarshipMap.get(a.scholarship_id)?.amount)
            .filter(amt => amt !== undefined && amt !== null) as number[];
        const avgAmount = amounts.length > 0
            ? amounts.reduce((s, v) => s + v, 0) / amounts.length
            : 0;

        res.json({
            total_applications: total,
            acceptance_rate: total > 0 ? (accepted / total) * 100 : 0,
            rejection_rate: total > 0 ? (rejected / total) * 100 : 0,
            submission_success_rate: total > 0 ? (submitted / total) * 100 : 0,
            average_scholarship_amount: avgAmount,
            stats: {
                accepted,
                rejected,
                pending: total - accepted - rejected
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Error fetching analytics' });
    }
};

export const getAnalyticsStats = async (req: AuthRequest, res: Response) => {
    try {
        const user_id = req.user!.id;

        // Group by status for pie chart
        const applications = await Application.find({ user_id }).lean();
        const statusCounts: Record<string, number> = {};
        
        applications.forEach(app => {
            statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
        });

        const result = Object.entries(statusCounts).map(([status, count]) => ({
            status,
            _count: count
        }));

        res.json(result);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching analytics stats' });
    }
};

// ─── Monthly Trend (applications over time) ───
export const getMonthlyTrend = async (req: AuthRequest, res: Response) => {
    try {
        const user_id = req.user!.id;

        const applications = await Application.find({ user_id })
            .select('status createdAt')
            .sort({ createdAt: 1 })
            .lean();

        // Group by month
        const monthMap: Record<string, { total: number; accepted: number; rejected: number }> = {};

        for (const app of applications) {
            const month = new Date(app.createdAt).toISOString().slice(0, 7); // YYYY-MM
            if (!monthMap[month]) {
                monthMap[month] = { total: 0, accepted: 0, rejected: 0 };
            }
            monthMap[month].total++;
            if (app.status === 'Accepted') monthMap[month].accepted++;
            if (app.status === 'Rejected') monthMap[month].rejected++;
        }

        const trend = Object.entries(monthMap).map(([month, data]) => ({
            month,
            ...data,
        }));

        res.json(trend);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching monthly trend' });
    }
};

// ─── Top Scholarships (most applied) ───
export const getTopScholarships = async (req: AuthRequest, res: Response) => {
    try {
        const applications = await Application.find().lean();
        
        // Count by scholarship_id
        const scholarshipCounts: Record<string, number> = {};
        applications.forEach(app => {
            scholarshipCounts[app.scholarship_id] = (scholarshipCounts[app.scholarship_id] || 0) + 1;
        });

        // Sort and take top 5
        const topScholarshipIds = Object.entries(scholarshipCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([id, count]) => ({ id, count }));

        const enriched = await Promise.all(
            topScholarshipIds.map(async (item) => {
                const scholarship = await Scholarship.findById(item.id)
                    .select('title provider amount')
                    .lean();
                return {
                    ...scholarship,
                    application_count: item.count,
                };
            })
        );

        res.json(enriched);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching top scholarships' });
    }
};

// ─── Admin-wide analytics (all users) ───
export const getAdminAnalytics = async (req: AuthRequest, res: Response) => {
    try {
        const adminUser = await User.findById(req.user!.id);
        if (adminUser?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Admin access required' });
        }

        const { scholarship_id, year, community } = req.query;

        // Build dynamic where clause for applications
        const where: Record<string, any> = {};
        if (scholarship_id && scholarship_id !== 'all') where.scholarship_id = String(scholarship_id);
        if (community && community !== 'all') where.community = String(community);
        if (year && year !== 'all') {
            const y = parseInt(String(year));
            where.createdAt = { $gte: new Date(`${y}-01-01`), $lt: new Date(`${y + 1}-01-01`) };
        }

        const approvedStatuses = ['bank_verification', 'allocated', 'sanctioned', 'fund_transferred'];

        const [totalStudents, totalApplications, pendingVerifications, approvedCount, allApps] = await Promise.all([
            User.countDocuments({ role: 'USER' }),
            Application.countDocuments(where),
            Document.countDocuments({ status: 'pending_verification' }),
            Application.countDocuments({ ...where, status: { $in: approvedStatuses } }),
            Application.find(where).select('status scholarship_id community createdAt transfer_date amount_per_year fund_status').lean()
        ]);

        // Calculate total funds
        const fundsSum = allApps
            .filter(a => a.fund_status === 'transferred' && a.amount_per_year)
            .reduce((sum, a) => sum + (a.amount_per_year || 0), 0);

        // Status distribution for pie chart
        const statusCounts: Record<string, number> = {};
        allApps.forEach(app => {
            statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
        });

        // Scholarship participation for bar chart
        const scholarshipCounts: Record<string, number> = {};
        allApps.forEach(app => {
            scholarshipCounts[app.scholarship_id] = (scholarshipCounts[app.scholarship_id] || 0) + 1;
        });
        const topScholarshipIds = Object.entries(scholarshipCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);
        
        const scholarshipData = await Promise.all(
            topScholarshipIds.map(async ([id, count]) => {
                const sc = await Scholarship.findById(id).select('title').lean();
                return { scholarship: sc?.title || 'Unknown', count };
            })
        );

        // Community distribution for bar chart
        const communityCounts: Record<string, number> = {};
        allApps.forEach(app => {
            const comm = app.community || 'General';
            communityCounts[comm] = (communityCounts[comm] || 0) + 1;
        });

        // Monthly application trend for line chart
        const monthMap: Record<string, number> = {};
        for (const app of allApps) {
            const month = new Date(app.createdAt).toISOString().slice(0, 7);
            monthMap[month] = (monthMap[month] || 0) + 1;
        }
        const monthlyTrend = Object.entries(monthMap).map(([month, count]) => ({ month, count }));

        // Fund allocation by year for bar chart
        const yearMap: Record<string, number> = {};
        for (const app of allApps) {
            if (app.transfer_date && app.amount_per_year) {
                const y = new Date(app.transfer_date).getFullYear().toString();
                yearMap[y] = (yearMap[y] || 0) + app.amount_per_year;
            }
        }
        const fundAllocation = Object.entries(yearMap).map(([year, amount]) => ({ year, amount }));

        // Get available scholarships + years for filter dropdowns
        const allScholarships = await Scholarship.find().select('_id title').lean();
        const availableYears = [...new Set(allApps.map(a => new Date(a.createdAt).getFullYear()))].sort();

        res.json({
            metrics: {
                totalStudents,
                totalApplications,
                pendingVerifications,
                approvedApplications: approvedCount,
                totalFundsAllocated: fundsSum
            },
            charts: {
                statusDistribution: Object.entries(statusCounts).map(([name, value]) => ({ name, value })),
                scholarshipParticipation: scholarshipData,
                communityDistribution: Object.entries(communityCounts).map(([community, count]) => ({
                    community, count
                })),
                monthlyTrend,
                fundAllocation
            },
            filters: {
                scholarships: allScholarships.map(s => ({ id: s._id.toString(), title: s.title })),
                years: availableYears
            }
        });
    } catch (error) {
        console.error('Admin analytics error:', error);
        res.status(500).json({ message: 'Error fetching admin analytics' });
    }
};
