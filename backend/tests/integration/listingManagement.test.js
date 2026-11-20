// End-to-end checks of listing create/update/delete against a real SQLite
// database. Auth is mocked so this keeps working when Backend 3 replaces
// requireAuth.js.
jest.mock('../../src/middleware/requireAuth', () => {
  const AppError = require('../../src/utils/AppError');
  return (req, res, next) => {
    const id = req.get('X-Test-User');
    if (!id) return next(new AppError(401, 'UNAUTHENTICATED', 'You must be logged in.'));
    req.user = { id: Number(id) };
    return next();
  };
});

const request = require('supertest');
const prisma = require('../../src/lib/prisma');
const app = require('../../src/app');

const body = { title: 'Mini fridge', category: 'appliances', condition: 'like_new', price: 40 };
const asUser = (id) => ({ 'X-Test-User': String(id) });

beforeEach(async () => {
  await prisma.listing.deleteMany();
  await prisma.user.deleteMany();
  await prisma.user.createMany({
    data: [
      { id: 1, email: 'alice@cornell.edu', name: 'Alice' },
      { id: 2, email: 'bob@cornell.edu', name: 'Bob' },
    ],
  });
});

afterAll(() => prisma.$disconnect());

async function createAs(userId, data = body) {
  const res = await request(app).post('/api/listings').set(asUser(userId)).send(data);
  expect(res.status).toBe(201);
  return res.body.listing;
}

test('create stores the listing with server-set fields and defaults', async () => {
  const listing = await createAs(1);
  expect(listing).toEqual({
    id: expect.any(Number),
    sellerId: 1,
    ...body,
    description: '',
    location: '',
    status: 'available',
    createdAt: expect.any(String),
    updatedAt: expect.any(String),
    photos: [],
  });
  const row = await prisma.listing.findUnique({ where: { id: listing.id } });
  expect(row.sellerId).toBe(1);
});

test('create for a user id that does not exist returns 401', async () => {
  const res = await request(app).post('/api/listings').set(asUser(999)).send(body);
  expect(res.status).toBe(401);
  expect(await prisma.listing.count()).toBe(0);
});

test('owner updates fields; untouched fields and createdAt stay the same', async () => {
  const created = await createAs(1, { ...body, description: 'Clean' });
  const res = await request(app)
    .patch(`/api/listings/${created.id}`)
    .set(asUser(1))
    .send({ price: 25.5, status: 'pending' });

  expect(res.status).toBe(200);
  expect(res.body.listing).toMatchObject({
    price: 25.5,
    status: 'pending',
    description: 'Clean',
    title: body.title,
    createdAt: created.createdAt,
  });
  expect(new Date(res.body.listing.updatedAt) >= new Date(created.updatedAt)).toBe(true);
});

test('another user cannot update or delete, and the listing is unchanged', async () => {
  const created = await createAs(1);

  const patch = await request(app).patch(`/api/listings/${created.id}`).set(asUser(2)).send({ price: 1 });
  expect(patch.status).toBe(403);

  const del = await request(app).delete(`/api/listings/${created.id}`).set(asUser(2));
  expect(del.status).toBe(403);

  const row = await prisma.listing.findUnique({ where: { id: created.id } });
  expect(row.price).toBe(body.price);
});

test('owner deletes; a second delete and a later update return 404', async () => {
  const created = await createAs(1);

  const first = await request(app).delete(`/api/listings/${created.id}`).set(asUser(1));
  expect(first.status).toBe(204);
  expect(await prisma.listing.findUnique({ where: { id: created.id } })).toBeNull();

  const second = await request(app).delete(`/api/listings/${created.id}`).set(asUser(1));
  expect(second.status).toBe(404);

  const patch = await request(app).patch(`/api/listings/${created.id}`).set(asUser(1)).send({ price: 1 });
  expect(patch.status).toBe(404);
});

describe('photos', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
  const fileFor = (url) => path.join(process.env.UPLOAD_DIR, path.basename(url));

  const uploadAs = (userId, listingId, count) => {
    let req = request(app).post(`/api/listings/${listingId}/photos`).set(asUser(userId));
    for (let i = 0; i < count; i += 1) {
      req = req.attach('photos', PNG, { filename: `p${i}.png`, contentType: 'image/png' });
    }
    return req;
  };

  test('upload, read back in order, delete one, then delete the listing', async () => {
    const created = await createAs(1);

    const first = await uploadAs(1, created.id, 2);
    expect(first.status).toBe(201);
    const second = await uploadAs(1, created.id, 1);
    expect(second.status).toBe(201);

    const { photos } = second.body.listing;
    expect(photos.map((p) => p.position)).toEqual([0, 1, 2]);
    for (const p of photos) expect(fs.existsSync(fileFor(p.url))).toBe(true);

    const served = await request(app).get(photos[0].url);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toBe('image/png');

    const delPhoto = await request(app).delete(`/api/listings/${created.id}/photos/${photos[1].id}`).set(asUser(1));
    expect(delPhoto.status).toBe(204);
    expect(fs.existsSync(fileFor(photos[1].url))).toBe(false);
    expect(await prisma.listingPhoto.count({ where: { listingId: created.id } })).toBe(2);

    const delListing = await request(app).delete(`/api/listings/${created.id}`).set(asUser(1));
    expect(delListing.status).toBe(204);
    expect(await prisma.listingPhoto.count()).toBe(0);
    for (const p of [photos[0], photos[2]]) expect(fs.existsSync(fileFor(p.url))).toBe(false);
  });

  test('a sixth photo is rejected and not saved', async () => {
    const created = await createAs(1);
    expect((await uploadAs(1, created.id, 5)).status).toBe(201);

    const filesBefore = fs.readdirSync(process.env.UPLOAD_DIR).length;
    const res = await uploadAs(1, created.id, 1);
    expect(res.status).toBe(400);
    expect(await prisma.listingPhoto.count({ where: { listingId: created.id } })).toBe(5);
    expect(fs.readdirSync(process.env.UPLOAD_DIR)).toHaveLength(filesBefore);
  });

  test("another user can't add or remove photos", async () => {
    const created = await createAs(1);
    const up = await uploadAs(1, created.id, 1);
    const photoId = up.body.listing.photos[0].id;

    expect((await uploadAs(2, created.id, 1)).status).toBe(403);
    const del = await request(app).delete(`/api/listings/${created.id}/photos/${photoId}`).set(asUser(2));
    expect(del.status).toBe(403);
    expect(await prisma.listingPhoto.count({ where: { listingId: created.id } })).toBe(1);
  });
});
