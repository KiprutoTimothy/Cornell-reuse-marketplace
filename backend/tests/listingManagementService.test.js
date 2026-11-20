jest.mock('../src/lib/prisma', () => ({
  listing: {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

const prisma = require('../src/lib/prisma');
const AppError = require('../src/utils/AppError');
const service = require('../src/services/listingManagementService');

const OWNER = 1;
const OTHER = 2;
const existing = { id: 10, sellerId: OWNER, title: 'Lamp', status: 'available' };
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
    expect(prisma.listing.create).toHaveBeenCalledWith({ data: { ...validBody, sellerId: OWNER } });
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
    expect(prisma.listing.findUnique).toHaveBeenCalledWith({ where: { id: 10 } });
    expect(prisma.listing.update).toHaveBeenCalledWith({ where: { id: 10 }, data: { price: 3 } });
    expect(listing.price).toBe(3);
  });

  test('status-only update', async () => {
    prisma.listing.findUnique.mockResolvedValue(existing);
    prisma.listing.update.mockResolvedValue({ ...existing, status: 'sold' });
    await service.updateListing(OWNER, 10, { status: 'sold' });
    expect(prisma.listing.update).toHaveBeenCalledWith({ where: { id: 10 }, data: { status: 'sold' } });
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
});
