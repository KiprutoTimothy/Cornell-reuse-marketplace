// Parses a positive integer id from a URL parameter, or throws 400 INVALID_ID.
// Same rules as Backend 2's parseId in listingManagementController.js.
const AppError = require('./AppError');

function parseId(raw, label = 'Listing') {
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', `${label} id must be a positive integer.`);
  }
  return id;
}

module.exports = { parseId };
