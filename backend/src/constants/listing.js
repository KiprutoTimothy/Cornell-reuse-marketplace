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

module.exports = { CATEGORIES, CONDITIONS, STATUSES, LIMITS };
