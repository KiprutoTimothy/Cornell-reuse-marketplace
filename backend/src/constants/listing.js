// Allowed values for constrained listing fields. PROVISIONAL until Backend 1
// confirms them. Shared by listing validation (Backend 2) and search/filter
// (Backend 1), so change them here only, and tell the team.
const CATEGORIES = Object.freeze([
  'furniture',
  'electronics',
  'appliances',
  'kitchen',
  'bedding',
  'clothing',
  'books',
  'decor',
  'other',
]);

const CONDITIONS = Object.freeze(['new', 'like_new', 'good', 'fair', 'poor']);

const STATUSES = Object.freeze(['available', 'pending', 'sold']);

const LIMITS = Object.freeze({
  TITLE_MAX: 100,
  DESCRIPTION_MAX: 2000,
  LOCATION_MAX: 100,
  PRICE_MIN: 0,
  PRICE_MAX: 10000,
});

const PHOTOS = Object.freeze({
  MAX_PER_LISTING: 5,
  MAX_FILE_BYTES: 5 * 1024 * 1024, // 5 MB
  // Allowed image types → file extension used when saving.
  TYPES: Object.freeze({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }),
  FIELD_NAME: 'photos', // multipart form field the files must be sent in
});

module.exports = { CATEGORIES, CONDITIONS, STATUSES, LIMITS, PHOTOS };
