import { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import {
  login as loginApi,
  register as registerApi,
  logoutRequest,
  fetchCurrentUser,
} from '../api/auth';
import { getAuthSession, setAuthSession, clearAuthSession } from './currentUser';

const AuthContext = createContext(null);

function getValidInitialSession() {
  const saved = getAuthSession();
  if (saved && !saved.token) {
    clearAuthSession();
    return null;
  }
  return saved;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getValidInitialSession);

  useEffect(() => {
    if (!session?.token) return;
    let cancelled = false;

    fetchCurrentUser()
      .then((user) => {
        if (cancelled) return;
        const refreshed = { user, token: session.token };
        setAuthSession(refreshed);
        setSession(refreshed);
      })
      .catch(() => {
        if (cancelled) return;
        clearAuthSession();
        setSession(null);
      });

    return () => {
      cancelled = true;
    };
  }, [session?.token]);

  async function login(credentials) {
    const next = await loginApi(credentials);
    setAuthSession(next);
    setSession(next);
    return next.user;
  }

  async function register(details) {
    const next = await registerApi(details);
    setAuthSession(next);
    setSession(next);
    return next.user;
  }

  async function logout() {
    await logoutRequest();
    clearAuthSession();
    setSession(null);
  }

  const value = {
    user: session?.user ?? null,
    token: session?.token ?? null,
    isAuthenticated: Boolean(session?.user && session?.token),
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children;
}