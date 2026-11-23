import React from "react";
const categories = ['All', 'Furniture', 'Appliances', 'Electronics', 'Textbooks', 'Clothing', 'Other'];
const conditions = ['Any', 'Like New', 'Good', 'Fair'];

export default function FilterPanel({ filters, setFilters, compact = false }) {
  const update = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  return (
    <aside className={`filter-panel ${compact ? 'compact' : ''}`}>
      <div className="filter-title-row"><h3>Filters</h3><button className="text-link" onClick={() => setFilters({ category: 'All', condition: 'Any', maxPrice: 300, freeOnly: false })}>Clear</button></div>
      <label>Category
        <select value={filters.category} onChange={(e)=>update('category', e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select>
      </label>
      <label>Condition
        <select value={filters.condition} onChange={(e)=>update('condition', e.target.value)}>{conditions.map(c=><option key={c}>{c}</option>)}</select>
      </label>
      <label>Max price <strong>${filters.maxPrice}</strong>
        <input type="range" min="0" max="300" step="10" value={filters.maxPrice} onChange={(e)=>update('maxPrice', Number(e.target.value))}/>
      </label>
      <label className="check-row"><input type="checkbox" checked={filters.freeOnly} onChange={(e)=>update('freeOnly', e.target.checked)}/> Free items only</label>
    </aside>
  );
}
