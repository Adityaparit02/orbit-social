import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const limiter = (windowMinutes, limit, error) =>
  rateLimit({
    windowMs: windowMinutes * 60_000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => env.isTest,
    message: { error },
  });

export const authLimiter = limiter(15, 30, 'Too many attempts. Please try again in a few minutes');
export const writeLimiter = limiter(1, 90, 'You are doing that too fast. Please slow down');
