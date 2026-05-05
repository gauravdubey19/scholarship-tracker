import { Response } from 'express';
import Application from '../models/Application.model';
import Scholarship from '../models/Scholarship.model';
import User from '../models/User.model';
import CalendarEvent from '../models/CalendarEvent.model';
import ApplicationTracking from '../models/ApplicationTracking.model';
import { AuthRequest } from '../middlewares/auth.middleware';

export const createApplication = async (req: AuthRequest, res: Response) => {
    try {
        const { scholarship_id, status, documents } = req.body;
        const user_id = req.user!.id;

        // Check for duplicate
        const existing = await Application.findOne({ user_id, scholarship_id });

        if (existing) {
            return res.status(400).json({ message: 'Application already exists for this scholarship' });
        }

        const application = await Application.create({
            user_id,
            scholarship_id,
            status: 'submitted',
            documents: documents ? JSON.stringify(documents) : undefined,
            applied_date: new Date()
        });

        const [scholarship, user] = await Promise.all([
            Scholarship.findById(scholarship_id),
            User.findById(user_id)
        ]);

        await CalendarEvent.create({
            type: 'application',
            title: `Application Submitted: ${user?.name} (${scholarship?.title})`,
            date: new Date(),
            user_id
        });

        // Create initial tracking entry for "submitted" stage
        await ApplicationTracking.create({
            application_id: application._id.toString(),
            student_id: user_id,
            scholarship_id: application.scholarship_id,
            stage_name: 'submitted',
            stage_status: 'completed',
            updated_by: 'system',
            admin_notes: 'Application submitted by student'
        });

        // Populate for response
        const populatedApp = await Application.findById(application._id).lean();
        const responseApp = {
            ...populatedApp,
            id: populatedApp?._id.toString(),
            scholarship,
            user
        };

        res.status(201).json(responseApp);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error creating application' });
    }
};

export const getApplications = async (req: AuthRequest, res: Response) => {
    try {
        const user_id = req.user!.id;
        const applications = await Application.find({ user_id }).lean();

        // Fetch scholarships for all applications
        const scholarshipIds = applications.map(app => app.scholarship_id);
        const scholarships = await Scholarship.find({ _id: { $in: scholarshipIds } }).lean();
        const scholarshipMap = new Map(scholarships.map(s => [s._id.toString(), s]));

        // Combine applications with scholarships
        const applicationsWithScholarships = applications.map(app => ({
            ...app,
            id: app._id.toString(),
            scholarship: scholarshipMap.get(app.scholarship_id)
        }));

        // Auto priority sorting based on deadline and status
        const getStatusWeight = (status: string) => {
            const weights: Record<string, number> = {
                'Accepted': 100,
                'Rejected': 100,
                'Submitted': 50,
                'Under Review': 40,
                'In Progress': 10,
                'Not Started': 0
            };
            return weights[status] || 0;
        };

        const sorted = applicationsWithScholarships.sort((a, b) => {
            const deadlineA = a.scholarship?.deadline ? new Date(a.scholarship.deadline).getTime() : 0;
            const deadlineB = b.scholarship?.deadline ? new Date(b.scholarship.deadline).getTime() : 0;
            
            const daysA = Math.max(0, (deadlineA - new Date().getTime()) / (1000 * 3600 * 24));
            const daysB = Math.max(0, (deadlineB - new Date().getTime()) / (1000 * 3600 * 24));

            const scoreA = daysA + getStatusWeight(a.status);
            const scoreB = daysB + getStatusWeight(b.status);

            return scoreA - scoreB; // Lower score = higher priority
        });

        res.json(sorted);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching applications' });
    }
};

export const updateApplicationStatus = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id as string;
        const { documents } = req.body;
        const user_id = req.user!.id;

        // Verify ownership (Users can only update the documents string if they need to, but not status anymore)
        const existing = await Application.findById(id);
        if (!existing || existing.user_id !== user_id) {
            return res.status(404).json({ message: 'Application not found' });
        }

        const updateData: any = {};
        if (documents !== undefined) {
            updateData.documents = JSON.stringify(documents);
        }

        const application = await Application.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        ).lean();

        const scholarship = await Scholarship.findById(application?.scholarship_id);

        res.json({
            ...application,
            id: application?._id.toString(),
            scholarship
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error updating application' });
    }
};
