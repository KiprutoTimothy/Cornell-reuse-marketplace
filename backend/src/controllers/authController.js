// HTTP layer for auth and public user profiles (Backend 3).
const service = require('../services/authService');
const { bearerToken } = require('../middleware/requireAuth');
const { parseId } = require('../utils/parseId');

async function register(req, res) {
  res.status(201).json(await service.register(req.body));
}

async function login(req, res) {
  res.status(200).json(await service.login(req.body));
}

// Always 204, even with no or an unknown token, so logging out never fails.
async function logout(req, res) {
  await service.logout(bearerToken(req));
  res.status(204).end();
}

async function me(req, res) {
  res.status(200).json({ user: await service.getMe(req.user.id) });
}

async function getUser(req, res) {
  const id = parseId(req.params.id, 'User');
  res.status(200).json({ user: await service.getPublicUser(id) });
}

module.exports = { register, login, logout, me, getUser };
