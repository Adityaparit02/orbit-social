import multer from 'multer';
import { HttpError } from '../utils/httpError.js';

export const notFound = (req, _res, next) =>
  next(new HttpError(404, `No route for ${req.method} ${req.path}`));

function toHttpError(err) {
  if (err instanceof HttpError) return err;
  if (err instanceof multer.MulterError) {
    return err.code === 'LIMIT_FILE_SIZE'
      ? new HttpError(413, 'That image is too large. The limit is 2 MB')
      : new HttpError(400, 'That upload could not be read');
  }
  if (err.name === 'ValidationError') {
    return new HttpError(400, Object.values(err.errors)[0].message);
  }
  if (err.type === 'entity.parse.failed') return new HttpError(400, 'Invalid JSON');
  return null;
}

// Express recognises an error handler by its four parameters.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  const known = toHttpError(err);
  if (!known) console.error(err); // details go to the log, not to the client
  res.status(known?.status ?? 500).json({
    error: known?.message ?? 'Something went wrong on our side. Please try again',
    ...(known?.fields && { fields: known.fields }),
  });
}
