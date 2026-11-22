import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { isCornellEmail } from '../api/auth';
import { ApiError, errorSummary } from '../api/client';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/listings/new';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const next = {};
    if (!email.trim()) next.email = 'Cornell email is required.';
    else if (!isCornellEmail(email)) next.email = 'Must be a @cornell.edu email address.';
    if (!password) next.password = 'Password is required.';
    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const clientErrors = validate();
    if (Object.keys(clientErrors).length) return setErrors(clientErrors);

    setErrors({});
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.details.length) {
        const byField = {};
        err.details.forEach((d) => { byField[d.field] = d.message; });
        setErrors(byField);
      } else {
        setFormError(errorSummary(err));
      }
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount(demoEmail) {
    setEmail(demoEmail);
    setPassword('demo1234');
    setErrors({});
    setFormError('');
  }

  return (
    <main style={{ maxWidth: 420, margin: '32px auto', textAlign: 'left', padding: '0 16px' }}>
      <h1>Log in</h1>
      <p style={{ marginBottom: 16 }}>Sign in with your Cornell email to post listings or message sellers.</p>

      <form onSubmit={handleSubmit} noValidate>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <div>Cornell Email *</div>
          <input
            type="email"
            placeholder="netid@cornell.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
          {errors.email && <div role="alert" style={{ color: 'crimson' }}>{errors.email}</div>}
        </label>

        <label style={{ display: 'block', marginBottom: 12 }}>
          <div>Password *</div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
          {errors.password && <div role="alert" style={{ color: 'crimson' }}>{errors.password}</div>}
        </label>

        {formError && <div role="alert" style={{ color: 'crimson', marginBottom: 12 }}>{formError}</div>}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>

      <p style={{ marginTop: 16 }}>
        Need an account? <Link to="/register">Register here</Link>
      </p>

      {/* prototype helper same as backend/prisma/seed.js users */}
      <div style={{ marginTop: 24, padding: 12, border: '1px solid var(--border)', borderRadius: 6 }}>
        <div style={{ fontSize: 14, marginBottom: 8 }}>
          <strong>Prototype quick-fill (seeded DB users):</strong>
        </div>
        <button type="button" onClick={() => fillDemoAccount('alice@cornell.edu')} style={{ marginRight: 8 }}>
          Alice (User #1)
        </button>
        <button type="button" onClick={() => fillDemoAccount('bob@cornell.edu')}>
          Bob (User #2)
        </button>
      </div>
    </main>
  );
}
