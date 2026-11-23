import React from "react";
import { Heart, MapPin } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ListingCard({ listing }) {
  const navigate = useNavigate();
  return (
    <article className="listing-card" onClick={() => navigate(`/listing/${listing.id}`)}>
      <div className="listing-image-wrap">
        <img className="listing-image" src={listing.image} alt="" />
        <button className="heart-btn" aria-label="Save listing" onClick={(e) => e.stopPropagation()}><Heart size={18}/></button>
      </div>
      <div className="listing-card-body">
        <div className="price">{listing.price === 0 ? 'Free' : `$${listing.price}`}</div>
        <h3>{listing.title}</h3>
        <div className="badge-row"><span className="badge">{listing.condition}</span><span className="badge">{listing.category}</span></div>
        <div className="muted location"><MapPin size={14}/>{listing.location}</div>
      </div>
    </article>
  );
}
