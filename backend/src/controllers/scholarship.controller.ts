import { Request, Response } from 'express';
import Scholarship from '../models/Scholarship.model';

export const getScholarships = async (req: Request, res: Response) => {
    try {
        const { category, education_level, mode, sort } = req.query;

        const where: any = {};
        if (category && category !== 'All') where.category = String(category);
        if (education_level && education_level !== 'All') where.education_level = String(education_level);
        if (mode && mode !== 'All') where.mode = String(mode);

        let sortOption: any = { deadline: 1 };
        if (sort === 'amount_desc') sortOption = { amount: -1 };
        else if (sort === 'amount_asc') sortOption = { amount: 1 };

        const scholarships = await Scholarship.find(where).sort(sortOption);

        res.json(scholarships);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching scholarships' });
    }
};

export const createScholarship = async (req: Request, res: Response) => {
    try {
        const {
            title, provider, deadline, eligibility_rules, application_link,
            amount, category, required_documents, mode, min_marks, max_income, education_level
        } = req.body;

        // Check duplication
        const existing = await Scholarship.findOne({
            title,
            provider,
            deadline: new Date(deadline)
        });

        if (existing) {
            return res.status(400).json({ message: 'Scholarship already exists' });
        }

        const scholarship = await Scholarship.create({
            title,
            provider,
            deadline: new Date(deadline),
            eligibility_rules,
            application_link,
            amount: amount ? parseFloat(String(amount)) : undefined,
            category: category || undefined,
            required_documents: Array.isArray(required_documents)
                ? JSON.stringify(required_documents)
                : required_documents || undefined,
            mode: mode || undefined,
            min_marks: min_marks ? parseFloat(String(min_marks)) : undefined,
            max_income: max_income ? parseFloat(String(max_income)) : undefined,
            education_level: education_level || undefined,
            created_by_admin: false,
        });

        res.status(201).json(scholarship);
    } catch (error) {
        res.status(500).json({ message: 'Error creating scholarship' });
    }
};

export const updateScholarship = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { title, provider, deadline, eligibility_rules, application_link, amount, category, mode, education_level } = req.body;

        const updateData: any = {};
        if (title) updateData.title = title;
        if (provider) updateData.provider = provider;
        if (deadline) updateData.deadline = new Date(deadline);
        if (eligibility_rules !== undefined) updateData.eligibility_rules = eligibility_rules;
        if (application_link !== undefined) updateData.application_link = application_link;
        if (amount !== undefined) updateData.amount = parseFloat(String(amount));
        if (category) updateData.category = String(category);
        if (mode) updateData.mode = String(mode);
        if (education_level) updateData.education_level = String(education_level);

        const scholarship = await Scholarship.findByIdAndUpdate(
            id,
            updateData,
            { new: true }
        );

        if (!scholarship) {
            return res.status(404).json({ message: 'Scholarship not found' });
        }

        res.json(scholarship);
    } catch (error) {
        res.status(500).json({ message: 'Error updating scholarship' });
    }
};

export const deleteScholarship = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await Scholarship.findByIdAndDelete(id);
        res.json({ message: 'Scholarship deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting scholarship' });
    }
};
