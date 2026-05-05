import { Response } from 'express';
import Notification from '../models/Notification.model';
import { AuthRequest } from '../middlewares/auth.middleware';

export const getNotifications = async (req: AuthRequest, res: Response) => {
    try {
        const user_id = req.user!.id;
        const notifications = await Notification.find({ user_id }).sort({ scheduled_time: -1 });
        res.json(notifications);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching notifications' });
    }
};

export const markAsRead = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const user_id = req.user!.id;

        const notification = await Notification.findOneAndUpdate(
            { _id: id, user_id },
            { is_read: true },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({ message: 'Notification not found' });
        }

        res.json({ message: 'Marked as read' });
    } catch (error) {
        res.status(500).json({ message: 'Error updating notification' });
    }
};
