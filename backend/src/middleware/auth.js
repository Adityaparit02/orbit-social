import { HttpError } from '../utils/httpError.js';
import { readToken } from '../utils/token.js';

const bearerToken = (req) => req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];

export function requireAuth(req, _res, next) {
  const token = bearerToken(req);
  if (!token) throw new HttpError(401, 'Please log in to continue');
  try {
    req.user = readToken(token);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again');
  }
  next();
}

/** For public routes that show a little more (such as your own likes) to members. */
export function optionalAuth(req, res, next) {
  if (!bearerToken(req)) return next();
  return requireAuth(req, res, next);
}
