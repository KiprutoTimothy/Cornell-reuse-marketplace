// Point Prisma at a throwaway SQLite file (backend/prisma/test.db) so
// integration tests never touch dev.db. Loaded before any test code.
process.env.DATABASE_URL = 'file:./test.db';
process.env.NODE_ENV = 'test';
