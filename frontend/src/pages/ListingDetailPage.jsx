import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getListing } from '../api/listings';
import { apiFetch, errorSummary } from '../api/client';
import { CATEGORIES, CONDITIONS } from '../constants/listings';
import { formatPrice, labelFor } from '../lib/format';
import OwnerActions from '../components/OwnerActions';

export default function ListingDetailPage() {
  const { id } = useParams();
  const [listing, setListing] = useState(null);
  const [sellerName, setSellerName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setListing(null);
    setError('');
    getListing(id)
      .then((r) => {
        setListing(r.listing);
        // Seller name is optional polish; ignore failures.
        apiFetch(`/users/${r.listing.sellerId}`)
          .then((u) => setSellerName((u.user ?? u).name ?? ''))
          .catch(() => {});
      })
      .catch((e) => setError(errorSummary(e)));
  }, [id]);

  if (error) return <main><p role="alert">{error}</p><Link to="/browse">Back to browse</Link></main>;
  if (!listing) return <main>Loading…</main>;

  return (
    <main style={{ textAlign: 'left' }}>
      <Link to="/browse">← Back to browse</Link>
      <h1>{listing.title}</h1>
      <div className="photo-row">
        {listing.photos.length
          ? listing.photos.map((p) => <img key={p.id} src={p.url} alt="" width={240} style={{ objectFit: 'cover' }} />)
          : <p>No photos.</p>}
      </div>
      <p><strong>{formatPrice(listing.price)}</strong> · {labelFor(CONDITIONS, listing.condition)} · {labelFor(CATEGORIES, listing.category)}</p>
      {listing.location && <p>Pickup: {listing.location}</p>}
      {sellerName && <p>Seller: {sellerName}</p>}
      <p>{listing.description}</p>
      {listing.status !== 'available' && <p role="status">This item is {listing.status}.</p>}
      <OwnerActions listing={listing} />
      {/* Seller contact (Frontend 3): add a "Message seller" button here once you know how MessagesPage starts a conversation. */}
    </main>
  );
}