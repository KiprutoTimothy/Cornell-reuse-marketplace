import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getListings } from '../api/listings';
import { ApiError, errorSummary } from '../api/client';
import ActiveFilters from '../components/ActiveFilters';
import FilterBar from '../components/FilterBar';
import ListingCard from '../components/ListingCard';
import { activeFilters, buildQuery } from '../lib/browseFilters';
import { useBrowseFilters } from '../lib/useBrowseFilters';
import '../styles/browse.css';

const SKELETON_COUNT = 8;

const loadErrorMessage = (e) => (
  e instanceof ApiError ? errorSummary(e) : 'Could not reach the server. Check your connection and try again.'
);

export default function BrowsePage() {
  const { filters, values, errors, page, setField, clearField, clearAll, goToPage } = useBrowseFilters();
  const [result, setResult] = useState({ key: null, data: null, error: '' });
  const [reloadKey, setReloadKey] = useState(0);

  const queryString = buildQuery(filters, page);
  const requestKey = `${queryString}#${reloadKey}`;
  const chips = activeFilters(filters);

  useEffect(() => {
    let cancelled = false;
    getListings(queryString)
      .then((r) => { if (!cancelled) setResult({ key: requestKey, data: r, error: '' }); })
      .catch((e) => { if (!cancelled) setResult({ key: requestKey, data: null, error: loadErrorMessage(e) }); });
    return () => { cancelled = true; };
  }, [queryString, requestKey]);

  // Until the current request finishes, the previous results stay on screen (dimmed).
  const loading = result.key !== requestKey;
  const { data } = result;
  const error = loading ? '' : result.error;
  const pg = data?.pagination;
  // A link to a page that no longer exists (e.g. listings were deleted): go to the last one.
  useEffect(() => {
    if (!loading && pg && pg.totalPages > 0 && page > pg.totalPages) goToPage(pg.totalPages, { replace: true });
  }, [loading, pg, page, goToPage]);

  function changePage(p) {
    goToPage(p);
    window.scrollTo(0, 0);
  }

  const first = pg ? (pg.page - 1) * pg.limit + 1 : 0;
  const last = pg && data ? first + data.listings.length - 1 : 0;
  const isEmpty = pg && pg.total === 0;

  return (
    <main>
      <section className="hero">
        <h1>Give good stuff a second life.</h1>
        <p>Buy, sell and give away furniture, books and dorm essentials with people nearby.</p>
        <Link to="/listings/new" className="hero__cta">Post a listing</Link>
      </section>

      <FilterBar values={values} errors={errors} onChange={setField} />
      <ActiveFilters chips={chips} onRemove={clearField} onClearAll={clearAll} />

      {error && (
        <div className="browse-error" role="alert">
          <p>{error}</p>
          <button type="button" onClick={() => setReloadKey((k) => k + 1)}>Try again</button>
        </div>
      )}

      {!data && !error && (
        <>
          <p className="browse-sr-only" role="status">Loading listings…</p>
          <ul className="browse-grid" aria-hidden="true">
            {Array.from({ length: SKELETON_COUNT }, (_, i) => (
              <li key={i}><div className="browse-card browse-card--skeleton" /></li>
            ))}
          </ul>
        </>
      )}

      {pg && !isEmpty && data.listings.length > 0 && (
        <p className="browse-summary" role="status">
          Showing {first}–{last} of {pg.total} {pg.total === 1 ? 'listing' : 'listings'}
        </p>
      )}

      {isEmpty && (
        <div className="browse-empty" role="status">
          {chips.length > 0 ? (
            <>
              <p>No listings match your filters.</p>
              <button type="button" onClick={clearAll}>Clear filters</button>
            </>
          ) : (
            <>
              <p>There are no listings yet.</p>
              <Link to="/listings/new">Be the first to post one</Link>
            </>
          )}
        </div>
      )}

      {data && data.listings.length > 0 && (
        <ul className={`browse-grid${loading ? ' browse-grid--loading' : ''}`} aria-busy={loading}>
          {data.listings.map((l) => <li key={l.id}><ListingCard listing={l} /></li>)}
        </ul>
      )}

      {pg && pg.totalPages > 1 && (
        <nav className="browse-pagination" aria-label="Pagination">
          <button type="button" disabled={pg.page <= 1} onClick={() => changePage(pg.page - 1)}>Previous</button>
          <span>Page {pg.page} of {pg.totalPages}</span>
          <button type="button" disabled={pg.page >= pg.totalPages} onClick={() => changePage(pg.page + 1)}>Next</button>
        </nav>
      )}
    </main>
  );
}