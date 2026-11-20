// Receives listing photo files (Backend 2). Runs after the ownership check,
// which sets req.listing, so non-owners never get files written to disk.
// Saves up to the listing's remaining photo slots into UPLOAD_DIR under random
// names, then sets req.files. Upload problems become 400 VALIDATION_ERROR.
const crypto = require('node:crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');
const { PHOTOS } = require('../constants/listing');
const { UPLOAD_DIR, urlFor, removePhotoFiles } = require('../utils/photoStorage');

const { FIELD_NAME, MAX_PER_LISTING, MAX_FILE_BYTES, TYPES } = PHOTOS;
const MAX_MB = MAX_FILE_BYTES / (1024 * 1024);

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  // Never use the client's file name: random name + extension from the type.
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + TYPES[file.mimetype]),
});

function photoError(message) {
  return new AppError(400, 'VALIDATION_ERROR', 'Invalid photo upload.', [{ field: FIELD_NAME, message }]);
}

function fileFilter(req, file, cb) {
  if (TYPES[file.mimetype]) return cb(null, true);
  return cb(photoError(`"${file.originalname}" is not a JPEG, PNG or WebP image.`));
}

function tooManyMessage(remaining) {
  return remaining === 1
    ? `A listing can have at most ${MAX_PER_LISTING} photos. This one has room for 1 more.`
    : `A listing can have at most ${MAX_PER_LISTING} photos. This one has room for ${remaining} more.`;
}

function translateError(err, remaining) {
  if (err instanceof AppError) return err;
  if (err instanceof multer.MulterError) {
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        return photoError(`Each photo must be ${MAX_MB} MB or smaller.`);
      case 'LIMIT_FILE_COUNT':
        return photoError(tooManyMessage(remaining));
      case 'LIMIT_UNEXPECTED_FILE':
        return err.field === FIELD_NAME
          ? photoError(tooManyMessage(remaining))
          : photoError(`Send photos in the "${FIELD_NAME}" form field, not "${err.field}".`);
      default:
        return photoError('The upload could not be processed.');
    }
  }
  // System errors (disk full, permissions) stay unexpected → 500.
  if (typeof err.code === 'string' && err.code.startsWith('E')) return err;
  // Anything else comes from a malformed multipart body.
  return photoError('The upload could not be read. Send the photos as multipart/form-data.');
}

function uploadPhotos(req, res, next) {
  const remaining = MAX_PER_LISTING - req.listing.photos.length;
  if (remaining <= 0) {
    return next(photoError(`This listing already has the maximum of ${MAX_PER_LISTING} photos.`));
  }

  const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_BYTES, files: remaining },
  }).array(FIELD_NAME, remaining);

  return upload(req, res, async (err) => {
    if (!err) return next();
    // Don't leave partial uploads behind.
    if (Array.isArray(req.files)) await removePhotoFiles(req.files.map((f) => urlFor(f.filename)));
    return next(translateError(err, remaining));
  });
}

module.exports = uploadPhotos;
