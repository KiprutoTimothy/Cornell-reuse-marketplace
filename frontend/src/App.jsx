
import { AuthProvider, RequireAuth, useAuth } from './auth/AuthContext';
import BrowsePage from './pages/BrowsePage';
import ListingDetailPage from './pages/ListingDetailPage';
import CreateListingPage from './pages/CreateListingPage';
import EditListingPage from './pages/EditListingPage';
import MyListingsPage from './pages/MyListingsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import MessagesPage from './pages/MessagesPage';
import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate, useLocation } from 'react-router-dom';

function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // Close the mobile menu after navigating
  useEffect(() => { setOpen(false); }, [location.pathname]);

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <nav className="site-nav">
      <Link className="site-nav__brand" to="/browse">Cornell Reuse</Link>

      <button
        type="button"
        className="site-nav__toggle"
        aria-expanded={open}
        aria-label="Toggle menu"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? '✕' : '☰'}
      </button>

      <div className={`site-nav__menu${open ? ' open' : ''}`}>
        <div className="site-nav__links">
          <Link to="/browse">Browse</Link>
          <Link to="/my-listings">My listings</Link>
          <Link to="/listings/new">New listing</Link>
          <Link to="/messages">Messages</Link>
        </div>

        <div className="site-nav__user">
          {user ? (
            <>
              <span>Signed in as <strong>{user.name}</strong></span>
              <button type="button" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NavBar />
        <Routes>
          <Route path="/" element={<Navigate to="/browse" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Public */}
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/listings/:id" element={<ListingDetailPage />} />

          {/* Logged in */}
          <Route path="/listings/new" element={<RequireAuth><CreateListingPage /></RequireAuth>} />
          <Route path="/listings/:id/edit" element={<RequireAuth><EditListingPage /></RequireAuth>} />
          <Route path="/my-listings" element={<RequireAuth><MyListingsPage /></RequireAuth>} />
          <Route path="/messages" element={<RequireAuth><MessagesPage /></RequireAuth>} />

          <Route path="*" element={<main><p>Page not found.</p></main>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}