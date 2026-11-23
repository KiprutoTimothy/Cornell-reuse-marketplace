import React from "react";
import { ArrowRight, MessageCircle, Recycle, Search, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ListingCard from '../components/ListingCard';

export default function HomePage({ listings }) {
  const navigate = useNavigate();
  return (
    <main>
      <section className="hero">
        <div className="hero-content page-shell">
          <div className="hero-copy">
            <div className="eyebrow">Built for the Cornell community</div>
            <h1>Pass useful things forward.</h1>
            <p>Buy, sell, give away, or donate reusable items around campus — without the clutter of a general marketplace.</p>
            <div className="hero-actions"><button className="btn btn-light" onClick={()=>navigate('/marketplace')}>Browse marketplace <ArrowRight size={18}/></button><button className="btn btn-outline-light" onClick={()=>navigate('/create')}>Post an item</button></div>
          </div>
          <div className="hero-card">
            <div className="hero-stat"><strong>Simple</strong><span>campus-first browsing</span></div>
            <div className="hero-stat"><strong>Local</strong><span>pickup around Cornell & Ithaca</span></div>
            <div className="hero-stat"><strong>Reusable</strong><span>keep useful items in circulation</span></div>
          </div>
        </div>
      </section>
      <section className="page-shell section-block">
        <div className="section-heading"><div><div className="eyebrow red">Fresh listings</div><h2>What students are sharing</h2></div><button className="text-link large" onClick={()=>navigate('/marketplace')}>View all <ArrowRight size={16}/></button></div>
        <div className="listing-grid">{listings.slice(0,4).map(l=><ListingCard listing={l} key={l.id}/>)}</div>
      </section>
      <section className="soft-section"><div className="page-shell feature-grid">
        <div className="feature-card"><Search/><h3>Find what you need</h3><p>Search and filter by category, condition, price, and pickup location.</p></div>
        <div className="feature-card"><MessageCircle/><h3>Contact sellers</h3><p>Use the message area to ask questions and coordinate pickup.</p></div>
        <div className="feature-card"><Recycle/><h3>Donate instead</h3><p>Browse local reuse and recycling resources when selling is not the right fit.</p></div>
        <div className="feature-card"><ShieldCheck/><h3>Campus-focused</h3><p>Designed around Cornell student workflows and future authentication integration.</p></div>
      </div></section>
    </main>
  );
}
