import { Router } from 'express';
import { getSuccessRate, getAnalyticsStats, getMonthlyTrend, getTopScholarships, getAdminAnalytics } from '../controllers/analytics.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.get('/success-rate', authenticate, getSuccessRate);
router.get('/stats', authenticate, getAnalyticsStats);
router.get('/monthly-trend', authenticate, getMonthlyTrend);
router.get('/top-scholarships', authenticate, getTopScholarships);
router.get('/admin', authenticate, getAdminAnalytics);

export default router;
