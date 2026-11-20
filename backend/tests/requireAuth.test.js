// Tests the TEMPORARY auth placeholder's interface. When Backend 3 replaces
// requireAuth.js, these tests should be replaced with theirs.
const express = require('express');
const request = require('supertest');
const requireAuth = require('../src/middleware/requireAuth');
const { errorHandler } = require('../src/middleware/errorHandler');

function buildApp() {
  const app = express();
  app.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));
  app.use(errorHandler);
  return app;
}

describe('requireAuth (placeholder)', () => {
  const app = buildApp();

  test('sets req.user.id as a number from X-User-Id', async () => {
    const res = await request(app).get('/me').set('X-User-Id', '7');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: 7 } });
  });

  test.each([
    ['missing header', undefined],
    ['non-numeric', 'abc'],
    ['zero', '0'],
    ['negative', '-1'],
    ['decimal', '1.5'],
  ])('returns 401 UNAUTHENTICATED for %s', async (_label, value) => {
    const req = request(app).get('/me');
    if (value !== undefined) req.set('X-User-Id', value);
    const res = await req;
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test('is disabled in production', async () => {
    const original = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const res = await request(app).get('/me').set('X-User-Id', '7');
      expect(res.status).toBe(401);
    } finally {
      process.env.NODE_ENV = original;
    }
  });
});
