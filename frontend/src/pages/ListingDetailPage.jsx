import React from "react";
import { ArrowLeft, MapPin, Send, UserRound } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

export default function ListingDetailPage({ listings, messages, onSendMessage }) {
  const {id}=useParams(); const navigate=useNavigate(); const listing=listings.find(l=>l.id===id); const [text,setText]=useState('');
  const thread=useMemo(()=>messages[id] || [{from:'seller',text:'Hi! Feel free to ask about the item or pickup timing.',time:'Today'}],[messages,id]);
  if(!listing) return <main className="page-shell page-top"><div className="empty-state">Listing not found.</div></main>;
  const send=(e)=>{e.preventDefault(); if(!text.trim())return; onSendMessage(id,{from:'me',text:text.trim(),time:'Now'}); setText('');};
  return <main className="page-shell page-top"><button className="back-link" onClick={()=>navigate(-1)}><ArrowLeft size={17}/> Back to listings</button><div className="detail-layout"><section className="product-panel"><img className="detail-image" src={listing.image} alt=""/><div className="detail-copy"><div className="price large">{listing.price===0?'Free':`$${listing.price}`}</div><h1>{listing.title}</h1><div className="badge-row"><span className="badge">{listing.condition}</span><span className="badge">{listing.category}</span></div><p className="muted location"><MapPin size={15}/>{listing.location} · {listing.availability}</p><h3>Description</h3><p>{listing.description}</p></div></section><aside className="message-panel"><div className="seller-head"><span className="avatar large"><UserRound size={20}/></span><div><strong>{listing.seller}</strong><small>{listing.sellerYear} · Seller</small></div></div><div className="message-thread">{thread.map((m,i)=><div className={`bubble ${m.from==='me'?'me':''}`} key={i}><span>{m.text}</span><small>{m.time}</small></div>)}</div><form className="message-compose" onSubmit={send}><input value={text} onChange={e=>setText(e.target.value)} placeholder="Type a message…"/><button className="btn btn-primary square"><Send size={17}/></button></form></aside></div></main>;
}
