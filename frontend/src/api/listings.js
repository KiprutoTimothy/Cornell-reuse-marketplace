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

// Not built yet (open decisions #4 and Backend 1's read endpoints):
export const getListing = (id) => apiFetch(`/listings/${id}`);
export const getMyListings = () => apiFetch('/users/me/listings');