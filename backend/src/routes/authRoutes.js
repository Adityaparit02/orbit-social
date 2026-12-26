import { Router } from 'express';
import { login, me, signup } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, signupSchema } from './schemas.js';

export const authRoutes = Router();

authRoutes.post('/signup', authLimiter, validate(signupSchema), signup);
authRoutes.post('/login', authLimiter, validate(loginSchema), login);
authRoutes.get('/me', requireAuth, me);
