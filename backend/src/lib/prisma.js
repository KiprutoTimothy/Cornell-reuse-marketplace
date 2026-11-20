// Single shared Prisma client for the whole backend (owned by Backend 1).
// Always import this module instead of creating new PrismaClient instances,
// so tests can replace it with jest.mock('../src/lib/prisma').
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
