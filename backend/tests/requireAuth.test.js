// Tests the requireAuth middleware with the session lookup mocked.
jest.mock('../src/services/authService', () => ({ userForToken: jest.fn() }));

const express = require('express');
const request = require('supertest');
const { userForToken } = require('../src/services/authService');
const requireAuth = require('../src/middleware/requireAuth');
const { errorHandler } = require('../src/middleware/errorHandler');

function buildApp() {
  const app = express();
  app.get('/me', requireAuth, (req, res) => res.json({ user: req.user, token: req.authToken }));
  app.use(errorHandler);
  return app;
}

const app = buildApp();
beforeEach(() => jest.resetAllMocks());

describe('Bearer token', () => {
  test('valid token sets req.user = { id } and req.authToken', async () => {
    userForToken.mockResolvedValue({ id: 7, email: 'x@cornell.edu', name: 'X' });
    const res = await request(app).get('/me').set('Authorization', 'Bearer abc123');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: 7 }, token: 'abc123' });
    expect(userForToken).toHaveBeenCalledWith('abc123');
  });

  test('unknown or expired token returns 401', async () => {
    userForToken.mockResolvedValue(null);
    const res = await request(app).get('/me').set('Authorization', 'Bearer nope');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  test.each(['Bearer', 'Basic abc', 'Bearer a b', 'token'])('malformed header %p returns 401', async (header) => {
    const res = await request(app).get('/me').set('Authorization', header);
    expect(res.status).toBe(401);
    expect(userForToken).not.toHaveBeenCalled();
  });

  test('a bad token is not rescued by X-User-Id', async () => {
    userForToken.mockResolvedValue(null);
    const res = await request(app).get('/me').set('Authorization', 'Bearer nope').set('X-User-Id', '1');
    expect(res.status).toBe(401);
  });
});

describe('X-User-Id dev fallback (deprecated)', () => {
  test('sets req.user.id when no Authorization header is sent', async () => {
    const res = await request(app).get('/me').set('X-User-Id', '7');
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 7 });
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
