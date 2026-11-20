jest.mock('../src/lib/prisma', () => ({
  listing: {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  listingPhoto: { delete: jest.fn() },
}));

// No real files in unit tests: the storage helpers are test doubles.
jest.mock('../src/utils/photoStorage', () => ({
  urlFor: (filename) => `/uploads/${filename}`,
  hasImageSignature: jest.fn(),
  removePhotoFiles: jest.fn(),
}));

const prisma = require('../src/lib/prisma');
const storage = require('../src/utils/photoStorage');
const AppError = require('../src/utils/AppError');
const service = require('../src/services/listingManagementService');

const { LISTING_INCLUDE } = service;
const OWNER = 1;
const OTHER = 2;
const existing = { id: 10, sellerId: OWNER, title: 'Lamp', status: 'available', photos: [] };
const validBody = { title: 'Lamp', category: 'furniture', condition: 'good', price: 5 };
const prismaError = (code) => Object.assign(new Error(`prisma ${code}`), { code });

beforeEach(() => jest.resetAllMocks());

// Runs fn and returns the AppError it throws (fails the test otherwise).
async function appErrorFrom(fn) {
  try {
    await fn();
  } catch (err) {
    expect(err).toBeInstanceOf(AppError);
    return err;
  }
  throw new Error('expected an AppError to be thrown');
}

describe('createListing', () => {
  test('creates the listing with sellerId from the logged-in user', async () => {
    prisma.listing.create.mockResolvedValue({ id: 1, ...validBody, sellerId: OWNER });
    const listing = await service.createListing(OWNER, validBody);
    expect(prisma.listing.create).toHaveBeenCalledWith({
      data: { ...validBody, sellerId: OWNER },
      include: LISTING_INCLUDE,
    });
    expect(listing.id).toBe(1);
  });

  test('a sellerId in the body is rejected, never used', async () => {
    const err = await appErrorFrom(() => service.createListing(OWNER, { ...validBody, sellerId: OTHER }));
    expect(err.status).toBe(400);
    expect(prisma.listing.create).not.toHaveBeenCalled();
  });

  test('invalid body throws VALIDATION_ERROR with details and does not touch the DB', async () => {
    const err = await appErrorFrom(() => service.createListing(OWNER, { title: '' }));
    expect(err).toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
    expect(err.details.map((d) => d.field)).toEqual(['title', 'category', 'condition', 'price']);
    expect(prisma.listing.create).not.toHaveBeenCalled();
  });

  test('unknown user (foreign key failure) becomes 401', async () => {
    prisma.listing.create.mockRejectedValue(prismaError('P2003'));
    const err = await appErrorFrom(() => service.createListing(999, validBody));
    expect(err).toMatchObject({ status: 401, code: 'UNAUTHENTICATED' });
  });

  test('unexpected database errors are rethrown unchanged (become 500)', async () => {
    const dbError = new Error('disk I/O error');
    prisma.listing.create.mockRejectedValue(dbError);
    await expect(service.createListing(OWNER, validBody)).rejects.toBe(dbError);
  });
});

describe('updateListing', () => {
  test('owner can update; only the sent fields are passed to the DB', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    prisma.listing.update.mockResolvedValue({ ...existing, price: 3 });
    const listing = await service.updateListing(OWNER, 10, { price: 3 });
    expect(prisma.listing.findUnique).toHaveBeenCalledWith({ where: { id: 10 }, include: LISTING_INCLUDE });
    expect(prisma.listing.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { price: 3 },
      include: LISTING_INCLUDE,
    });
    expect(listing.price).toBe(3);
  });

  test('status-only update', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    prisma.listing.update.mockResolvedValue({ ...existing, status: 'sold' });
    await service.updateListing(OWNER, 10, { status: 'sold' });
    expect(prisma.listing.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { status: 'sold' },
      include: LISTING_INCLUDE,
    });
  });

  test('missing listing → 404', async () => {
    prisma.listing.findUnique.mockResolvedValue(null);
    const err = await appErrorFrom(() => service.updateListing(OWNER, 99, { price: 3 }));
    expect(err).toMatchObject({ status: 404, code: 'LISTING_NOT_FOUND' });
    expect(prisma.listing.update).not.toHaveBeenCalled();
  });

  test('non-owner → 403 and no update', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    const err = await appErrorFrom(() => service.updateListing(OTHER, 10, { price: 3 }));
    expect(err).toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(prisma.listing.update).not.toHaveBeenCalled();
  });

  test('non-owner with an invalid body still gets 403, not 400', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    const err = await appErrorFrom(() => service.updateListing(OTHER, 10, { price: -1 }));
    expect(err.status).toBe(403);
  });

  test('missing listing with an invalid body gets 404, not 400', async () => {
    prisma.listing.findUnique.mockResolvedValue(null);
    const err = await appErrorFrom(() => service.updateListing(OWNER, 99, {}));
    expect(err.status).toBe(404);
  });

  test('owner with an invalid body → 400 and no update', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    const err = await appErrorFrom(() => service.updateListing(OWNER, 10, {}));
    expect(err).toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
    expect(prisma.listing.update).not.toHaveBeenCalled();
  });

  test('listing deleted between lookup and update (P2025) → 404', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    prisma.listing.update.mockRejectedValue(prismaError('P2025'));
    const err = await appErrorFrom(() => service.updateListing(OWNER, 10, { price: 3 }));
    expect(err.status).toBe(404);
  });

  test('unexpected database errors are rethrown', async () => {
    const dbError = new Error('boom');
    prisma.listing.findUnique.mockRejectedValue(dbError);
    await expect(service.updateListing(OWNER, 10, { price: 3 })).rejects.toBe(dbError);
  });
});

