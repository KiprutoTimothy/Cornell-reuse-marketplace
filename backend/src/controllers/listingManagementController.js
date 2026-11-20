// HTTP layer for listing creation and management (Backend 2).
// Reads the request, calls the service, sends the response. Errors thrown
// here or in the service go to the shared error handler (Express 5 forwards
// errors from async handlers automatically).
const AppError = require('../utils/AppError');
const service = require('../services/listingManagementService');

function parseId(raw, label = 'Listing') {
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', `${label} id must be a positive integer.`);
  }
  return id;
}

const parseListingId = (raw) => parseId(raw, 'Listing');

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

// Middleware for photo uploads: checks the id and ownership BEFORE any file is
// written, and hands the listing to the upload step as req.listing.
async function loadOwnedListing(req, res, next) {
  const id = parseListingId(req.params.id);
  req.listing = await service.getOwnedListing(req.user.id, id);
  next();
}

async function addPhotos(req, res) {
  const listing = await service.addPhotos(req.user.id, req.listing.id, req.files);
  res.status(201).json({ listing });
}

async function deletePhoto(req, res) {
  const listingId = parseListingId(req.params.id);
  const photoId = parseId(req.params.photoId, 'Photo');
  await service.deletePhoto(req.user.id, listingId, photoId);
  res.status(204).end();
}

module.exports = {
  createListing,
  updateListing,
  deleteListing,
  loadOwnedListing,
  addPhotos,
  deletePhoto,
  parseListingId,
};
