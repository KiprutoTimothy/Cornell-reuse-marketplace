import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getListings } from '../api/listings';
import { errorSummary } from '../api/client';
import FilterBar from '../components/FilterBar';
import ListingCard from '../components/ListingCard';

const FILTER_KEYS = ['q', 'category', 'condition', 'minPrice', 'maxPrice', 'status', 'sort'];

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null); // { listings, pagination }
  const [error, setError] = useState('');

  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) ?? (k === 'sort' ? 'newest' : '')]));
  const page = Number(params.get('page') ?? 1);

  const query = new URLSearchParams();
  FILTER_KEYS.forEach((k) => {
    if (filters[k] && !(k === 'sort' && filters[k] === 'newest')) query.set(k, filters[k]);
  });
  if (page > 1) query.set('page', String(page));
  const queryString = query.toString();

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      getListings(queryString)
        .then((r) => { if (!cancelled) { setData(r); setError(''); } })
        .catch((e) => { if (!cancelled) setError(errorSummary(e)); });
    }, 300);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [queryString]);

  function setFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value); else next.delete(name);
    next.delete('page');
    setParams(next, { replace: true });
  }

  function goToPage(p) {
    const next = new URLSearchParams(params);
    if (p > 1) next.set('page', String(p)); else next.delete('page');
    setParams(next);
    window.scrollTo(0, 0);
  }

  const pg = data?.pagination;

  return (
    <main>
      <section className="hero">
        <h1>Give good stuff a second life.</h1>
        <p>Buy, sell and give away furniture, books and dorm essentials with people nearby.</p>
  <Link to="/listings/new" className="hero__cta">Post a listing</Link>
    </section>
      <FilterBar filters={filters} onChange={setFilter} onClear={() => setParams({}, { replace: true })} />
      {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
      {!data && !error && <p>Loading…</p>}
      {data && data.listings.length === 0 && <p>No listings match your filters.</p>}
      <div className="listing-grid">
        {data?.listings.map((l) => <ListingCard key={l.id} listing={l} />)}
      </div>
      {pg && pg.totalPages > 1 && (
        <nav className="pagination">
          <button disabled={pg.page <= 1} onClick={() => goToPage(pg.page - 1)}>Previous</button>
          <span>Page {pg.page} of {pg.totalPages} ({pg.total} listings)</span>
          <button disabled={pg.page >= pg.totalPages} onClick={() => goToPage(pg.page + 1)}>Next</button>
        </nav>
      )}
    </main>
  );
}