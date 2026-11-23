import React from "react";
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import FilterPanel from '../components/FilterPanel';
import ListingCard from '../components/ListingCard';

export default function MarketplacePage({ listings }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [filters, setFilters] = useState({ category: 'All', condition: 'Any', maxPrice: 300, freeOnly: false });
  const filtered = useMemo(() => listings.filter(l => {
    const q = query.toLowerCase();
    return (!q || `${l.title} ${l.description} ${l.category}`.toLowerCase().includes(q)) &&
      (filters.category === 'All' || l.category === filters.category) &&
      (filters.condition === 'Any' || l.condition === filters.condition) &&
      (filters.freeOnly ? l.price === 0 : l.price <= filters.maxPrice);
  }).sort((a,b)=> sort==='price-low' ? a.price-b.price : sort==='price-high' ? b.price-a.price : b.createdAt.localeCompare(a.createdAt)), [listings, query, sort, filters]);

  return <main className="page-shell page-top">
    <div className="page-title-row"><div><div className="eyebrow red">Marketplace</div><h1>Browse reusable items</h1><p className="muted">Find furniture, electronics, textbooks, appliances, and more around campus.</p></div></div>
    <div className="search-toolbar"><div className="search-box"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search desk, mini fridge, textbook…"/></div><select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select></div>
    <div className="market-layout"><FilterPanel filters={filters} setFilters={setFilters}/><section><div className="results-row"><strong>{filtered.length} listings</strong><span className="muted">Showing current demo data</span></div><div className="listing-grid three">{filtered.map(l=><ListingCard key={l.id} listing={l}/>)}</div>{filtered.length===0 && <div className="empty-state">No listings match these filters.</div>}</section></div>
  </main>;
}
