import { CATEGORIES, CONDITIONS, LIMITS } from '../constants/listings';

export default function FilterBar({ filters, onChange, onClear }) {
  const bind = (name) => ({ value: filters[name], onChange: (e) => onChange(name, e.target.value) });
  return (
    <div className="filter-bar">
      <input type="search" placeholder="Search listings…" aria-label="Search" {...bind('q')} />
      <select aria-label="Category" {...bind('category')}>
        <option value="">All categories</option>
        {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <select aria-label="Condition" {...bind('condition')}>
        <option value="">Any condition</option>
        {CONDITIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <input type="number" min="0" max={LIMITS.PRICE_MAX} placeholder="Min $" aria-label="Minimum price" {...bind('minPrice')} />
      <input type="number" min="0" max={LIMITS.PRICE_MAX} placeholder="Max $" aria-label="Maximum price" {...bind('maxPrice')} />
      <select aria-label="Sort" {...bind('sort')}>
        <option value="newest">Newest</option>
        <option value="oldest">Oldest</option>
        <option value="price_asc">Price: low to high</option>
        <option value="price_desc">Price: high to low</option>
      </select>
      <select aria-label="Status" {...bind('status')}>
        <option value="">Available</option>
        <option value="pending">Pending</option>
        <option value="sold">Sold</option>
        <option value="all">All statuses</option>
    </select>
      <button type="button" onClick={onClear}>Clear</button>
    </div>
  );
}