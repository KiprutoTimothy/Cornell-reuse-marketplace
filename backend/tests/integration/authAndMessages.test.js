// End-to-end auth and seller contact against a real SQLite database, using the
// real requireAuth middleware and real session tokens.
const request = require('supertest');
const prisma = require('../../src/lib/prisma');
const app = require('../../src/app');

const listingBody = { title: 'Mini fridge', category: 'appliances', condition: 'like_new', price: 40 };
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

async function registerAs(name, email, password = 'password123') {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  expect(res.status).toBe(201);
  return res.body;
}

beforeEach(async () => {
  await prisma.listing.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(() => prisma.$disconnect());

describe('auth', () => {
  test('register returns the user and a working token; password is hashed', async () => {
    const { user, token } = await registerAs('Ann', 'Ann@Cornell.edu');
    expect(user).toEqual({ id: expect.any(Number), email: 'ann@cornell.edu', name: 'Ann' });
    expect(token).toEqual(expect.any(String));

    const row = await prisma.user.findUnique({ where: { id: user.id } });
    expect(row.passwordHash).toMatch(/^scrypt\$/);

    const me = await request(app).get('/api/auth/me').set(bearer(token));
    expect(me.status).toBe(200);
    expect(me.body).toEqual({ user });
  });

  test('duplicate email returns 409 EMAIL_TAKEN', async () => {
    await registerAs('Ann', 'ann@cornell.edu');
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'ANN@cornell.edu', password: 'password123' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  test('non-Cornell email returns 400 with field details', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Ann', email: 'ann@gmail.com', password: 'password123' });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([{ field: 'email', message: expect.any(String) }]);
  });

  test('login works; wrong password and unknown email both give 401 INVALID_CREDENTIALS', async () => {
    const { user } = await registerAs('Ann', 'ann@cornell.edu');

    const ok = await request(app).post('/api/auth/login').send({ email: 'ANN@cornell.edu', password: 'password123' });
    expect(ok.status).toBe(200);
    expect(ok.body.user).toEqual(user);

    for (const body of [
      { email: 'ann@cornell.edu', password: 'wrongpass' },
      { email: 'nobody@cornell.edu', password: 'password123' },
    ]) {
      const res = await request(app).post('/api/auth/login').send(body);
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    }
  });

  test('logout ends the session', async () => {
    const { token } = await registerAs('Ann', 'ann@cornell.edu');
    expect((await request(app).post('/api/auth/logout').set(bearer(token))).status).toBe(204);
    expect((await request(app).get('/api/auth/me').set(bearer(token))).status).toBe(401);
    expect((await request(app).post('/api/auth/logout')).status).toBe(204);
  });

  test('expired session is rejected and removed', async () => {
    const { token } = await registerAs('Ann', 'ann@cornell.edu');
    await prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await request(app).get('/api/auth/me').set(bearer(token))).status).toBe(401);
    expect(await prisma.session.count()).toBe(0);
  });

  test('listing create uses the token user as seller', async () => {
    const { user, token } = await registerAs('Ann', 'ann@cornell.edu');
    const res = await request(app).post('/api/listings').set(bearer(token)).send(listingBody);
    expect(res.status).toBe(201);
    expect(res.body.listing.sellerId).toBe(user.id);
  });

  test('public profile shows id and name only', async () => {
    const { user } = await registerAs('Ann', 'ann@cornell.edu');
    const res = await request(app).get(`/api/users/${user.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ user: { id: user.id, name: 'Ann' } });
    expect((await request(app).get('/api/users/99999')).status).toBe(404);
    expect((await request(app).get('/api/users/abc')).status).toBe(400);
  });
});

describe('seller contact', () => {
  let seller;
  let buyer;
  let other;
  let listing;

  beforeEach(async () => {
    seller = await registerAs('Sam Seller', 'sam@cornell.edu');
    buyer = await registerAs('Bea Buyer', 'bea@cornell.edu');
    other = await registerAs('Oz Other', 'oz@cornell.edu');
    const res = await request(app).post('/api/listings').set(bearer(seller.token)).send(listingBody);
    listing = res.body.listing;
  });

  const post = (who, body, id = listing.id) =>
    request(app).post(`/api/listings/${id}/messages`).set(bearer(who.token)).send(body);

  test('buyer starts a conversation, then continues it; seller replies with threadId', async () => {
    const first = await post(buyer, { text: 'Still available?' });
    expect(first.status).toBe(201);
    const thread = first.body.conversation;
    expect(thread).toMatchObject({
      id: expect.any(Number),
      listingId: listing.id,
      listingTitle: 'Mini fridge',
      listingPrice: 40,
      sellerId: seller.user.id,
      sellerName: 'Sam Seller',
      buyerId: buyer.user.id,
      buyerName: 'Bea Buyer',
      messages: [{ id: expect.any(Number), senderId: buyer.user.id, senderName: 'Bea Buyer', text: 'Still available?', createdAt: expect.any(String) }],
    });
    expect(JSON.stringify(thread)).not.toContain('@cornell.edu');

    const again = await post(buyer, { text: 'Can I pick up today?' });
    expect(again.status).toBe(200);
    expect(again.body.conversation.id).toBe(thread.id);

    const reply = await post(seller, { text: 'Yes, 5pm works.', threadId: thread.id });
    expect(reply.status).toBe(200);
    expect(reply.body.conversation.messages.map((m) => m.text)).toEqual([
      'Still available?',
      'Can I pick up today?',
      'Yes, 5pm works.',
    ]);
  });

  test('both sides see the conversation in their inbox; others do not', async () => {
    await post(buyer, { text: 'Hi' });
    for (const who of [buyer, seller]) {
      const res = await request(app).get('/api/messages/conversations').set(bearer(who.token));
      expect(res.status).toBe(200);
      expect(res.body.conversations).toHaveLength(1);
    }
    const res = await request(app).get('/api/messages/conversations').set(bearer(other.token));
    expect(res.body.conversations).toEqual([]);
  });

  test('GET listing conversation returns the buyer\'s thread or null', async () => {
    const get = (who) => request(app).get(`/api/listings/${listing.id}/messages`).set(bearer(who.token));
    expect((await get(buyer)).body).toEqual({ conversation: null });
    await post(buyer, { text: 'Hi' });
    const res = await get(buyer);
    expect(res.status).toBe(200);
    expect(res.body.conversation.messages).toHaveLength(1);
  });

  test('seller cannot start a conversation with themselves', async () => {
    const res = await post(seller, { text: 'Hello me' });
    expect(res.status).toBe(403);
    expect(await prisma.conversation.count()).toBe(0);
  });

  test('a third user cannot post into someone else\'s thread', async () => {
    const { conversation } = (await post(buyer, { text: 'Hi' })).body;
    const res = await post(other, { text: 'Butting in', threadId: conversation.id });
    expect(res.status).toBe(403);
  });

  test('threadId from another listing returns 404 CONVERSATION_NOT_FOUND', async () => {
    const { conversation } = (await post(buyer, { text: 'Hi' })).body;
    const second = await request(app).post('/api/listings').set(bearer(seller.token)).send(listingBody);
    const res = await post(seller, { text: 'Wrong one', threadId: conversation.id }, second.body.listing.id);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('CONVERSATION_NOT_FOUND');
  });

  test('errors: logged out 401, bad id 400, missing listing 404, empty text 400', async () => {
    expect((await request(app).post(`/api/listings/${listing.id}/messages`).send({ text: 'x' })).status).toBe(401);
    expect((await post(buyer, { text: 'x' }, 'abc')).status).toBe(400);
    expect((await post(buyer, { text: 'x' }, 99999)).status).toBe(404);
    const empty = await post(buyer, { text: '  ' });
    expect(empty.status).toBe(400);
    expect(empty.body.error.details[0].field).toBe('text');
  });

  test('deleting the listing deletes its conversations', async () => {
    await post(buyer, { text: 'Hi' });
    await request(app).delete(`/api/listings/${listing.id}`).set(bearer(seller.token));
    expect(await prisma.conversation.count()).toBe(0);
    expect(await prisma.message.count()).toBe(0);
  });
});
