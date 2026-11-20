// Development seed data: two users and a few listings, so ownership checks
// (user 1 vs user 2) can be tried by hand. Run with `npm run db:seed`.
const prisma = require('../src/lib/prisma');

async function main() {
  await prisma.listing.deleteMany();
  await prisma.user.deleteMany();

  const alice = await prisma.user.create({
    data: { id: 1, email: 'alice@cornell.edu', name: 'Alice Student' },
  });
  const bob = await prisma.user.create({
    data: { id: 2, email: 'bob@cornell.edu', name: 'Bob Student' },
  });

  await prisma.listing.createMany({
    data: [
      {
        title: 'IKEA desk lamp',
        description: 'Works great, includes bulb.',
        category: 'furniture',
        condition: 'good',
        price: 5,
        location: 'North Campus',
        sellerId: alice.id,
      },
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

  console.log('Seeded 2 users and 3 listings.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
