import { Router } from 'express';
import { getScholarships, createScholarship, updateScholarship, deleteScholarship } from '../controllers/scholarship.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate, scholarshipSchema } from '../middlewares/validate.middleware';

const router = Router();

router.get('/', authenticate, getScholarships);
router.post('/', authenticate, validate(scholarshipSchema), createScholarship);
router.put('/:id', authenticate, updateScholarship);
router.delete('/:id', authenticate, deleteScholarship);

export default router;
