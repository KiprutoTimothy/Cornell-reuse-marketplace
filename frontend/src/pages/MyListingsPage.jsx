
import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext';
import { Link } from 'react-router-dom';
import { getMyListings, updateListing, deleteListing } from '../api/listings';
import { errorSummary } from '../api/client';
import { STATUSES } from '../constants/listings';

export default function MyListingsPage() {
  const { user } = useAuth();
  const [listings, setListings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    getMyListings(user.id)
      .then((r) => setListings(r.listings))
      .catch((e) => setError(errorSummary(e)));
  }, [user]);

  // ...changeStatus, remove, and the JSX stay the same

  async function changeStatus(id, status) {
    setError('');
    try {
      const { listing } = await updateListing(id, { status });
      setListings((ls) => ls.map((l) => (l.id === id ? listing : l)));
    } catch (e) { setError(errorSummary(e)); }
  }

  async function remove(id) {
    if (!window.confirm('Delete this listing and its photos? This cannot be undone.')) return;
    setError('');
    try {
      await deleteListing(id);
      setListings((ls) => ls.filter((l) => l.id !== id));
    } catch (e) { setError(errorSummary(e)); }
  }

  if (!listings && !error) return <main>Loading…</main>;

  return (
    <main>
      <h1>My listings</h1>
      <Link to="/listings/new">+ New listing</Link>
      {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
      {listings?.length === 0 && <p>You haven't posted anything yet.</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {listings?.map((l) => (
          <li key={l.id} style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
            {l.photos[0]
              ? <img src={l.photos[0].url} alt="" width={64} height={64} style={{ objectFit: 'cover' }} />
              : <div style={{ width: 64, height: 64, background: '#ddd' }} />}
            <div style={{ flex: 1 }}>
              <strong>{l.title}</strong>
              <div>{l.price === 0 ? 'Free' : `$${l.price.toFixed(2)}`}</div>
            </div>
            <select value={l.status} onChange={(e) => changeStatus(l.id, e.target.value)}>
              {STATUSES.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
            </select>
            <Link to={`/listings/${l.id}/edit`}>Edit</Link>
            <button onClick={() => remove(l.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </main>
  );
}