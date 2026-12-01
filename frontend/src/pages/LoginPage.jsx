import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/client.js';
import RoleSelect from '../components/RoleSelect.jsx';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [role, setRole] = useState('Student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="auth-page">
      <aside className="auth-aside">
        <div>
          <span className="eyebrow">CAPSTONE GRID</span>

          <h2>
            Welcome back.
            <br />
            Let's continue
            <br />
            building something
            <br />
            <span>great.</span>
          </h2>

          <p>
            Your academic projects, team collaboration and
            progress updates — all in one organized workspace.
          </p>
        </div>

        <ul className="auth-list">
          <li>✓ Manage your academic projects</li>
          <li>✓ Collaborate with your team</li>
          <li>✓ Track milestones and deadlines</li>
          <li>✓ Receive feedback from supervisors</li>
        </ul>

        <div className="auth-aside-footer">
          <span>Ideas into innovation.</span>
        </div>
      </aside>

      <div className="auth-main">
        <div className="auth-card">
          <header className="auth-header">
            <span className="eyebrow">YOUR WORKSPACE</span>
            <h1>Sign in to your account</h1>
            <p className="muted">
              Welcome back! Please enter your details.
            </p>
          </header>

          {location.state?.message && (
            <div className="alert alert-success" role="status">
              {location.state.message}
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate autoComplete="off">
            <RoleSelect value={role} onChange={setRole} />

            <label className="field">
              <span className="field-label">Email address</span>
              <input
                type="email"
                name="login-email-entry"
                autoComplete="off"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <input
                type="password"
                name="login-password-entry"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
              />
            </label>

            <div className="auth-switch">
              <Link to="/forgot-password">
                Forgot password?
              </Link>
            </div>

            <button
              className="btn btn-primary btn-block"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign in to Capstone Grid →'}
            </button>
          </form>

          <div className="auth-switch">
            Don't have an account?{' '}
            <Link to="/register">Create an account</Link>
          </div>

          <p className="muted" style={{ textAlign: 'center', fontSize: '12px' }}>
            Your academic journey starts here.
          </p>
        </div>
      </div>
    </div>
  );
}