import { Response } from 'express';
import Document from '../models/Document.model';
import Application from '../models/Application.model';
import Scholarship from '../models/Scholarship.model';
import Notification from '../models/Notification.model';
import CalendarEvent from '../models/CalendarEvent.model';
import User from '../models/User.model';
import { AuthRequest } from '../middlewares/auth.middleware';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary using env vars
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Allowed MIME types for document uploads
const ALLOWED_MIME_PREFIXES = ['data:application/pdf', 'data:image/jpeg', 'data:image/jpg', 'data:image/png'];
const MAX_BASE64_BYTES = 7 * 1024 * 1024; // ~5 MB file + base64 overhead

export const uploadDocument = async (req: AuthRequest, res: Response) => {
    try {
        const scholarship_id = String(req.body.scholarship_id);
        const application_id = String(req.body.application_id);
        const document_type = String(req.body.document_type);
        const raw_file_url = String(req.body.file_url);
        const user_id = req.user!.id;

        // Security: validate MIME type from base64 data URI prefix
        if (!ALLOWED_MIME_PREFIXES.some(prefix => raw_file_url.startsWith(prefix))) {
            return res.status(400).json({ message: 'Invalid file type. Only PDF, JPG, and PNG are allowed.' });
        }

        // Security: validate file size
        if (raw_file_url.length > MAX_BASE64_BYTES) {
            return res.status(400).json({ message: 'File size exceeds 5 MB limit.' });
        }

        // Sanitize document_type to prevent injection
        const safe_document_type = document_type.replace(/[^a-zA-Z0-9 _\-]/g, '').slice(0, 100);

        // Ensure application belongs to user
        const application = await Application.findById(application_id);

        if (!application || application.user_id !== user_id) {
            return res.status(404).json({ message: 'Application not found' });
        }

        // Upload to Cloudinary if configured, otherwise fall back to base64 storage (dev mode)
        let file_url = raw_file_url;

        if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
            const uploadResult = await cloudinary.uploader.upload(raw_file_url, {
                folder: `scholarship-docs/${user_id}`,
                resource_type: 'auto',
                public_id: `${application_id}_${safe_document_type.replace(/\s+/g, '_')}_${Date.now()}`,
                overwrite: true,
            });
            file_url = uploadResult.secure_url;
        }

        // Check if document already exists
        const existingDoc = await Document.findOne({
            application_id,
            document_type: safe_document_type
        });

        let document;
        if (existingDoc) {
            document = await Document.findByIdAndUpdate(
                existingDoc._id,
                {
                    file_url,
                    status: 'pending_verification',
                    uploaded_at: new Date(),
                    verified_by_admin: false,
                    admin_notes: undefined
                },
                { new: true }
            );
        } else {
            document = await Document.create({
                user_id,
                scholarship_id,
                application_id,
                document_type: safe_document_type,
                file_url,
                status: 'pending_verification'
            });
        }

        // Check if all required docs are submitted
        const scholarship = await Scholarship.findById(scholarship_id);
        const requiredDocs = scholarship?.required_documents
            ? JSON.parse(scholarship.required_documents)
            : [];

        const allUploadedDocs = await Document.find({ application_id });
        const uploadedTypes = allUploadedDocs.map(d => d.document_type);
        const allRequiredUploaded = requiredDocs.every((reqDoc: string) => uploadedTypes.includes(reqDoc));

        if (allRequiredUploaded && application.status === 'submitted') {
            await Application.findByIdAndUpdate(application_id, { status: 'document_verification' });
        }

        res.status(200).json(document);
    } catch (error) {
        console.error('Error uploading document:', error);
        res.status(500).json({ message: 'Error uploading document' });
    }
};

export const getApplicationDocuments = async (req: AuthRequest, res: Response) => {
    try {
        const appId = String(req.params.appId);
        const user_id = req.user!.id;

        // If not admin, check ownership
        const user = await User.findById(user_id);
        const application = await Application.findById(appId);

        if (!application) {
            return res.status(404).json({ message: 'Application not found' });
        }

        if (user?.role !== 'ADMIN' && application.user_id !== user_id) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        const documents = await Document.find({ application_id: appId }).sort({ uploaded_at: -1 });

        res.json(documents);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching documents' });
    }
};

export const verifyDocument = async (req: AuthRequest, res: Response) => {
    try {
        const id = String(req.params.id);
        const status = String(req.body.status);
        const admin_notes = req.body.admin_notes ? String(req.body.admin_notes) : undefined;
        const admin_id = req.user!.id;

        const admin = await User.findById(admin_id);
        if (admin?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Admin access required' });
        }

        const document = await Document.findByIdAndUpdate(
            id,
            {
                status,
                verified_by_admin: status === 'verified',
                admin_notes,
                verified_by: req.user!.id,
                verification_timestamp: new Date()
            },
            { new: true }
        );

        if (!document) {
            return res.status(404).json({ message: 'Document not found' });
        }

        const application = await Application.findById(document.application_id);
        const scholarship = await Scholarship.findById(document.scholarship_id);
        const user = await User.findById(document.user_id);

        if (!application) {
            return res.status(404).json({ message: 'Application not found' });
        }

        // Add notification for the document status change
        await Notification.create({
            user_id: document.user_id,
            type: 'DOCUMENT_UPDATE',
            message: `Your document '${document.document_type}' for ${scholarship?.title} was marked as: ${status.replace('_', ' ')}. ${admin_notes ? 'Notes: ' + admin_notes : ''}`,
            scheduled_time: new Date()
        });

        // Check if ALL documents are verified to advance pipeline
        if (status === 'verified') {
            const requiredDocs = scholarship?.required_documents
                ? JSON.parse(scholarship.required_documents)
                : [];

            const allDocs = await Document.find({ application_id: document.application_id });
            const verifiedTypes = allDocs.filter(d => d.status === 'verified').map(d => d.document_type);
            const allRequiredVerified = requiredDocs.every((reqDoc: string) => verifiedTypes.includes(reqDoc));

            if (allRequiredVerified && application.status === 'document_verification') {
                await Application.findByIdAndUpdate(document.application_id, { status: 'bank_verification' });

                await Notification.create({
                    user_id: document.user_id,
                    type: 'PIPELINE_UPDATE',
                    message: `All documents verified! Your application for ${scholarship?.title} has moved to Bank Verification.`,
                    scheduled_time: new Date()
                });

                await CalendarEvent.create({
                    type: 'verification',
                    title: `Documents Verified: ${user?.name} (${scholarship?.title})`,
                    date: new Date(),
                    user_id: document.user_id
                });
            }
        }

        res.json(document);
    } catch (error) {
        console.error('Error verifying document:', error);
        res.status(500).json({ message: 'Error verifying document' });
    }
};
