import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/client.js';
import RoleSelect from '../components/RoleSelect.jsx';
import './LoginPage.css';

function EyeToggleIcon({ visible }) {
  if (visible) {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 3L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M10.6 10.6A2.5 2.5 0 0013.4 13.4M9.9 5.2A9.8 9.8 0 0112 5C17 5 20.7 8.4 22 12C21.4 13.7 20.3 15.3 18.8 16.5M6.6 6.7C4.5 8.1 3 10 2 12C3.3 15.6 7 19 12 19C13.9 19 15.6 18.5 17.1 17.7"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M2 12C3.3 8.2 7 5 12 5C17 5 20.7 8.2 22 12C20.7 15.8 17 19 12 19C7 19 3.3 15.8 2 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [role, setRole] = useState('Student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) {
    return (
      <div className="page-loader">
        <span className="spinner" aria-hidden="true" />
        Checking your session...
      </div>
    );
  }

  if (user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password, role });
      setEmail('');
      setPassword('');
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not log in. Please try again.'));
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page cg-login-page">
      <aside className="auth-aside">
        <div>
          <span className="eyebrow">Welcome back</span>
          <h2>Your capstone work is waiting.</h2>
          <p>
            Pick up your project, review submissions or check the latest feedback from your
            supervisor.
          </p>
        </div>
        <ul className="auth-list">
          <li>Private project repositories</li>
          <li>Structured feedback, marks and ratings</li>
          <li>Milestones and deadline tracking</li>
        </ul>
      </aside>

      <div className="auth-main">
        <div className="auth-card">
          <header className="auth-header">
            <h1>Log in to Capstone Grid</h1>
            <p className="muted">Use the account type that matches your role.</p>
          </header>

          {location.state?.message && (
            <div className="alert alert-success" role="status">{location.state.message}</div>
          )}
          {error && <div className="alert alert-error" role="alert">{error}</div>}

          <form onSubmit={handleSubmit} noValidate autoComplete="off">
            <RoleSelect value={role} onChange={setRole} />

            <label className="field">
              <span className="field-label">Email address</span>
              <input
                type="email"
                name="login-email-entry"
                autoComplete="off"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError('');
                }}
                placeholder="you@university.edu"
                required
              />
            </label>

            <div className="field">
              <div className="cg-login-field-head">
                <label className="field-label" htmlFor="login-password-input">Password</label>
                <Link className="cg-login-forgot" to="/forgot-password">
                  Forgot password?
                </Link>
              </div>
              <div className="cg-login-password-wrap">
                <input
                  id="login-password-input"
                  type={showPassword ? 'text' : 'password'}
                  name="login-password-entry"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="cg-login-eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  <EyeToggleIcon visible={showPassword} />
                </button>
              </div>
            </div>

            <button
              className="btn btn-primary btn-block cg-login-submit"
              type="submit"
              disabled={submitting}
            >
              {submitting && <span className="cg-login-spinner" aria-hidden="true" />}
              {submitting ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <p className="auth-switch">
            New to Capstone Grid? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
