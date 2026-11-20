// HTTP-level tests for POST/PATCH/DELETE /api/listings with the database and
// auth replaced by test doubles. Auth is mocked (not the placeholder) so these
// tests keep working when Backend 3 replaces requireAuth.js.
jest.mock('../src/lib/prisma', () => ({
  listing: {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock('../src/middleware/requireAuth', () => {
  const AppError = require('../src/utils/AppError');
  return (req, res, next) => {
    const id = req.get('X-Test-User');
    if (!id) return next(new AppError(401, 'UNAUTHENTICATED', 'You must be logged in.'));
    req.user = { id: Number(id) };
    return next();
  };
});

const request = require('supertest');
const prisma = require('../src/lib/prisma');
const app = require('../src/app');

const OWNER = '1';
const OTHER = '2';
const validBody = {
  title: 'IKEA desk lamp',
  description: 'Works great.',
  category: 'furniture',
  condition: 'good',
  price: 5,
  location: 'North Campus',
};
const now = new Date('2026-11-20T15:30:00Z');
const stored = { id: 10, sellerId: 1, ...validBody, status: 'available', createdAt: now, updatedAt: now };

beforeEach(() => jest.resetAllMocks());

describe('POST /api/listings', () => {
  test('201 with the created listing', async () => {
    prisma.listing.create.mockResolvedValue(stored);
    const res = await request(app).post('/api/listings').set('X-Test-User', OWNER).send(validBody);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      listing: { ...stored, createdAt: now.toISOString(), updatedAt: now.toISOString() },
    });
    expect(prisma.listing.create).toHaveBeenCalledWith({ data: { ...validBody, sellerId: 1 } });
  });

  test('401 when not logged in (checked before validation)', async () => {
    const res = await request(app).post('/api/listings').send({});
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
    expect(prisma.listing.create).not.toHaveBeenCalled();
  });

  test('400 with field details for missing and invalid fields', async () => {
    const res = await request(app)
      .post('/api/listings')
      .set('X-Test-User', OWNER)
      .send({ title: 'Lamp', category: 'cars', price: '5' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d) => d.field)).toEqual(['category', 'condition', 'price']);
  });

  test('400 when the client tries to set sellerId', async () => {
    const res = await request(app)
      .post('/api/listings')
      .set('X-Test-User', OWNER)
      .send({ ...validBody, sellerId: 2 });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'sellerId', message: expect.any(String) }]);
  });

  test('400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/listings')
      .set('X-Test-User', OWNER)
      .set('Content-Type', 'application/json')
      .send('{"title": "Lamp",');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('400 when there is no body', async () => {
    const res = await request(app).post('/api/listings').set('X-Test-User', OWNER);
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'body', message: expect.any(String) }]);
  });

  test('500 with a generic message when the database fails', async () => {
    prisma.listing.create.mockRejectedValue(new Error('SQLITE_BUSY: database is locked'));
    const res = await request(app).post('/api/listings').set('X-Test-User', OWNER).send(validBody);
    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
    });
  });
});

describe('PATCH /api/listings/:id', () => {
  test('200 with the updated listing', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    prisma.listing.update.mockResolvedValue({ ...stored, price: 3 });
    const res = await request(app).patch('/api/listings/10').set('X-Test-User', OWNER).send({ price: 3 });
    expect(res.status).toBe(200);
    expect(res.body.listing.price).toBe(3);
    expect(prisma.listing.update).toHaveBeenCalledWith({ where: { id: 10 }, data: { price: 3 } });
  });

  test('200 marking a listing as sold', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    prisma.listing.update.mockResolvedValue({ ...stored, status: 'sold' });
    const res = await request(app).patch('/api/listings/10').set('X-Test-User', OWNER).send({ status: 'sold' });
    expect(res.status).toBe(200);
    expect(res.body.listing.status).toBe('sold');
  });

  test('401 when not logged in', async () => {
    const res = await request(app).patch('/api/listings/10').send({ price: 3 });
    expect(res.status).toBe(401);
  });

  test.each(['abc', '0', '-1', '1.5', '1e3', '99999999999999999999'])('400 INVALID_ID for id %s', async (id) => {
    const res = await request(app).patch(`/api/listings/${id}`).set('X-Test-User', OWNER).send({ price: 3 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ID');
    expect(prisma.listing.findUnique).not.toHaveBeenCalled();
  });

  test('404 for a nonexistent listing', async () => {
    prisma.listing.findUnique.mockResolvedValue(null);
    const res = await request(app).patch('/api/listings/99').set('X-Test-User', OWNER).send({ price: 3 });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('LISTING_NOT_FOUND');
  });

  test('403 when another user tries to update', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const res = await request(app).patch('/api/listings/10').set('X-Test-User', OTHER).send({ price: 3 });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    expect(prisma.listing.update).not.toHaveBeenCalled();
  });

  test('400 for an empty body', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const res = await request(app).patch('/api/listings/10').set('X-Test-User', OWNER).send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('400 with details for invalid fields', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const res = await request(app)
      .patch('/api/listings/10')
      .set('X-Test-User', OWNER)
      .send({ title: '', status: 'gone' });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(['title', 'status']);
  });

  test('500 when the database fails', async () => {
    prisma.listing.findUnique.mockRejectedValue(new Error('boom'));
    const res = await request(app).patch('/api/listings/10').set('X-Test-User', OWNER).send({ price: 3 });
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
  });
});

describe('DELETE /api/listings/:id', () => {
  test('204 with an empty body', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    prisma.listing.delete.mockResolvedValue(stored);
    const res = await request(app).delete('/api/listings/10').set('X-Test-User', OWNER);
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect(prisma.listing.delete).toHaveBeenCalledWith({ where: { id: 10 } });
  });

  test('401 when not logged in', async () => {
    const res = await request(app).delete('/api/listings/10');
    expect(res.status).toBe(401);
  });

  test('400 INVALID_ID for a bad id', async () => {
    const res = await request(app).delete('/api/listings/abc').set('X-Test-User', OWNER);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ID');
  });

  test('404 for a nonexistent listing', async () => {
    prisma.listing.findUnique.mockResolvedValue(null);
    const res = await request(app).delete('/api/listings/99').set('X-Test-User', OWNER);
    expect(res.status).toBe(404);
  });

  test('403 when another user tries to delete', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const res = await request(app).delete('/api/listings/10').set('X-Test-User', OTHER);
    expect(res.status).toBe(403);
    expect(prisma.listing.delete).not.toHaveBeenCalled();
  });
});
