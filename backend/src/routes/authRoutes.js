// Auth routes (Backend 3), mounted at /api/auth.
const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const controller = require('../controllers/authController');

const router = express.Router();

router.post('/register', controller.register);
router.post('/login', controller.login);
router.post('/logout', controller.logout);
router.get('/me', requireAuth, controller.me);

module.exports = router;
