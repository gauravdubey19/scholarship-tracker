import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';

// ─── Auth Schemas ───
export const registerSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    phone: z.string().optional(),
    college: z.string().optional(),
    gpa: z.union([z.number(), z.string()]).optional(),
    country: z.string().optional(),
    degree: z.string().optional(),
    field_of_study: z.string().optional(),
});

export const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
});

// ─── Scholarship Schemas ───
export const scholarshipSchema = z.object({
    title: z.string().min(1, 'Title is required'),
    provider: z.string().min(1, 'Provider is required'),
    deadline: z.string().min(1, 'Deadline is required'),
    amount: z.union([z.number(), z.string()]).optional(),
    eligibility_rules: z.string().optional(),
    application_link: z.string().url().optional().or(z.literal('')),
    source_website: z.string().optional(),
});

// ─── Application Schemas ───
export const applicationSchema = z.object({
    scholarship_id: z.string().uuid('Invalid scholarship ID'),
    status: z.string().optional(),
    documents: z.any().optional(),
    notes: z.string().optional(),
});

export const statusUpdateSchema = z.object({
    status: z.enum(['Not Started', 'In Progress', 'Submitted', 'Under Review', 'Accepted', 'Rejected']),
    documents: z.any().optional(),
    notes: z.string().optional(),
});

// ─── Bank Detail Schema ───
export const bankDetailSchema = z.object({
    account_number: z.string().min(5, 'Account number too short'),
    ifsc: z.string().min(4, 'IFSC code too short'),
    bank_name: z.string().min(1, 'Bank name is required'),
});

// ─── Validation Middleware ───
export const validate = (schema: z.ZodSchema) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body);
        if (!result.success) {
            const zodError = result.error as any;
            const errors = zodError.errors.map((e: any) => ({
                field: e.path.join('.'),
                message: e.message,
            }));
            return res.status(400).json({ message: 'Validation failed', errors });
        }
        next();
    };
};
