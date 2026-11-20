// Validation for listing create/update request bodies (Backend 2).
// Pure functions: no Express, no Prisma. Each returns
//   { data, errors }
// where `data` holds the cleaned values (strings trimmed) and `errors` is a
// list of { field, message }. Every problem is reported, not just the first.
const { CATEGORIES, CONDITIONS, STATUSES, LIMITS } = require('../constants/listing');

const CREATE_FIELDS = ['title', 'description', 'category', 'condition', 'price', 'location'];
const CREATE_REQUIRED = ['title', 'category', 'condition', 'price'];
const UPDATE_FIELDS = [...CREATE_FIELDS, 'status'];
const SERVER_FIELDS = ['id', 'sellerId', 'createdAt', 'updatedAt'];

// Each checker takes a value and returns { value } or { error }.
function text(label, { min = 0, max }) {
  return (v) => {
    if (typeof v !== 'string') return { error: `${label} must be a string.` };
    const value = v.trim();
    if (value.length < min) return { error: `${label} is required.` };
    if (value.length > max) return { error: `${label} must be at most ${max} characters.` };
    return { value };
  };
}

function oneOf(label, allowed) {
  return (v) =>
    typeof v === 'string' && allowed.includes(v)
      ? { value: v }
      : { error: `${label} must be one of: ${allowed.join(', ')}.` };
}

function price(v) {
  const { PRICE_MIN: lo, PRICE_MAX: hi } = LIMITS;
  const message = `Price must be a number between ${lo} and ${hi} with at most 2 decimal places.`;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) return { error: message };
  const cents = v * 100;
  if (Math.abs(cents - Math.round(cents)) > 1e-6) return { error: message };
  return { value: v };
}

const CHECKS = {
  title: text('Title', { min: 1, max: LIMITS.TITLE_MAX }),
  description: text('Description', { max: LIMITS.DESCRIPTION_MAX }),
  category: oneOf('Category', CATEGORIES),
  condition: oneOf('Condition', CONDITIONS),
  price,
  location: text('Location', { max: LIMITS.LOCATION_MAX }),
  status: oneOf('Status', STATUSES),
};

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function validate(body, { allowed, required, isCreate }) {
  if (!isPlainObject(body)) {
    return { data: {}, errors: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }

  const data = {};
  const errors = [];

  for (const field of allowed) {
    if (body[field] === undefined) {
      if (required.includes(field)) errors.push({ field, message: `${capitalize(field)} is required.` });
      continue;
    }
    const result = CHECKS[field](body[field]);
    if (result.error) errors.push({ field, message: result.error });
    else data[field] = result.value;
  }

  for (const field of Object.keys(body)) {
    if (allowed.includes(field)) continue;
    let message = 'Unknown field.';
    if (SERVER_FIELDS.includes(field)) message = `${field} is set by the server and cannot be sent.`;
    else if (field === 'photos') message = 'Photos are uploaded separately with POST /api/listings/:id/photos.';
    else if (isCreate && field === 'status') message = 'Status cannot be set when creating a listing.';
    errors.push({ field, message });
  }

  if (!isCreate && Object.keys(body).length === 0) {
    errors.push({ field: 'body', message: 'Provide at least one field to update.' });
  }

  return { data, errors };
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function validateCreateListing(body) {
  return validate(body, { allowed: CREATE_FIELDS, required: CREATE_REQUIRED, isCreate: true });
}

function validateUpdateListing(body) {
  return validate(body, { allowed: UPDATE_FIELDS, required: [], isCreate: false });
}

module.exports = { validateCreateListing, validateUpdateListing };
