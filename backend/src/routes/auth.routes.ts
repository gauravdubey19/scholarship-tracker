import { Router } from 'express';
import { register, login, getMe, updateProfile } from '../controllers/auth.controller';
import { validate, registerSchema, loginSchema } from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', authenticate, getMe);
router.patch('/profile', authenticate, updateProfile);

export default router;
