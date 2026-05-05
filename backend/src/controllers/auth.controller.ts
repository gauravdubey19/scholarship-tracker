import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import User from '../models/User.model';
import { generateToken } from '../utils/jwt';
import { AuthRequest } from '../middlewares/auth.middleware';

export const register = async (req: Request, res: Response) => {
    try {
        const { name, email, password, phone, college, gpa, country, degree, field_of_study } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            phone,
            college,
            gpa: gpa ? parseFloat(gpa) : undefined,
            country,
            degree,
            field_of_study,
        });

        const token = generateToken(user._id.toString());
        res.status(201).json({
            user: { id: user._id.toString(), name, email, role: user.role },
            token
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

export const login = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        const token = generateToken(user._id.toString());
        res.json({
            user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
            token
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Internal server error' });
    }
};

// ─── Get current user profile ───
export const getMe = async (req: AuthRequest, res: Response) => {
    try {
        const user = await User.findById(req.user!.id).select('-password');
        if (!user) return res.status(404).json({ message: 'User not found' });
        
        res.json({
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            phone: user.phone,
            college: user.college,
            degree: user.degree,
            field_of_study: user.field_of_study,
            country: user.country,
            gpa: user.gpa,
            role: user.role,
            createdAt: user.createdAt,
        });
    } catch {
        res.status(500).json({ message: 'Internal server error' });
    }
};

// ─── Update profile ───
export const updateProfile = async (req: AuthRequest, res: Response) => {
    try {
        const { name, phone, college, degree, field_of_study, country, gpa } = req.body;
        
        const updateData: any = {};
        if (name) updateData.name = String(name).slice(0, 100);
        if (phone !== undefined) updateData.phone = phone ? String(phone).slice(0, 20) : undefined;
        if (college !== undefined) updateData.college = college ? String(college).slice(0, 200) : undefined;
        if (degree !== undefined) updateData.degree = degree ? String(degree).slice(0, 100) : undefined;
        if (field_of_study !== undefined) updateData.field_of_study = field_of_study ? String(field_of_study).slice(0, 100) : undefined;
        if (country !== undefined) updateData.country = country ? String(country).slice(0, 60) : undefined;
        if (gpa !== undefined && gpa !== null) updateData.gpa = parseFloat(String(gpa));

        const updated = await User.findByIdAndUpdate(
            req.user!.id,
            updateData,
            { new: true }
        ).select('-password');

        if (!updated) return res.status(404).json({ message: 'User not found' });

        res.json({
            id: updated._id.toString(),
            name: updated.name,
            email: updated.email,
            phone: updated.phone,
            college: updated.college,
            degree: updated.degree,
            field_of_study: updated.field_of_study,
            country: updated.country,
            gpa: updated.gpa,
            role: updated.role,
            createdAt: updated.createdAt,
        });
    } catch {
        res.status(500).json({ message: 'Failed to update profile' });
    }
};
