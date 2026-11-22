import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { isCornellEmail } from '../api/auth';
import { ApiError, errorSummary } from '../api/client';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate() {
    const next = {};
    if (!name.trim()) next.name = 'Full name is required.';
    if (!email.trim()) next.email = 'Cornell email is required.';
    else if (!isCornellEmail(email)) next.email = 'Must be a @cornell.edu email address.';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (password !== confirmPassword) next.confirmPassword = 'Passwords do not match.';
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
      await register({ name, email, password });
      navigate('/listings/new', { replace: true });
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

  return (
    <main style={{ maxWidth: 420, margin: '32px auto', textAlign: 'left', padding: '0 16px' }}>
      <h1>Register</h1>
      <p style={{ marginBottom: 16 }}>Create an account with your Cornell student email.</p>

      <form onSubmit={handleSubmit} noValidate>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <div>Name *</div>
          <input
            value={name}
            placeholder="Alex Cornell"
            onChange={(e) => setName(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
          {errors.name && <div role="alert" style={{ color: 'crimson' }}>{errors.name}</div>}
        </label>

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
          <div>Password (min 8 chars) *</div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
          {errors.password && <div role="alert" style={{ color: 'crimson' }}>{errors.password}</div>}
        </label>

        <label style={{ display: 'block', marginBottom: 12 }}>
          <div>Confirm Password *</div>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
          {errors.confirmPassword && <div role="alert" style={{ color: 'crimson' }}>{errors.confirmPassword}</div>}
        </label>

        {formError && <div role="alert" style={{ color: 'crimson', marginBottom: 12 }}>{formError}</div>}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <p style={{ marginTop: 16 }}>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
      <p style={{ marginTop: 12, fontSize: 13 }}>
        Note: In prototype mode, newly registered accounts work for UI navigation and messaging, while creating database listings requires a seeded user until Backend 3 connects registration to SQLite.
      </p>
    </main>
  );
}