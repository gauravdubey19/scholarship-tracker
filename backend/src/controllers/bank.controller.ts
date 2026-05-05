import { Response } from 'express';
import BankDetail from '../models/BankDetail.model';
import { AuthRequest } from '../middlewares/auth.middleware';
import { encrypt, decrypt } from '../utils/encryption';

export const addBankDetail = async (req: AuthRequest, res: Response) => {
    try {
        const user_id = req.user!.id;
        const { account_number, ifsc, bank_name } = req.body;

        const bankDetail = await BankDetail.create({
            user_id,
            encrypted_account_number: encrypt(account_number),
            encrypted_ifsc: encrypt(ifsc),
            bank_name,
        });

        res.status(201).json({
            id: bankDetail._id.toString(),
            bank_name: bankDetail.bank_name,
            account_last4: account_number.slice(-4),
            message: 'Bank details saved securely'
        });
    } catch (error) {
        res.status(500).json({ message: 'Error saving bank details' });
    }
};

export const getBankDetails = async (req: AuthRequest, res: Response) => {
    try {
        const user_id = req.user!.id;
        const details = await BankDetail.find({ user_id });

        // Return masked data — never expose full account numbers
        const masked = details.map(d => ({
            id: d._id.toString(),
            bank_name: d.bank_name,
            account_last4: decrypt(d.encrypted_account_number).slice(-4),
            createdAt: d.createdAt,
        }));

        res.json(masked);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching bank details' });
    }
};
