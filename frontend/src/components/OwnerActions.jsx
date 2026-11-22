import { Link } from 'react-router-dom';
import { getCurrentUserId } from '../auth/currentUser';

// Renders nothing unless the logged-in user owns the listing.
export default function OwnerActions({ listing }) {
  if (listing.sellerId !== getCurrentUserId()) return null;
  return <Link to={`/listings/${listing.id}/edit`}>Edit listing</Link>;
}
