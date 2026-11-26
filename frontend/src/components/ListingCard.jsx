import { Link } from 'react-router-dom';
import { CONDITIONS } from '../constants/listings';
import { formatPrice, labelFor } from '../lib/format';

export default function ListingCard({ listing }) {
  const thumb = listing.photos?.[0];
  const unavailable = listing.status !== 'available';
  return (
    <Link to={`/listings/${listing.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <article className={`listing-card${unavailable ? ' listing-card--faded' : ''}`}>
        <div className="listing-card__media">
          {thumb
            ? <img className="listing-card__img" src={thumb.url} alt="" />
            : <div className="listing-card__placeholder">No photo</div>}
          {unavailable && (
            <span className={`badge badge--${listing.status}`}>
              {listing.status === 'sold' ? 'Sold' : 'Pending'}
            </span>
          )}
        </div>
        <div className="listing-card__body">
          <div className="listing-card__title">{listing.title}</div>
          <div className="listing-card__price">{formatPrice(listing.price)}</div>
          <div className="listing-card__meta">{labelFor(CONDITIONS, listing.condition)}</div>
        </div>
      </article>
    </Link>
  );
}