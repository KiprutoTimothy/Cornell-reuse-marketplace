import { MAX_PHOTOS, MAX_FILE_BYTES, ALLOWED_PHOTO_TYPES } from '../constants/listings';

// Returns an error string, or '' if OK
export function validatePhotos(files, alreadyUploaded = 0) {
  if (alreadyUploaded + files.length > MAX_PHOTOS) {
    return `A listing can have at most ${MAX_PHOTOS} photos (you can add ${MAX_PHOTOS - alreadyUploaded} more).`;
  }
  for (const f of files) {
    if (!ALLOWED_PHOTO_TYPES.includes(f.type)) return `${f.name}: only JPEG, PNG or WebP images are allowed.`;
    if (f.size > MAX_FILE_BYTES) return `${f.name}: each photo must be 5 MB or smaller.`;
  }
  return '';
}