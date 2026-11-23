import { seedListings } from '../data/mockData';

const LISTINGS_KEY = 'big-red-market-listings-v1';
const USER_KEY = 'big-red-market-user-v1';
const MSG_KEY = 'big-red-market-messages-v1';

export function getListings() {
  const saved = localStorage.getItem(LISTINGS_KEY);
  if (!saved) {
    localStorage.setItem(LISTINGS_KEY, JSON.stringify(seedListings));
    return seedListings;
  }
  try { return JSON.parse(saved); } catch { return seedListings; }
}

export function saveListings(listings) {
  localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
}

export function getUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY)) || null; } catch { return null; }
}

export function saveUser(user) {
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(USER_KEY);
}

export function getMessages() {
  try { return JSON.parse(localStorage.getItem(MSG_KEY)) || {}; } catch { return {}; }
}

export function saveMessages(messages) {
  localStorage.setItem(MSG_KEY, JSON.stringify(messages));
}
