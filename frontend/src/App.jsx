import { BrowserRouter, Routes, Route, Link, Navigate } from 'react-router-dom';
import CreateListingPage from './pages/CreateListingPage';
import EditListingPage from './pages/EditListingPage';
import MyListingsPage from './pages/MyListingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <nav style={{ padding: 12 }}>
        <Link to="/my-listings">My listings</Link> · <Link to="/listings/new">New listing</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Navigate to="/listings/new" replace />} />
        <Route path="/listings/new" element={<CreateListingPage />} />
        <Route path="/listings/:id/edit" element={<EditListingPage />} />
        <Route path="/my-listings" element={<MyListingsPage />} />
        <Route path="*" element={<main><p>Page not found.</p></main>} />
      </Routes>
    </BrowserRouter>
  );
}