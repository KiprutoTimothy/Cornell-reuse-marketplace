// Development seed data: two users and a few listings, so ownership checks
// (user 1 vs user 2) can be tried by hand. Run with `npm run db:seed`.
// Both users log in with the password DEMO_PASSWORD.
const fs = require('node:fs');
const path = require('node:path');
const prisma = require('../src/lib/prisma');
const { hashPassword } = require('../src/utils/password');

const DEMO_PASSWORD = 'demo1234';

// Listing title -> image in prisma/seed-images
const PHOTOS = {
  'IKEA desk lamp': 'lamp.jpg',
  'Mini fridge': 'fridge.jpg',
  'Intro to Algorithms (CLRS)': 'clrs.jpg',
};

// Copies each image into uploads/ and links it to its listing.
// Missing image files are skipped with a warning, so the seed never fails over photos.
async function attachPhotos() {
  const imagesDir = path.join(__dirname, 'seed-images');
  const uploadsDir = path.join(__dirname, '..', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  for (const [title, file] of Object.entries(PHOTOS)) {
    const source = path.join(imagesDir, file);
    if (!fs.existsSync(source)) {
      console.warn(`Skipping photo for "${title}": ${file} not found in prisma/seed-images`);
      continue;
    }
    const listing = await prisma.listing.findFirst({ where: { title } });
    if (!listing) continue;

    const name = `seed-${file}`; // fixed name, so reseeding overwrites instead of piling up
    fs.copyFileSync(source, path.join(uploadsDir, name));
    await prisma.listingPhoto.create({
      data: { listingId: listing.id, url: `/uploads/${name}`, position: 0 },
    });
  }
}

async function main() {
  await prisma.listing.deleteMany();
  await prisma.user.deleteMany(); // also deletes sessions and conversations
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const alice = await prisma.user.create({
    data: { id: 1, email: 'alice@cornell.edu', name: 'Alice Student', passwordHash },
  });
  const bob = await prisma.user.create({
    data: { id: 2, email: 'bob@cornell.edu', name: 'Bob Student', passwordHash },
  });

  const lamp = await prisma.listing.create({
    data: {
      title: 'IKEA desk lamp',
      description: 'Works great, includes bulb.',
      category: 'furniture',
      condition: 'good',
      price: 5,
      location: 'North Campus',
      sellerId: alice.id,
    },
  });

  await prisma.listing.createMany({
    data: [
      {
        title: 'Mini fridge',
        description: '3.1 cu ft, clean.',
        category: 'appliances',
        condition: 'like_new',
        price: 40,
        location: 'Collegetown',
        sellerId: alice.id,
      },
      {
        title: 'Intro to Algorithms (CLRS)',
        category: 'books',
        condition: 'fair',
        price: 0,
        sellerId: bob.id,
      },
    ],
  });

  await attachPhotos();

  // Bob asks Alice about the lamp, so the inbox has something in it.
  await prisma.conversation.create({
    data: {
      listingId: lamp.id,
      buyerId: bob.id,
      messages: {
        create: [
          { senderId: bob.id, text: 'Hi Alice! Is the IKEA desk lamp still available?' },
          { senderId: alice.id, text: 'Yes, still available! I can meet on North Campus tomorrow afternoon.' },
        ],
      },
    },
  });

  console.log(`Seeded 2 users (password: ${DEMO_PASSWORD}), 3 listings and 1 conversation.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());