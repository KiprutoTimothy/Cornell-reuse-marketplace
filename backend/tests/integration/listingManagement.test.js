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
