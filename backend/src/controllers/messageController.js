// HTTP layer for seller contact messaging (Backend 3).
const service = require('../services/messageService');
const { parseId } = require('../utils/parseId');

async function listConversations(req, res) {
  res.status(200).json({ conversations: await service.listConversations(req.user.id) });
}

async function getListingConversation(req, res) {
  const listingId = parseId(req.params.id, 'Listing');
  res.status(200).json({ conversation: await service.getListingConversation(req.user.id, listingId) });
}

async function sendMessage(req, res) {
  const listingId = parseId(req.params.id, 'Listing');
  const { conversation, created } = await service.sendMessage(req.user.id, listingId, req.body);
  res.status(created ? 201 : 200).json({ conversation });
}

module.exports = { listConversations, getListingConversation, sendMessage };
