import { Router } from 'express';
import { addBankDetail, getBankDetails } from '../controllers/bank.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validate, bankDetailSchema } from '../middlewares/validate.middleware';

const router = Router();

router.post('/', authenticate, validate(bankDetailSchema), addBankDetail);
router.get('/', authenticate, getBankDetails);

export default router;
