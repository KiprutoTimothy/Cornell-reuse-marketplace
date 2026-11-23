// Seller contact routes (Backend 3). Two routers:
//   listingMessages: mounted at /api/listings   (GET/POST /:id/messages)
//   inbox:           mounted at /api/messages   (GET /conversations)
const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const controller = require('../controllers/messageController');

const listingMessages = express.Router();
listingMessages.get('/:id/messages', requireAuth, controller.getListingConversation);
listingMessages.post('/:id/messages', requireAuth, controller.sendMessage);

const inbox = express.Router();
inbox.get('/conversations', requireAuth, controller.listConversations);

module.exports = { listingMessages, inbox };
