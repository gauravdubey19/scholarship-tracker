import { Response } from 'express';
import Scholarship from '../models/Scholarship.model';
import CalendarEvent from '../models/CalendarEvent.model';
import User from '../models/User.model';
import { AuthRequest } from '../middlewares/auth.middleware';

export const getCalendarEvents = async (req: AuthRequest, res: Response) => {
    try {
        const user_id = req.user!.id;
        const user = await User.findById(user_id);
        const isAdmin = user?.role === 'ADMIN';

        // 1. Get scholarship deadlines
        const scholarships = await Scholarship.find().select('_id title deadline');

        const deadlineEvents = scholarships.map(s => ({
            id: `deadline-${s._id}`,
            type: 'deadline',
            title: `Deadline: ${s.title}`,
            date: s.deadline,
            user_id: null,
            metadata: JSON.stringify({ scholarship_id: s._id.toString() })
        }));

        // 2. Get calendar events (filtered by user if not admin)
        const query = isAdmin ? {} : { $or: [{ user_id: null }, { user_id }] };
        const customEvents = await CalendarEvent.find(query).lean();

        const allEvents = [...deadlineEvents, ...customEvents].sort((a, b) =>
            new Date(a.date).getTime() - new Date(b.date).getTime()
        );

        res.json(allEvents);
    } catch (error) {
        console.error('Error fetching calendar events:', error);
        res.status(500).json({ message: 'Error fetching calendar events' });
    }
};
