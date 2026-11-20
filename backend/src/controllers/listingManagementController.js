// HTTP layer for listing creation and management (Backend 2).
// Reads the request, calls the service, sends the response. Errors thrown
// here or in the service go to the shared error handler (Express 5 forwards
// errors from async handlers automatically).
const AppError = require('../utils/AppError');
const service = require('../services/listingManagementService');

function parseListingId(raw) {
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', 'Listing id must be a positive integer.');
  }
  return id;
}

async function createListing(req, res) {
  const listing = await service.createListing(req.user.id, req.body);
  res.status(201).json({ listing });
}

async function updateListing(req, res) {
  const id = parseListingId(req.params.id);
  const listing = await service.updateListing(req.user.id, id, req.body);
  res.status(200).json({ listing });
}

async function deleteListing(req, res) {
  const id = parseListingId(req.params.id);
  await service.deleteListing(req.user.id, id);
  res.status(204).end();
}

module.exports = { createListing, updateListing, deleteListing, parseListingId };
