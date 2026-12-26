import { imageSize } from 'image-size';
import multer from 'multer';
import { HttpError } from '../utils/httpError.js';

const CONTENT_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const receiveImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
}).single('image');

/** Reads the real file type from the bytes; a file name or header can lie. */
function inspectImage(req, _res, next) {
  if (!req.file) return next();
  let info;
  try {
    info = imageSize(req.file.buffer);
  } catch {
    info = null;
  }
  const contentType = CONTENT_TYPES[info?.type];
  if (!contentType) throw new HttpError(400, 'Choose a JPG, PNG, WebP or GIF image');
  req.image = {
    data: req.file.buffer,
    contentType,
    width: info.width,
    height: info.height,
  };
  return next();
}

export const uploadImage = [receiveImage, inspectImage];