describe('deleteListing', () => {
  test('owner can delete', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    prisma.listing.delete.mockResolvedValue(existing);
    await expect(service.deleteListing(OWNER, 10)).resolves.toBeUndefined();
    expect(prisma.listing.delete).toHaveBeenCalledWith({ where: { id: 10 } });
  });

  test('missing listing → 404', async () => {
    prisma.listing.findUnique.mockResolvedValue(null);
    const err = await appErrorFrom(() => service.deleteListing(OWNER, 99));
    expect(err.status).toBe(404);
    expect(prisma.listing.delete).not.toHaveBeenCalled();
  });

  test('non-owner → 403 and no delete', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    const err = await appErrorFrom(() => service.deleteListing(OTHER, 10));
    expect(err.status).toBe(403);
    expect(prisma.listing.delete).not.toHaveBeenCalled();
  });

  test('listing deleted concurrently (P2025) → 404', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    prisma.listing.delete.mockRejectedValue(prismaError('P2025'));
    const err = await appErrorFrom(() => service.deleteListing(OWNER, 10));
    expect(err.status).toBe(404);
  });

  test("removes the listing's photo files after deleting it", async () => {
    const withPhotos = { ...existing, photos: [{ id: 1, url: '/uploads/a.jpg', position: 0 }] };
    prisma.listing.findUnique.mockResolvedValue(withPhotos);
    prisma.listing.delete.mockResolvedValue(withPhotos);
    await service.deleteListing(OWNER, 10);
    expect(storage.removePhotoFiles).toHaveBeenCalledWith(['/uploads/a.jpg']);
  });

  test('keeps photo files when the delete fails', async () => {
    const withPhotos = { ...existing, photos: [{ id: 1, url: '/uploads/a.jpg', position: 0 }] };
    prisma.listing.findUnique.mockResolvedValue(withPhotos);
    prisma.listing.delete.mockRejectedValue(new Error('boom'));
    await expect(service.deleteListing(OWNER, 10)).rejects.toThrow('boom');
    expect(storage.removePhotoFiles).not.toHaveBeenCalled();
  });
});

