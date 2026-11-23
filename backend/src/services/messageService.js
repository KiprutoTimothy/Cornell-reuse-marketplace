// Seller contact (Backend 3): buyers message sellers about a listing.
//
// One conversation per (listing, buyer). The seller is always the listing's
// seller. A buyer starts or continues their conversation by posting to the
// listing; a seller replies by posting with the conversation's threadId.
// Emails are never included, only names.
const prisma = require('../lib/prisma');
const AppError = require('../utils/AppError');
const { validateMessage } = require('../validators/authValidator');

const CONVERSATION_INCLUDE = Object.freeze({
  listing: { select: { id: true, title: true, price: true, sellerId: true, seller: { select: { name: true } } } },
  buyer: { select: { name: true } },
  messages: {
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    include: { sender: { select: { name: true } } },
  },
});

const listingNotFound = () => new AppError(404, 'LISTING_NOT_FOUND', 'Listing not found.');
const conversationNotFound = () => new AppError(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.');

// Flattens a conversation row into the shape the frontend uses.
function toThread(c) {
  return {
    id: c.id,
    listingId: c.listing.id,
    listingTitle: c.listing.title,
    listingPrice: c.listing.price,
    sellerId: c.listing.sellerId,
    sellerName: c.listing.seller.name,
    buyerId: c.buyerId,
    buyerName: c.buyer.name,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    messages: c.messages.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.sender.name,
      text: m.text,
      createdAt: m.createdAt,
    })),
  };
}

async function listConversations(userId) {
  const rows = await prisma.conversation.findMany({
    where: { OR: [{ buyerId: userId }, { listing: { sellerId: userId } }] },
    include: CONVERSATION_INCLUDE,
    orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
  });
  return rows.map(toThread);
}

async function findListing(listingId) {
  const listing = await prisma.listing.findUnique({ where: { id: listingId }, select: { id: true, sellerId: true } });
  if (!listing) throw listingNotFound();
  return listing;
}

// The current user's own conversation about a listing (as the buyer), or null.
async function getListingConversation(userId, listingId) {
  await findListing(listingId);
  const row = await prisma.conversation.findUnique({
    where: { listingId_buyerId: { listingId, buyerId: userId } },
    include: CONVERSATION_INCLUDE,
  });
  return row ? toThread(row) : null;
}

// Returns { conversation, created }.
async function sendMessage(userId, listingId, body) {
  const listing = await findListing(listingId);

  const { data, errors } = validateMessage(body);
  if (errors.length > 0) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid message.', errors);

  let conversationId;
  let created = false;

  if (data.threadId) {
    const existing = await prisma.conversation.findUnique({ where: { id: data.threadId } });
    if (!existing || existing.listingId !== listingId) throw conversationNotFound();
    if (existing.buyerId !== userId && listing.sellerId !== userId) {
      throw new AppError(403, 'FORBIDDEN', 'You are not part of this conversation.');
    }
    conversationId = existing.id;
  } else {
    if (listing.sellerId === userId) {
      throw new AppError(403, 'FORBIDDEN', "You can't contact yourself about your own listing. Reply using the conversation's threadId.");
    }
    const existing = await prisma.conversation.findUnique({
      where: { listingId_buyerId: { listingId, buyerId: userId } },
    });
    if (existing) {
      conversationId = existing.id;
    } else {
      const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
      if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Your account could not be found. Please log in again.');
      const row = await prisma.conversation.upsert({
        where: { listingId_buyerId: { listingId, buyerId: userId } },
        create: { listingId, buyerId: userId },
        update: {},
      });
      conversationId = row.id;
      created = true;
    }
  }

  const [, conversation] = await prisma.$transaction([
    prisma.message.create({ data: { conversationId, senderId: userId, text: data.text } }),
    prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
      include: CONVERSATION_INCLUDE,
    }),
  ]);

  return { conversation: toThread(conversation), created };
}

module.exports = { listConversations, getListingConversation, sendMessage, toThread, CONVERSATION_INCLUDE };
