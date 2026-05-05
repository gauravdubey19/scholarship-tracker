import mongoose, { Schema, Document as MongooseDocument } from 'mongoose';

export interface IDocument extends MongooseDocument {
    user_id: string;
    scholarship_id: string;
    application_id: string;
    document_type: string;
    file_url: string;
    status: string;
    uploaded_at: Date;
    verified_by_admin: boolean;
    admin_notes?: string;
    verified_by?: string;
    verification_timestamp?: Date;
    createdAt: Date;
    updatedAt: Date;
}

const DocumentSchema = new Schema<IDocument>(
    {
        user_id: { type: String, required: true, ref: 'User' },
        scholarship_id: { type: String, required: true, ref: 'Scholarship' },
        application_id: { type: String, required: true, ref: 'Application' },
        document_type: { type: String, required: true },
        file_url: { type: String, required: true },
        status: { type: String, default: 'pending_verification' },
        uploaded_at: { type: Date, default: Date.now },
        verified_by_admin: { type: Boolean, default: false },
        admin_notes: { type: String },
        verified_by: { type: String },
        verification_timestamp: { type: Date },
    },
    { timestamps: true }
);

// Compound unique index for application_id + document_type
DocumentSchema.index({ application_id: 1, document_type: 1 }, { unique: true });

export default mongoose.model<IDocument>('Document', DocumentSchema);
