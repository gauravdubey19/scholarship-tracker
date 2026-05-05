import mongoose, { Schema, Document } from 'mongoose';

export interface IApplication extends Document {
    user_id: string;
    scholarship_id: string;
    status: string;
    documents?: string; // legacy JSON
    applied_date?: Date;
    notes?: string;
    fund_status?: string;
    transfer_date?: Date;
    transaction_reference?: string;
    claim_duration_years?: number;
    amount_per_year?: number;
    community?: string;
    createdAt: Date;
    updatedAt: Date;
}

const ApplicationSchema = new Schema<IApplication>(
    {
        user_id: { type: String, required: true, ref: 'User' },
        scholarship_id: { type: String, required: true, ref: 'Scholarship' },
        status: { type: String, default: 'submitted' },
        documents: { type: String },
        applied_date: { type: Date },
        notes: { type: String },
        fund_status: { type: String },
        transfer_date: { type: Date },
        transaction_reference: { type: String },
        claim_duration_years: { type: Number },
        amount_per_year: { type: Number },
        community: { type: String },
    },
    { timestamps: true }
);

// Compound unique index for user_id + scholarship_id
ApplicationSchema.index({ user_id: 1, scholarship_id: 1 }, { unique: true });

export default mongoose.model<IApplication>('Application', ApplicationSchema);
