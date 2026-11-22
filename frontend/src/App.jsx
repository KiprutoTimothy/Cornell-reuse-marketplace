import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, RequireAuth, useAuth } from './auth/AuthContext';
import CreateListingPage from './pages/CreateListingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import MessagesPage from './pages/MessagesPage';

function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 20px',
        borderBottom: '1px solid var(--border)',
        textAlign: 'left',
      }}
    >
      <div>
        <Link to="/my-listings">My listings</Link> ·{' '}
        <Link to="/listings/new">New listing</Link> ·{' '}
        <Link to="/messages">Messages</Link>
      </div>

      <div>
        {user ? (
          <span>
            Signed in as <strong>{user.name}</strong> ({user.email}){' '}
            <button type="button" onClick={handleLogout} style={{ marginLeft: 8 }}>
              Log out
            </button>
          </span>
        ) : (
          <>
            <Link to="/login">Log in</Link> · <Link to="/register">Register</Link>
          </>
        )}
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
          <Route path="/" element={<Navigate to="/listings/new" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/listings/new"
            element={
              <RequireAuth>
                <CreateListingPage />
              </RequireAuth>
            }
          />
          <Route
            path="/messages"
            element={
              <RequireAuth>
                <MessagesPage />
              </RequireAuth>
            }
          />

          {/* STUBS from Frontend 2: replace with real pages once Backend 1 endpoints exist */}
          <Route
            path="/listings/:id/edit"
            element={
              <RequireAuth>
                <div>Edit listing (pending GET /listings/:id)</div>
              </RequireAuth>
            }
          />
          <Route
            path="/my-listings"
            element={
              <RequireAuth>
                <div>My listings (pending GET /users/me/listings)</div>
              </RequireAuth>
            }
          />
          <Route path="*" element={<main><p>Page not found.</p></main>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}