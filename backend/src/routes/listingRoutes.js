// Backend 1: public marketplace browse and detail endpoints.
const router = require('express').Router();
const controller = require('../controllers/listingController');
router.get('/', controller.browseListings);
router.get('/:id', controller.getListing);
module.exports = router;
