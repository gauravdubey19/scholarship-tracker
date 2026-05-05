import mongoose, { Schema, Document } from 'mongoose';

export interface IBankDetail extends Document {
    user_id: string;
    encrypted_account_number: string;
    encrypted_ifsc: string;
    bank_name: string;
    createdAt: Date;
}

const BankDetailSchema = new Schema<IBankDetail>(
    {
        user_id: { type: String, required: true, ref: 'User' },
        encrypted_account_number: { type: String, required: true },
        encrypted_ifsc: { type: String, required: true },
        bank_name: { type: String, required: true },
    },
    { timestamps: true }
);

export default mongoose.model<IBankDetail>('BankDetail', BankDetailSchema);
