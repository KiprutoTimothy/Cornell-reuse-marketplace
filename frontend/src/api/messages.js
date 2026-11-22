import { apiFetch } from './client';

// Flip to false once Backend 3 implements messaging endpoints
const USE_MOCK_MESSAGES = true;
const MOCK_THREADS_KEY = 'reuse_mock_threads';

const SEEDED_THREADS = [
  {
    id: 'listing-1-buyer-2',
    listingId: 1,
    listingTitle: 'IKEA desk lamp',
    listingPrice: 5,
    sellerId: 1,
    sellerName: 'Alice Student',
    buyerId: 2,
    buyerName: 'Bob Student',
    messages: [
      {
        id: 'm-1',
        senderId: 2,
        senderName: 'Bob Student',
        text: 'Hi Alice! Is the IKEA desk lamp still available?',
        createdAt: '2026-11-21T18:10:00.000Z',
      },
      {
        id: 'm-2',
        senderId: 1,
        senderName: 'Alice Student',
        text: 'Yes, still available! I can meet on North Campus tomorrow afternoon.',
        createdAt: '2026-11-21T18:14:00.000Z',
      },
    ],
  },
];

function loadThreads() {
  try {
    const raw = localStorage.getItem(MOCK_THREADS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  localStorage.setItem(MOCK_THREADS_KEY, JSON.stringify(SEEDED_THREADS));
  return SEEDED_THREADS;
}

function saveThreads(threads) {
  localStorage.setItem(MOCK_THREADS_KEY, JSON.stringify(threads));
}

export async function listConversations(currentUserId) {
  if (!USE_MOCK_MESSAGES) {
    const data = await apiFetch('/messages/conversations');
    return data.conversations;
  }

  return loadThreads().filter(
    (t) => t.buyerId === currentUserId || t.sellerId === currentUserId,
  );
}

export async function getListingConversation({ listingId, currentUserId }) {
  if (!USE_MOCK_MESSAGES) {
    const data = await apiFetch(`/listings/${listingId}/messages`);
    return data.conversation;
  }

  const threads = loadThreads();
  return (
    threads.find(
      (t) =>
        t.listingId === listingId &&
        (t.buyerId === currentUserId || t.sellerId === currentUserId),
    ) ?? null
  );
}

export async function sendMessage({ threadId, listing, sellerName, sender, text }) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Message cannot be empty.');

  if (!USE_MOCK_MESSAGES) {
    return apiFetch(`/listings/${listing.id}/messages`, {
      method: 'POST',
      json: { threadId, text: trimmed },
    });
  }

  const threads = loadThreads();
  const newMsg = {
    id: `m-${Date.now()}`,
    senderId: sender.id,
    senderName: sender.name,
    text: trimmed,
    createdAt: new Date().toISOString(),
  };

  let target = threads.find((t) =>
    threadId
      ? t.id === threadId
      : t.listingId === listing.id && t.buyerId === sender.id,
  );

  if (target) {
    target = { ...target, messages: [...target.messages, newMsg] };
    const updated = threads.map((t) => (t.id === target.id ? target : t));
    saveThreads(updated);
    return target;
  }

  const created = {
    id: `listing-${listing.id}-buyer-${sender.id}`,
    listingId: listing.id,
    listingTitle: listing.title,
    listingPrice: listing.price,
    sellerId: listing.sellerId,
    sellerName: sellerName || `Seller #${listing.sellerId}`,
    buyerId: sender.id,
    buyerName: sender.name,
    messages: [newMsg],
  };

  saveThreads([created, ...threads]);
  return created;
}