// Integration tests: real Express app + real Prisma + a throwaway SQLite file.
// Run with `npm run test:integration`.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/integration/**/*.test.js'],
  setupFiles: ['<rootDir>/tests/integration/env.js'],
  globalSetup: '<rootDir>/tests/integration/globalSetup.js',
  maxWorkers: 1, // one SQLite file, so run test files one at a time
};
