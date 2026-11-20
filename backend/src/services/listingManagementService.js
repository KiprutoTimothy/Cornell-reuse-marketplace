// Listing creation and management (Backend 2): create, update, delete, and
// add/remove photos. Takes the logged-in user's id and the raw request input,
// applies the business rules, and throws AppError for expected failures.
//
// Order of checks (see docs/api-contracts.md):
//   404 LISTING_NOT_FOUND → 403 FORBIDDEN → 400 VALIDATION_ERROR
// so a non-owner learns nothing about whether their body was valid.
const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const { PHOTOS } = require('../constants/listing');
const { urlFor, hasImageSignature, removePhotoFiles } = require('../utils/photoStorage');
const { validateCreateListing, validateUpdateListing } = require('../validators/listingValidator');

// Prisma error codes we expect and translate.
const RECORD_NOT_FOUND = 'P2025'; // update/delete target vanished (e.g. deleted concurrently)
const FOREIGN_KEY_FAILED = 'P2003'; // sellerId doesn't match any user

// Every listing returned by this service includes its photos, in display order.
// Backend 1 can reuse this so all listing responses have the same shape.
const LISTING_INCLUDE = Object.freeze({
  photos: { select: { id: true, url: true, position: true }, orderBy: { position: 'asc' } },
});

const notFound = () => new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');

function throwIfInvalid(errors) {
  if (errors.length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid listing data.', errors);
  }
}

function photoError(message) {
  return new AppError(400, 'VALIDATION_ERROR', 'Invalid photo upload.', [{ field: PHOTOS.FIELD_NAME, message }]);
}

async function getOwnedListing(userId, listingId) {
  const listing = await prisma.listing.findUnique({ where: { id: listingId }, include: LISTING_INCLUDE });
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
    return await prisma.listing.create({ data: { ...data, sellerId: userId }, include: LISTING_INCLUDE });
  } catch (err) {
    if (err.code === FOREIGN_KEY_FAILED) {
      throw new AppError(401, 'UNAUTHENTICATED', 'Your account could not be found. Please log in again.');
    }
    throw err;
  }
}

async function updateListing(userId, listingId, body) {
  await getOwnedListing(userId, listingId);
  const { data, errors } = validateUpdateListing(body);
  throwIfInvalid(errors);

  try {
    return await prisma.listing.update({ where: { id: listingId }, data, include: LISTING_INCLUDE });
  } catch (err) {
    if (err.code === RECORD_NOT_FOUND) throw notFound();
    throw err;
  }
}

async function deleteListing(userId, listingId) {
  const listing = await getOwnedListing(userId, listingId);

  try {
    await prisma.listing.delete({ where: { id: listingId } }); // photo rows cascade
  } catch (err) {
    if (err.code === RECORD_NOT_FOUND) throw notFound();
    throw err;
  }
  await removePhotoFiles(listing.photos.map((p) => p.url));
}

// `files` are the already-saved uploads (multer's req.files). Any failure
// removes them from disk so nothing is orphaned.
async function addPhotos(userId, listingId, files) {
  const uploaded = Array.isArray(files) ? files : [];
  try {
    const listing = await getOwnedListing(userId, listingId);
    if (uploaded.length === 0) {
      throw photoError(`Attach at least one photo in the "${PHOTOS.FIELD_NAME}" form field.`);
    }

    const fakes = [];
    for (const file of uploaded) {
      if (!(await hasImageSignature(file.path, file.mimetype))) fakes.push(file.originalname);
    }
    if (fakes.length > 0) {
      throw photoError(`Not a valid image file: ${fakes.map((n) => `"${n}"`).join(', ')}.`);
    }

    // Re-checked here in case two uploads ran at the same time.
    if (listing.photos.length + uploaded.length > PHOTOS.MAX_PER_LISTING) {
      throw photoError(`A listing can have at most ${PHOTOS.MAX_PER_LISTING} photos.`);
    }

    const start = listing.photos.reduce((max, p) => Math.max(max, p.position + 1), 0);
    return await prisma.listing.update({
      where: { id: listingId },
      data: {
        photos: { create: uploaded.map((f, i) => ({ url: urlFor(f.filename), position: start + i })) },
      },
      include: LISTING_INCLUDE,
    });
  } catch (err) {
    await removePhotoFiles(uploaded.map((f) => urlFor(f.filename)));
    if (err.code === RECORD_NOT_FOUND) throw notFound();
    throw err;
  }
}

async function deletePhoto(userId, listingId, photoId) {
  const listing = await getOwnedListing(userId, listingId);
  const photo = listing.photos.find((p) => p.id === photoId);
  const photoNotFound = () => new AppError(404, 'PHOTO_NOT_FOUND', 'Photo not found on this listing.');
  if (!photo) throw photoNotFound();

  try {
    await prisma.listingPhoto.delete({ where: { id: photoId } });
  } catch (err) {
    if (err.code === RECORD_NOT_FOUND) throw photoNotFound();
    throw err;
  }
  await removePhotoFiles([photo.url]);
}

module.exports = {
  LISTING_INCLUDE,
  getOwnedListing,
  createListing,
  updateListing,
  deleteListing,
  addPhotos,
  deletePhoto,
};
