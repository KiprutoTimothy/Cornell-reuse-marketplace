import { apiFetch } from './client';

export const createListing = (fields) => apiFetch('/listings', { method: 'POST', json: fields });
export const updateListing = (id, changes) => apiFetch(`/listings/${id}`, { method: 'PATCH', json: changes });
export const deleteListing = (id) => apiFetch(`/listings/${id}`, { method: 'DELETE' });

export function addPhotos(id, files) {
  const formData = new FormData();
  files.forEach((f) => formData.append('photos', f)); // field name must be "photos"
  return apiFetch(`/listings/${id}/photos`, { method: 'POST', formData });
}
export const removePhoto = (id, photoId) =>
  apiFetch(`/listings/${id}/photos/${photoId}`, { method: 'DELETE' });

// Backend 1: { listings, pagination: { page, limit, total, totalPages } }
export const getListings = (queryString = '') =>
  apiFetch(`/listings${queryString ? `?${queryString}` : ''}`);

export const getListing = (id) => apiFetch(`/listings/${id}`);

// TEMPORARY until GET /api/users/me/listings exists (open decision #4).
// Fetches up to 100 listings of any status and keeps the given user's.
export async function getMyListings(userId) {
  const { listings } = await apiFetch('/listings?status=all&limit=100');
  return { listings: listings.filter((l) => l.sellerId === userId) };
}