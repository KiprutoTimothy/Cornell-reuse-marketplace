import { useState } from 'react';
import { addPhotos, removePhoto } from '../api/listings';
import { errorSummary } from '../api/client';
import { MAX_PHOTOS } from '../constants/listings';
import { validatePhotos } from '../lib/photos';

export default function PhotoManager({ listing, onListingChange }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const remaining = MAX_PHOTOS - listing.photos.length;

  async function handleAdd(e) {
    const files = Array.from(e.target.files);
    e.target.value = '';
    if (!files.length) return;
    const problem = validatePhotos(files, listing.photos.length);
    if (problem) return setError(problem);
    setBusy(true); setError('');
    try {
      const { listing: updated } = await addPhotos(listing.id, files);
      onListingChange(updated);
    } catch (err) { setError(errorSummary(err)); }
    finally { setBusy(false); }
  }

  async function handleRemove(photoId) {
    setBusy(true); setError('');
    try {
      await removePhoto(listing.id, photoId);
      onListingChange({ ...listing, photos: listing.photos.filter((p) => p.id !== photoId) });
    } catch (err) { setError(errorSummary(err)); }
    finally { setBusy(false); }
  }

  return (
    <section>
      <h3>Photos ({listing.photos.length}/{MAX_PHOTOS})</h3>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {listing.photos.map((p) => (
          <figure key={p.id} style={{ margin: 0 }}>
            <img src={p.url} alt="" width={120} height={120} style={{ objectFit: 'cover' }} />
            <button type="button" disabled={busy} onClick={() => handleRemove(p.id)}>Remove</button>
          </figure>
        ))}
      </div>
      {remaining > 0 ? (
        <label>Add photos ({remaining} more allowed){' '}
          <input type="file" multiple disabled={busy}
                 accept="image/jpeg,image/png,image/webp" onChange={handleAdd} />
        </label>
      ) : <p>Photo limit reached. Remove one to add another.</p>}
      {error && <div role="alert" style={{ color: 'crimson' }}>{error}</div>}
    </section>
  );
}