import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function OwnerActions({ listing }) {
  const { user } = useAuth();
  if (!user || listing.sellerId !== user.id) return null;
  return <Link to={`/listings/${listing.id}/edit`}>Edit listing</Link>;
}