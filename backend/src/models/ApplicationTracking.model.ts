import mongoose, { Schema, Document } from 'mongoose';

export interface IApplicationTracking extends Document {
    application_id: string;
    student_id: string;
    scholarship_id: string;
    stage_name: string;
    stage_status: string;
    updated_by?: string;
    admin_notes?: string;
    update_timestamp: Date;
    createdAt: Date;
}

const ApplicationTrackingSchema = new Schema<IApplicationTracking>(
    {
        application_id: { type: String, required: true, ref: 'Application' },
        student_id: { type: String, required: true },
        scholarship_id: { type: String, required: true },
        stage_name: { type: String, required: true },
        stage_status: { type: String, default: 'completed' },
        updated_by: { type: String },
        admin_notes: { type: String },
        update_timestamp: { type: Date, default: Date.now },
    },
    { timestamps: true }
);

export default mongoose.model<IApplicationTracking>('ApplicationTracking', ApplicationTrackingSchema);
