import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, CONDITIONS } from '../constants/listings';
import { formatPrice, labelFor } from '../lib/format';
import { timeAgo } from '../lib/timeAgo';

export default function ListingCard({ listing }) {
  const [imageFailed, setImageFailed] = useState(false);
  const thumb = listing.photos?.[0];
  const unavailable = listing.status !== 'available';
  const details = [labelFor(CONDITIONS, listing.condition), labelFor(CATEGORIES, listing.category)];
  const footer = [listing.location, timeAgo(listing.createdAt)].filter(Boolean);

  return (
    <Link to={`/listings/${listing.id}`} className={`browse-card${unavailable ? ' browse-card--faded' : ''}`}>
      <div className="browse-card__media">
        {thumb && !imageFailed
          ? <img className="browse-card__img" src={thumb.url} alt="" loading="lazy" onError={() => setImageFailed(true)} />
          : <div className="browse-card__placeholder">No photo</div>}
        {unavailable && (
          <span className={`browse-badge browse-badge--${listing.status}`}>
            {listing.status === 'sold' ? 'Sold' : 'Pending'}
          </span>
        )}
      </div>
      <div className="browse-card__body">
        <div className="browse-card__title">{listing.title}</div>
        <div className="browse-card__price">{formatPrice(listing.price)}</div>
        <div className="browse-card__meta">{details.join(' · ')}</div>
        {footer.length > 0 && <div className="browse-card__meta">{footer.join(' · ')}</div>}
      </div>
    </Link>
  );
}