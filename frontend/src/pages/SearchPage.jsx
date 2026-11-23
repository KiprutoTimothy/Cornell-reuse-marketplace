import React from "react";
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import FilterPanel from '../components/FilterPanel';
import ListingCard from '../components/ListingCard';

export default function SearchPage({ listings }) {
  const [query, setQuery] = useState('desk');
  const [filters, setFilters] = useState({ category: 'All', condition: 'Any', maxPrice: 200, freeOnly: false });
  const matches = useMemo(()=>listings.filter(l => (!query || `${l.title} ${l.description}`.toLowerCase().includes(query.toLowerCase())) && (filters.category==='All'||l.category===filters.category) && (filters.condition==='Any'||l.condition===filters.condition) && (filters.freeOnly ? l.price===0 : l.price<=filters.maxPrice)),[listings,query,filters]);
  return <main className="page-shell page-top"><div className="eyebrow red">Advanced search</div><h1>Search & filtering</h1><div className="search-hero"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search listings"/>{query && <button className="icon-btn" onClick={()=>setQuery('')}><X size={18}/></button>}<button className="btn btn-primary"><SlidersHorizontal size={17}/> Search</button></div><div className="market-layout"><FilterPanel filters={filters} setFilters={setFilters}/><section><div className="results-row"><strong>{matches.length} results {query && `for “${query}”`}</strong><div className="chip-row">{filters.category!=='All'&&<span className="chip">{filters.category}</span>}{filters.condition!=='Any'&&<span className="chip">{filters.condition}</span>}<span className="chip">≤ ${filters.maxPrice}</span></div></div><div className="listing-grid three">{matches.map(l=><ListingCard key={l.id} listing={l}/>)}</div></section></div></main>;
}
