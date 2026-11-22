// Backend 1: thin HTTP controllers for public listing read endpoints.
const service = require('../services/listingService');
const AppError = require('../utils/AppError');

async function browseListings(req, res) {
  res.json(await service.browseListings(req.query));
}

async function getListing(req, res) {
  const raw = req.params.id;
  const id = /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(id) || id <= 0) throw new AppError(400, 'INVALID_ID', 'Listing id must be a positive integer.');
  res.json({ listing: await service.getListing(id) });
}

module.exports = { browseListings, getListing };
