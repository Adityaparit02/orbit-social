import { z } from 'zod';
import { FEED_SORTS } from '../utils/feed.js';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const email = z.string('Enter your email').trim().toLowerCase().pipe(z.email('Enter a valid email address'));

export const signupSchema = z.object({
  username: z
    .string('Choose a username')
    .trim()
    .min(3, 'Username needs at least 3 characters')
    .max(20, 'Username can have at most 20 characters')
    .regex(/^\w+$/, 'Use only letters, numbers and underscores'),
  email,
  password: z
    .string('Choose a password')
    .min(8, 'Password needs at least 8 characters')
    // bcrypt ignores everything after 72 bytes, so longer input is refused.
    .refine((value) => Buffer.byteLength(value) <= 72, 'Password is too long'),
});

export const loginSchema = z.object({
  email,
  password: z.string('Enter your password').min(1, 'Enter your password'),
});

export const feedQuerySchema = z.object({
  sort: z.enum(FEED_SORTS).default('latest'),
  cursor: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(30).default(10),
  mine: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
});

export const postBodySchema = z.object({
  text: z.string().trim().max(1000, 'A post can have at most 1000 characters').default(''),
});

export const commentBodySchema = z.object({
  text: z
    .string('Write a comment first')
    .trim()
    .min(1, 'Write a comment first')
    .max(500, 'A comment can have at most 500 characters'),
});

export const commentsQuerySchema = z.object({ before: objectId.optional() });
export const postParamsSchema = z.object({ id: objectId });
export const commentParamsSchema = z.object({ id: objectId, commentId: objectId });
