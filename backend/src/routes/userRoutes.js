// Public user profiles (Backend 3), mounted at /api/users.
// Backend 2's GET /api/users/me/listings can be added to its own router on the
// same path; it doesn't clash with /:id.
const express = require('express');
const controller = require('../controllers/authController');

const router = express.Router();

router.get('/:id', controller.getUser);

module.exports = router;
