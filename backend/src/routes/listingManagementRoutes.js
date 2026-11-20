// Listing creation and management routes (Backend 2), mounted at /api/listings.
// Read routes (GET) live in Backend 1's listingRoutes.js on the same path.
const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const controller = require('../controllers/listingManagementController');

const router = express.Router();

router.post('/', requireAuth, controller.createListing);
router.patch('/:id', requireAuth, controller.updateListing);
router.delete('/:id', requireAuth, controller.deleteListing);

module.exports = router;
