// Listing creation and management routes (Backend 2), mounted at /api/listings.
// Read routes (GET) live in Backend 1's listingRoutes.js on the same path.
const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const uploadPhotos = require('../middleware/uploadPhotos');
const controller = require('../controllers/listingManagementController');

const router = express.Router();

router.post('/', requireAuth, controller.createListing);
router.patch('/:id', requireAuth, controller.updateListing);
router.delete('/:id', requireAuth, controller.deleteListing);

// Photos: ownership is checked before the upload step writes any file.
router.post('/:id/photos', requireAuth, controller.loadOwnedListing, uploadPhotos, controller.addPhotos);
router.delete('/:id/photos/:photoId', requireAuth, controller.deletePhoto);

module.exports = router;
