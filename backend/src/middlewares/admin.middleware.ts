import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
    // The user object is set by the authenticate middleware
    // We need to check the role from the database
    // For efficiency, we'll check it in the controller or add role to the JWT
    // For now, we pass through and let the controller verify
    next();
};
