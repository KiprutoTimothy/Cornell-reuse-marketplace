// Listing creation and management (Backend 2): create, update, delete.
// Takes the logged-in user's id and the raw request body, applies the
// business rules, and throws AppError for expected failures.
//
// Order of checks (see docs/api-contracts.md):
//   404 LISTING_NOT_FOUND → 403 FORBIDDEN → 400 VALIDATION_ERROR
// so a non-owner learns nothing about whether their body was valid.
const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const { validateCreateListing, validateUpdateListing } = require('../validators/listingValidator');

// Prisma error codes we expect and translate.
const RECORD_NOT_FOUND = 'P2025'; // update/delete target vanished (e.g. deleted concurrently)
const FOREIGN_KEY_FAILED = 'P2003'; // sellerId doesn't match any user

const notFound = () => new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');

function throwIfInvalid(errors) {
  if (errors.length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid listing data.', errors);
  }
}

async function findOwnedListing(userId, listingId) {
  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing) throw notFound();
  if (listing.sellerId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'You can only change your own listings.');
  }
  return listing;
}

async function createListing(userId, body) {
  const { data, errors } = validateCreateListing(body);
  throwIfInvalid(errors);

  try {
    // sellerId always comes from the logged-in user, never from the body.
    return await prisma.listing.create({ data: { ...data, sellerId: userId } });
  } catch (err) {
    if (err.code === FOREIGN_KEY_FAILED) {
      throw new AppError(401, 'UNAUTHENTICATED', 'Your account could not be found. Please log in again.');
    }
    throw err;
  }
}

async function updateListing(userId, listingId, body) {
  await findOwnedListing(userId, listingId);
  const { data, errors } = validateUpdateListing(body);
  throwIfInvalid(errors);

  try {
    return await prisma.listing.update({ where: { id: listingId }, data });
  } catch (err) {
    if (err.code === RECORD_NOT_FOUND) throw notFound();
    throw err;
  }
}

async function deleteListing(userId, listingId) {
  await findOwnedListing(userId, listingId);

  try {
    await prisma.listing.delete({ where: { id: listingId } });
  } catch (err) {
    if (err.code === RECORD_NOT_FOUND) throw notFound();
    throw err;
  }
}

module.exports = { createListing, updateListing, deleteListing };
