import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import ListingForm from '../components/ListingForm';
import PhotoManager from '../components/PhotoManager';
import { getListing, updateListing } from '../api/listings';
import { errorSummary } from '../api/client';

export default function EditListingPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const [listing, setListing] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getListing(id).then((r) => setListing(r.listing)).catch((e) => setLoadError(errorSummary(e)));
  }, [id]);

  async function handleSubmit(changes) {
    const { listing: updated } = await updateListing(id, changes);
    setListing(updated);
    setSaved(true);
  }

  if (loadError) return <main><p role="alert">{loadError}</p></main>;
  if (!listing) return <main>Loading…</main>;

  return (
    <main>
      <h1>Edit listing</h1>
      {state?.notice && <p role="status">{state.notice}</p>}
      {saved && <p role="status">Saved.</p>}
      {/* key remounts the form so its "unchanged" baseline resets after each save */}
      <ListingForm key={listing.updatedAt} initial={listing} submitLabel="Save changes" onSubmit={handleSubmit} />
      <PhotoManager listing={listing} onListingChange={setListing} />
    </main>
  );
}