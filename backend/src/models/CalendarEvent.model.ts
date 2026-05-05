import mongoose, { Schema, Document } from 'mongoose';

export interface ICalendarEvent extends Document {
    type: string;
    title: string;
    date: Date;
    metadata?: string;
    user_id?: string;
    createdAt: Date;
}

const CalendarEventSchema = new Schema<ICalendarEvent>(
    {
        type: { type: String, required: true },
        title: { type: String, required: true },
        date: { type: Date, required: true },
        metadata: { type: String },
        user_id: { type: String, ref: 'User' },
    },
    { timestamps: true }
);

export default mongoose.model<ICalendarEvent>('CalendarEvent', CalendarEventSchema);
