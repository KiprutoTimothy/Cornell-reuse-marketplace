// HTTP-level tests for POST/PATCH/DELETE /api/listings with the database and
// auth replaced by test doubles. Auth is mocked (not the placeholder) so these
// tests keep working when Backend 3 replaces requireAuth.js.
// Photo uploads are real (multer writes to a temporary folder).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'listing-photos-'));
process.env.UPLOAD_DIR = UPLOAD_DIR;

jest.mock('../src/lib/prisma', () => ({
  listing: {
    create: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  listingPhoto: { delete: jest.fn() },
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
const { LISTING_INCLUDE } = require('../src/services/listingManagementService');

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
const stored = {
  id: 10,
  sellerId: 1,
  ...validBody,
  status: 'available',
  createdAt: now,
  updatedAt: now,
  photos: [],
};

beforeEach(() => jest.resetAllMocks());

afterAll(() => fs.rmSync(UPLOAD_DIR, { recursive: true, force: true }));

describe('POST /api/listings', () => {
  test('201 with the created listing', async () => {
    prisma.listing.create.mockResolvedValue(stored);
    const res = await request(app).post('/api/listings').set('X-Test-User', OWNER).send(validBody);
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      listing: { ...stored, createdAt: now.toISOString(), updatedAt: now.toISOString() },
    });
    expect(prisma.listing.create).toHaveBeenCalledWith({
      data: { ...validBody, sellerId: 1 },
      include: LISTING_INCLUDE,
    });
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
    expect(prisma.listing.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: { price: 3 },
      include: LISTING_INCLUDE,
    });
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

describe('POST /api/listings/:id/photos', () => {
  const PNG = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(32),
  ]);
  const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
  const filesOnDisk = () => fs.readdirSync(UPLOAD_DIR);
  const photosOf = (n) =>
    Array.from({ length: n }, (_, i) => ({ id: i + 1, url: `/uploads/${i}.png`, position: i }));

  const upload = (user = OWNER, id = 10) => {
    const req = request(app).post(`/api/listings/${id}/photos`);
    return user ? req.set('X-Test-User', user) : req;
  };

  beforeEach(() => {
    for (const f of filesOnDisk()) fs.rmSync(path.join(UPLOAD_DIR, f));
  });

  test('201: saves the files under random names and records them in order', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    prisma.listing.update.mockImplementation(async ({ data }) => ({
      ...stored,
      photos: data.photos.create.map((p, i) => ({ id: i + 1, ...p })),
    }));

    const res = await upload()
      .attach('photos', PNG, { filename: 'lamp.png', contentType: 'image/png' })
      .attach('photos', JPEG, { filename: 'lamp 2.jpg', contentType: 'image/jpeg' });

    expect(res.status).toBe(201);
    const { photos } = res.body.listing;
    expect(photos).toHaveLength(2);
    expect(photos[0].url).toMatch(/^\/uploads\/[0-9a-f-]{36}\.png$/);
    expect(photos[1].url).toMatch(/^\/uploads\/[0-9a-f-]{36}\.jpg$/);
    expect(photos.map((p) => p.position)).toEqual([0, 1]);
    expect(filesOnDisk().sort()).toEqual(photos.map((p) => path.basename(p.url)).sort());
  });

  test('uploaded photos are served at their url with nosniff', async () => {
    fs.writeFileSync(path.join(UPLOAD_DIR, 'served.png'), PNG);
    const res = await request(app).get('/uploads/served.png');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  test('401 when not logged in, and nothing is saved', async () => {
    const res = await upload(null).attach('photos', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(401);
    expect(filesOnDisk()).toEqual([]);
  });

  test('400 INVALID_ID for a bad listing id', async () => {
    const res = await upload(OWNER, 'abc').attach('photos', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ID');
  });

  test('404 for a missing listing, and nothing is saved', async () => {
    prisma.listing.findUnique.mockResolvedValue(null);
    const res = await upload().attach('photos', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(404);
    expect(filesOnDisk()).toEqual([]);
  });

  test('403 for another user, and nothing is saved', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const res = await upload(OTHER).attach('photos', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(403);
    expect(filesOnDisk()).toEqual([]);
  });

  test('400 when no file is attached', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const res = await upload().send({});
    expect(res.status).toBe(400);
    expect(res.body.error.details[0]).toEqual({ field: 'photos', message: expect.stringMatching(/at least one/) });
  });

  test('400 for a type that is not JPEG, PNG or WebP', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const res = await upload().attach('photos', Buffer.from('GIF89a'), {
      filename: 'a.gif',
      contentType: 'image/gif',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toMatch(/a\.gif/);
    expect(filesOnDisk()).toEqual([]);
  });

  test('400 when a file claims to be an image but is not, and it is deleted', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const res = await upload().attach('photos', Buffer.from('<script>alert(1)</script>'), {
      filename: 'evil.png',
      contentType: 'image/png',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toMatch(/evil\.png/);
    expect(prisma.listing.update).not.toHaveBeenCalled();
    expect(filesOnDisk()).toEqual([]);
  });

  test('400 for a file over 5 MB, and nothing is kept', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const big = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
    const res = await upload().attach('photos', big, { filename: 'big.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toMatch(/5 MB/);
    expect(filesOnDisk()).toEqual([]);
  });

  test('400 when the upload would go over 5 photos', async () => {
    prisma.listing.findUnique.mockResolvedValue({ ...stored, photos: photosOf(4) });
    const res = await upload()
      .attach('photos', PNG, { filename: 'a.png', contentType: 'image/png' })
      .attach('photos', PNG, { filename: 'b.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toMatch(/room for 1 more/);
    expect(filesOnDisk()).toEqual([]);
  });

  test('400 when the listing already has 5 photos', async () => {
    prisma.listing.findUnique.mockResolvedValue({ ...stored, photos: photosOf(5) });
    const res = await upload().attach('photos', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toMatch(/already has the maximum/);
  });

  test('400 when files are sent in the wrong form field', async () => {
    prisma.listing.findUnique.mockResolvedValue(stored);
    const res = await upload().attach('image', PNG, { filename: 'a.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toMatch(/"photos" form field/);
    expect(filesOnDisk()).toEqual([]);
  });
});

describe('DELETE /api/listings/:id/photos/:photoId', () => {
  const withPhoto = { ...stored, photos: [{ id: 7, url: '/uploads/p.png', position: 0 }] };

  test('204 and the file is removed', async () => {
    fs.writeFileSync(path.join(UPLOAD_DIR, 'p.png'), 'x');
    prisma.listing.findUnique.mockResolvedValue(withPhoto);
    prisma.listingPhoto.delete.mockResolvedValue({});
    const res = await request(app).delete('/api/listings/10/photos/7').set('X-Test-User', OWNER);
    expect(res.status).toBe(204);
    expect(fs.existsSync(path.join(UPLOAD_DIR, 'p.png'))).toBe(false);
  });

  test('400 INVALID_ID for a bad photo id', async () => {
    const res = await request(app).delete('/api/listings/10/photos/x').set('X-Test-User', OWNER);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatchObject({ code: 'INVALID_ID', message: expect.stringMatching(/^Photo id/) });
  });

  test('404 PHOTO_NOT_FOUND for a photo on a different listing', async () => {
    prisma.listing.findUnique.mockResolvedValue(withPhoto);
    const res = await request(app).delete('/api/listings/10/photos/8').set('X-Test-User', OWNER);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('PHOTO_NOT_FOUND');
  });

  test('403 for another user', async () => {
    prisma.listing.findUnique.mockResolvedValue(withPhoto);
    const res = await request(app).delete('/api/listings/10/photos/7').set('X-Test-User', OTHER);
    expect(res.status).toBe(403);
    expect(prisma.listingPhoto.delete).not.toHaveBeenCalled();
  });
});
