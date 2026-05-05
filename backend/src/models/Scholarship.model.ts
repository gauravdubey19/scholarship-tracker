import mongoose, { Schema, Document } from 'mongoose';

export interface IScholarship extends Document {
    title: string;
    provider: string;
    amount?: number;
    deadline: Date;
    eligibility_rules?: string;
    application_link?: string;
    source_website?: string;
    category?: string;
    required_documents?: string; // JSON array stored as string
    mode?: string;
    min_marks?: number;
    max_income?: number;
    education_level?: string;
    created_by_admin: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const ScholarshipSchema = new Schema<IScholarship>(
    {
        title: { type: String, required: true },
        provider: { type: String, required: true },
        amount: { type: Number },
        deadline: { type: Date, required: true },
        eligibility_rules: { type: String },
        application_link: { type: String },
        source_website: { type: String },
        category: { type: String },
        required_documents: { type: String },
        mode: { type: String },
        min_marks: { type: Number },
        max_income: { type: Number },
        education_level: { type: String },
        created_by_admin: { type: Boolean, default: false },
    },
    { timestamps: true }
);

export default mongoose.model<IScholarship>('Scholarship', ScholarshipSchema);
