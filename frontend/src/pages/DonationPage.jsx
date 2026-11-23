import React from "react";
import { CheckCircle2, Clock3, MapPin, Recycle, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { donationResources } from '../data/mockData';

export default function DonationPage() {
  const [query,setQuery]=useState(''); const [category,setCategory]=useState('All');
  const rows=useMemo(()=>donationResources.filter(r=>(category==='All'||r.categories.includes(category))&&(!query||`${r.name} ${r.accepted}`.toLowerCase().includes(query.toLowerCase()))),[query,category]);
  return <main className="page-shell page-top"><div className="eyebrow red">Reuse beyond resale</div><h1>Donation & recycling resources</h1><p className="muted">A frontend directory for local organizations that can accept reusable or recyclable items. Entries below are demo content and should be verified before production use.</p><div className="search-toolbar"><div className="search-box"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search organizations or accepted items"/></div><select value={category} onChange={e=>setCategory(e.target.value)}>{['All','Furniture','Appliances','Electronics','Textbooks','Clothing','Other'].map(x=><option key={x}>{x}</option>)}</select></div><div className="resource-list">{rows.map(r=><article className="resource-card" key={r.id}><div className="resource-icon"><Recycle/></div><div className="resource-main"><div className="resource-title"><h3>{r.name}</h3><span className="verified"><CheckCircle2 size={14}/> Verified field</span></div><p>{r.accepted}</p><div className="resource-meta"><span><MapPin size={14}/>{r.location}</span><span><Clock3 size={14}/>{r.hours}</span></div></div><div className="resource-side"><strong>Contact</strong><p>{r.contact}</p><strong>Restrictions</strong><p>{r.restrictions}</p><small>{r.verified}</small></div></article>)}</div></main>;
}
