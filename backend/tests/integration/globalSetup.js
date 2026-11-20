// Recreate the test database from prisma/schema.prisma before the suite runs.
const { execSync } = require('node:child_process');
const path = require('node:path');

module.exports = async () => {
  require('./env');
  execSync('npx prisma db push --force-reset --skip-generate', {
    cwd: path.join(__dirname, '..', '..'),
    env: process.env,
    stdio: 'ignore',
  });
};