describe('addPhotos', () => {
  const file = (name, mimetype = 'image/jpeg') => ({
    filename: `${name}.jpg`,
    originalname: `${name}.jpg`,
    path: `/tmp/${name}.jpg`,
    mimetype,
  });

  test('saves photos after existing ones, in upload order', async () => {
    const listing = { ...existing, photos: [{ id: 1, url: '/uploads/old.jpg', position: 0 }] };
    prisma.listing.findUnique.mockResolvedValue(listing);
    storage.hasImageSignature.mockResolvedValue(true);
    prisma.listing.update.mockResolvedValue({ ...listing, photos: [] });

    await service.addPhotos(OWNER, 10, [file('a'), file('b')]);

    expect(prisma.listing.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: {
        photos: {
          create: [
            { url: '/uploads/a.jpg', position: 1 },
            { url: '/uploads/b.jpg', position: 2 },
          ],
        },
      },
      include: LISTING_INCLUDE,
    });
    expect(storage.removePhotoFiles).not.toHaveBeenCalled();
  });

  test('no files → 400 VALIDATION_ERROR on the photos field', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    const err = await appErrorFrom(() => service.addPhotos(OWNER, 10, undefined));
    expect(err).toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
    expect(err.details[0].field).toBe('photos');
  });

  test('a file whose bytes are not an image → 400, and every uploaded file is removed', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    storage.hasImageSignature.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const err = await appErrorFrom(() => service.addPhotos(OWNER, 10, [file('ok'), file('fake')]));
    expect(err.status).toBe(400);
    expect(err.details[0].message).toMatch(/fake\.jpg/);
    expect(prisma.listing.update).not.toHaveBeenCalled();
    expect(storage.removePhotoFiles).toHaveBeenCalledWith(['/uploads/ok.jpg', '/uploads/fake.jpg']);
  });

  test('going over 5 photos → 400 and files removed', async () => {
    const full = {
      ...existing,
      photos: [0, 1, 2, 3].map((i) => ({ id: i + 1, url: `/uploads/${i}.jpg`, position: i })),
    };
    prisma.listing.findUnique.mockResolvedValue(full);
    storage.hasImageSignature.mockResolvedValue(true);
    const err = await appErrorFrom(() => service.addPhotos(OWNER, 10, [file('a'), file('b')]));
    expect(err.status).toBe(400);
    expect(storage.removePhotoFiles).toHaveBeenCalledWith(['/uploads/a.jpg', '/uploads/b.jpg']);
  });

  test('non-owner → 403 and files removed', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    const err = await appErrorFrom(() => service.addPhotos(OTHER, 10, [file('a')]));
    expect(err.status).toBe(403);
    expect(storage.removePhotoFiles).toHaveBeenCalledWith(['/uploads/a.jpg']);
  });

  test('database failure → rethrown and files removed', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    storage.hasImageSignature.mockResolvedValue(true);
    prisma.listing.update.mockRejectedValue(new Error('disk I/O error'));
    await expect(service.addPhotos(OWNER, 10, [file('a')])).rejects.toThrow('disk I/O error');
    expect(storage.removePhotoFiles).toHaveBeenCalledWith(['/uploads/a.jpg']);
  });
});

describe('deletePhoto', () => {
  const withPhoto = { ...existing, photos: [{ id: 7, url: '/uploads/p.jpg', position: 0 }] };

  test('owner deletes a photo; its file is removed', async () => {
    prisma.listing.findUnique.mockResolvedValue(withPhoto);
    prisma.listingPhoto.delete.mockResolvedValue({});
    await service.deletePhoto(OWNER, 10, 7);
    expect(prisma.listingPhoto.delete).toHaveBeenCalledWith({ where: { id: 7 } });
    expect(storage.removePhotoFiles).toHaveBeenCalledWith(['/uploads/p.jpg']);
  });

  test('photo not on this listing → 404 PHOTO_NOT_FOUND', async () => {
    prisma.listing.findUnique.mockResolvedValue(withPhoto);
    const err = await appErrorFrom(() => service.deletePhoto(OWNER, 10, 99));
    expect(err).toMatchObject({ status: 404, code: 'PHOTO_NOT_FOUND' });
    expect(prisma.listingPhoto.delete).not.toHaveBeenCalled();
  });

  test('non-owner → 403', async () => {
    prisma.listing.findUnique.mockResolvedValue(withPhoto);
    const err = await appErrorFrom(() => service.deletePhoto(OTHER, 10, 7));
    expect(err.status).toBe(403);
    expect(prisma.listingPhoto.delete).not.toHaveBeenCalled();
  });

  test('photo deleted concurrently (P2025) → 404 PHOTO_NOT_FOUND', async () => {
    prisma.listing.findUnique.mockResolvedValue(withPhoto);
    prisma.listingPhoto.delete.mockRejectedValue(prismaError('P2025'));
    const err = await appErrorFrom(() => service.deletePhoto(OWNER, 10, 7));
    expect(err.code).toBe('PHOTO_NOT_FOUND');
  });
});
