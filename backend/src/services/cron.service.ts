import cron from 'node-cron';
import Application from '../models/Application.model';
import Scholarship from '../models/Scholarship.model';
import User from '../models/User.model';
import Notification from '../models/Notification.model';
import { sendNotificationToUser } from './socket.service';

export const startCronJobs = () => {
    // Run every hour to check deadlines
    cron.schedule('0 * * * *', async () => {
        console.log('[NODE CRON] Checking deadlines for reminders...');
        try {
            const pendingApplications = await Application.find({
                status: { $in: ['Not Started', 'In Progress'] }
            }).lean();

            const now = new Date();

            for (const app of pendingApplications) {
                const scholarship = await Scholarship.findById(app.scholarship_id).lean();
                const user = await User.findById(app.user_id).lean();
                
                if (!scholarship || !user) continue;

                const deadline = new Date(scholarship.deadline);
                const daysRemaining = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 3600 * 24));

                let reminderType: string | null = null;
                let message = '';

                if (daysRemaining === 7) {
                    reminderType = 'Reminder';
                    message = `7 days left to submit your application for ${scholarship.title}!`;
                } else if (daysRemaining === 3) {
                    reminderType = 'Reminder';
                    message = `Only 3 days left for ${scholarship.title}!`;
                } else if (daysRemaining === 1) {
                    reminderType = 'Reminder';
                    message = `URGENT: 24 hours left for ${scholarship.title}!`;
                } else if (daysRemaining < 0) {
                    // If past deadline, update status if not submitted
                    await Application.findByIdAndUpdate(app._id, { status: 'Rejected' });
                    message = `Deadline passed for ${scholarship.title}. Status marked missed.`;
                    reminderType = 'System';
                }

                if (reminderType) {
                    // Create DB notification
                    const notif = await Notification.create({
                        user_id: app.user_id,
                        message,
                        type: reminderType,
                        scheduled_time: new Date()
                    });

                    // Send websocket event
                    sendNotificationToUser(app.user_id, 'new_notification', {
                        id: notif._id.toString(),
                        user_id: notif.user_id,
                        message: notif.message,
                        type: notif.type,
                        scheduled_time: notif.scheduled_time,
                        is_read: notif.is_read,
                        createdAt: notif.createdAt,
                        updatedAt: notif.updatedAt
                    });
                    console.log(`[NODE CRON] Sent reminder to User ${app.user_id} for ${scholarship.title}`);
                }
            }
        } catch (error) {
            console.error('[NODE CRON] Error:', error);
        }
    });

    console.log('Cron scheduler successfully started.');
};
