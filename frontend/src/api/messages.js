import { apiFetch } from './client';

export async function listConversations() {
  const data = await apiFetch('/messages/conversations');
  return data.conversations;
}

export async function getListingConversation({ listingId }) {
  const data = await apiFetch(`/listings/${listingId}/messages`);
  return data.conversation;
}

export async function sendMessage({ threadId, listing, text }) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Message cannot be empty.');

  const payload = { text: trimmed };
  if (threadId != null) payload.threadId = threadId;

  const data = await apiFetch(`/listings/${listing.id}/messages`, {
    method: 'POST',
    json: payload,
  });
  return data.conversation;
}