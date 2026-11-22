const request = require('supertest');

jest.mock('../src/lib/prisma', () => ({ listing: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() } }));
const prisma = require('../src/lib/prisma');
const app = require('../src/app');

beforeEach(() => jest.clearAllMocks());

const record = { id: 7, title: 'Desk', sellerId: 1, price: 15, status: 'available', photos: [{ id: 2, url: '/uploads/desk.jpg', position: 0 }] };

test('GET /api/listings/:id returns a listing with photos', async () => {
  prisma.listing.findUnique.mockResolvedValue(record);
  const res = await request(app).get('/api/listings/7');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ listing: record });
  expect(prisma.listing.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 7 }, include: expect.objectContaining({ photos: expect.any(Object) }) }));
});

test('GET /api/listings/:id handles bad IDs and missing listings', async () => {
  expect((await request(app).get('/api/listings/abc')).body.error.code).toBe('INVALID_ID');
  prisma.listing.findUnique.mockResolvedValue(null);
  const res = await request(app).get('/api/listings/88');
  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('LISTING_NOT_FOUND');
});

test('browse defaults to available listings with pagination', async () => {
  prisma.listing.findMany.mockResolvedValue([record]);
  prisma.listing.count.mockResolvedValue(1);
  const res = await request(app).get('/api/listings');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ listings: [record], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } });
  expect(prisma.listing.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { status: 'available' }, take: 20, skip: 0 }));
});

test('browse applies keyword, category, price, paging and ordering', async () => {
  prisma.listing.findMany.mockResolvedValue([]);
  prisma.listing.count.mockResolvedValue(0);
  const res = await request(app).get('/api/listings?q=lamp&category=furniture&minPrice=0&maxPrice=30&sort=price_asc&page=2&limit=5');
  expect(res.status).toBe(200);
  expect(prisma.listing.findMany).toHaveBeenCalledWith(expect.objectContaining({
    where: { status: 'available', category: 'furniture', OR: [{ title: { contains: 'lamp' } }, { description: { contains: 'lamp' } }], price: { gte: 0, lte: 30 } },
    skip: 5, take: 5, orderBy: [{ price: 'asc' }, { id: 'desc' }],
  }));
});

test.each(['/api/listings?category=nope', '/api/listings?minPrice=-1', '/api/listings?page=0', '/api/listings?minPrice=50&maxPrice=10', '/api/listings?limit=101', '/api/listings?sort=wrong'])('invalid filter returns 400: %s', async (url) => {
  const res = await request(app).get(url);
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_ERROR');
  expect(prisma.listing.findMany).not.toHaveBeenCalled();
});
