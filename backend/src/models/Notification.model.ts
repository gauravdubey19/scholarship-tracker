import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
    user_id: string;
    message: string;
    type: string;
    scheduled_time: Date;
    is_read: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
    {
        user_id: { type: String, required: true, ref: 'User' },
        message: { type: String, required: true },
        type: { type: String, required: true },
        scheduled_time: { type: Date, required: true },
        is_read: { type: Boolean, default: false },
    },
    { timestamps: true }
);

export default mongoose.model<INotification>('Notification', NotificationSchema);
