import { apiFetch } from './client';

export function isCornellEmail(email) {
  return /^[^@\s]+@cornell\.edu$/i.test(email.trim());
}

export function login({ email, password }) {
  return apiFetch('/auth/login', {
    method: 'POST',
    json: { email: email.trim().toLowerCase(), password },
  });
}

export function register({ name, email, password }) {
  return apiFetch('/auth/register', {
    method: 'POST',
    json: { name: name.trim(), email: email.trim().toLowerCase(), password },
  });
}

export async function logoutRequest() {
  await apiFetch('/auth/logout', { method: 'POST' }).catch(() => null);
}

export async function fetchCurrentUser() {
  const data = await apiFetch('/auth/me');
  return data.user;
}

export async function fetchPublicUser(userId) {
  const data = await apiFetch(`/users/${userId}`);
  return data.user;
}