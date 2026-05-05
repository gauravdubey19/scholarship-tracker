import mongoose, { Schema, Document } from 'mongoose';

export interface IScraperLog extends Document {
    source: string;
    scholarships_found: number;
    scholarships_added: number;
    status: string;
    error_message?: string;
    ran_at: Date;
}

const ScraperLogSchema = new Schema<IScraperLog>(
    {
        source: { type: String, required: true },
        scholarships_found: { type: Number, default: 0 },
        scholarships_added: { type: Number, default: 0 },
        status: { type: String, required: true },
        error_message: { type: String },
        ran_at: { type: Date, default: Date.now },
    },
    { timestamps: false }
);

export default mongoose.model<IScraperLog>('ScraperLog', ScraperLogSchema);
