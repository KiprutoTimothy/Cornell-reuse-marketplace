// Where listing photos live on disk and how they're checked and removed
// (Backend 2). Files are saved in UPLOAD_DIR under random names and served
// by app.js at /uploads/<filename>.
const fs = require('node:fs');
const path = require('node:path');

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));
const URL_PREFIX = '/uploads/';

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

function urlFor(filename) {
  return URL_PREFIX + filename;
}

// Only ever resolves to a file directly inside UPLOAD_DIR.
function pathFromUrl(url) {
  return path.join(UPLOAD_DIR, path.basename(url));
}

// The client's Content-Type can be faked, so check the file's first bytes.
const SIGNATURES = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP',
};

async function hasImageSignature(filePath, mimetype) {
  const check = SIGNATURES[mimetype];
  if (!check) return false;
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buffer, 0, 12, 0);
    return bytesRead === 12 && check(buffer);
  } finally {
    await handle.close();
  }
}

// Best effort: a file that's already gone is fine; other failures are logged,
// never thrown, so they can't fail a request that already succeeded.
async function removePhotoFiles(urls) {
  await Promise.all(
    urls.map(async (url) => {
      try {
        await fs.promises.unlink(pathFromUrl(url));
      } catch (err) {
        if (err.code !== 'ENOENT' && process.env.NODE_ENV !== 'test') {
          console.error(`Could not delete photo file ${url}:`, err);
        }
      }
    }),
  );
}

module.exports = { UPLOAD_DIR, URL_PREFIX, urlFor, pathFromUrl, hasImageSignature, removePhotoFiles };
