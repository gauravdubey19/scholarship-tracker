import { Router } from 'express';
import {
    getAdminStats,
    getScraperLogs,
    getAllUsers,
    adminCreateScholarship,
    adminDeleteScholarship,
    adminGetScholarships,
    triggerScraper,
    adminGetPendingDocuments,
    adminGetAllApplications,
    adminAdvanceApplicationStatus,
    adminReleaseFunds,
    adminGetStudentsWithDocuments,
    getApplicationTracking
} from '../controllers/admin.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.get('/stats', authenticate, getAdminStats);
router.get('/scraper-logs', authenticate, getScraperLogs);
router.get('/users', authenticate, getAllUsers);
router.get('/scholarships', authenticate, adminGetScholarships);
router.post('/scholarships', authenticate, adminCreateScholarship);
router.delete('/scholarships/:id', authenticate, adminDeleteScholarship);

// Verification and Applications lifecycle
router.get('/documents/pending', authenticate, adminGetPendingDocuments);
router.get('/students/documents', authenticate, adminGetStudentsWithDocuments);
router.get('/applications', authenticate, adminGetAllApplications);
router.get('/applications/:id/tracking', authenticate, getApplicationTracking);
router.patch('/applications/:id/status', authenticate, adminAdvanceApplicationStatus);
router.post('/applications/:id/release-funds', authenticate, adminReleaseFunds);
router.post('/scraper/trigger', authenticate, triggerScraper);

export default router;

