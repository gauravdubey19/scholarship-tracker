import { Router } from 'express';
import { uploadDocument, getApplicationDocuments, verifyDocument } from '../controllers/document.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.post('/upload', authenticate, uploadDocument);
router.get('/application/:appId', authenticate, getApplicationDocuments);
router.patch('/:id/verify', authenticate, verifyDocument);

export default router;
