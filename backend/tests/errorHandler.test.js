const express = require('express');
const request = require('supertest');
const AppError = require('../src/utils/AppError');
const { errorHandler } = require('../src/middleware/errorHandler');

// A tiny app whose routes throw each kind of error.
function buildApp() {
  const app = express();
  app.get('/app-error', () => {
    throw new AppError(403, 'FORBIDDEN', 'You do not own this listing.');
  });
  app.get('/app-error-details', () => {
    throw new AppError(400, 'VALIDATION_ERROR', 'Invalid listing data.', [
      { field: 'title', message: 'Title is required.' },
    ]);
  });
  app.get('/async-unexpected', async () => {
    throw new Error('database exploded: secret connection string');
  });
  app.use(errorHandler);
  return app;
}

describe('errorHandler', () => {
  const app = buildApp();

  test('AppError uses its own status, code and message', async () => {
    const res = await request(app).get('/app-error');
    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: { code: 'FORBIDDEN', message: 'You do not own this listing.' },
    });
  });

  test('AppError details are included when present', async () => {
    const res = await request(app).get('/app-error-details');
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'title', message: 'Title is required.' }]);
  });

  test('unexpected async errors become a generic 500 without leaking internals', async () => {
    const res = await request(app).get('/async-unexpected');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' },
    });
    expect(JSON.stringify(res.body)).not.toMatch(/secret/);
  });
});
