import { useNavigate } from 'react-router-dom';
import ListingForm from '../components/ListingForm';
import { createListing, addPhotos } from '../api/listings';
import { errorSummary } from '../api/client';

export default function CreateListingPage() {
  const navigate = useNavigate();

  async function handleSubmit(payload, files) {
    const { listing } = await createListing(payload);
    if (files.length) {
      try {
        await addPhotos(listing.id, files);
      } catch (err) {
        // Listing exists already; send them to edit so they can retry the photos.
        navigate(`/listings/${listing.id}/edit`, {
          state: { notice: `Listing created, but photos failed: ${errorSummary(err)}` },
        });
        return;
      }
    }
    navigate('/my-listings');
  }

  return (
    <main>
      <h1>Create a listing</h1>
      <ListingForm withPhotos submitLabel="Post listing" onSubmit={handleSubmit} />
    </main>
  );
}