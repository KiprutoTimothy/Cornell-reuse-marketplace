// Replace USE_MOCK with false when your Express backend is ready.
const USE_MOCK = true;
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export async function fetchListings() {
  if (USE_MOCK) return null;
  const res = await fetch(`${API_BASE}/api/listings`);
  if (!res.ok) throw new Error('Failed to load listings');
  return res.json();
}

export async function createListing(payload) {
  if (USE_MOCK) return null;
  const res = await fetch(`${API_BASE}/api/listings`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to create listing');
  return res.json();
}

export async function updateListing(id, payload) {
  if (USE_MOCK) return null;
  const res = await fetch(`${API_BASE}/api/listings/${id}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to update listing');
  return res.json();
}

export async function deleteListing(id) {
  if (USE_MOCK) return null;
  const res = await fetch(`${API_BASE}/api/listings/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete listing');
  return true;
}

export async function fetchResources(category = '') {
  if (USE_MOCK) return null;
  const qs = category ? `?category=${encodeURIComponent(category)}` : '';
  const res = await fetch(`${API_BASE}/api/resources${qs}`);
  if (!res.ok) throw new Error('Failed to load resources');
  return res.json();
}
