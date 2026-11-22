import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import CreateListingPage from './pages/CreateListingPage';

export default function App() {
  return (
    <BrowserRouter>
      <nav style={{ padding: 12 }}>
        <Link to="/my-listings">My listings</Link> · <Link to="/listings/new">New listing</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Navigate to="/listings/new" replace />} />
        <Route path="/listings/new" element={<CreateListingPage />} />
        {/* STUBS: replace with real pages once the endpoints exist */}
        <Route path="/listings/:id/edit" element={<div>Edit listing (pending GET /listings/:id)</div>} />
        <Route path="/my-listings" element={<div>My listings (pending GET /users/me/listings)</div>} />
        <Route path="*" element={<main><p>Page not found.</p></main>} />
      </Routes>
    </BrowserRouter>
  );
}