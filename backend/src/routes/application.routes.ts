import { Router } from 'express';
import { createApplication, getApplications, updateApplicationStatus } from '../controllers/application.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate, applicationSchema, statusUpdateSchema } from '../middlewares/validate.middleware';

const router = Router();

router.post('/', authenticate, validate(applicationSchema), createApplication);
router.get('/', authenticate, getApplications);
router.patch('/:id/status', authenticate, validate(statusUpdateSchema), updateApplicationStatus);

export default router;
