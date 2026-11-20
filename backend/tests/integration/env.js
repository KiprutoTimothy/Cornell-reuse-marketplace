// Point Prisma at a throwaway SQLite file (backend/prisma/test.db) and photo
// uploads at a throwaway folder, so integration tests never touch dev data.
// Loaded before any test code.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.DATABASE_URL = 'file:./test.db';
process.env.NODE_ENV = 'test';
process.env.UPLOAD_DIR ||= fs.mkdtempSync(path.join(os.tmpdir(), 'listing-photos-int-'));
