import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import NotificationCenter from './NotificationCenter.jsx';

export function initialsOf(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || '')
      .join('')
      .toUpperCase() || '?'
  );
}

function navLinkClass({ isActive }) {
  return isActive ? 'nav-link active' : 'nav-link';
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const onLoginRoute = location.pathname === '/login';

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" aria-label="Capstone Grid home">
          <span className="brand-mark">CG</span>
          <span className="brand-text">Capstone Grid</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink className={navLinkClass} to="/explore">Explore</NavLink>
          {user && <NavLink className={navLinkClass} to="/dashboard">Dashboard</NavLink>}
          {user && <NavLink className={navLinkClass} to="/sections">Sections</NavLink>}
          {user?.role === 'Student' && <NavLink className={navLinkClass} to="/projects">Projects</NavLink>}
          {user?.role === 'Teacher' && <NavLink className={navLinkClass} to="/projects">Project tracking</NavLink>}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <NotificationCenter />
              <div className="user-chip">
                <span className="avatar" aria-hidden="true">{initialsOf(user.name)}</span>
                <span className="user-meta">
                  <strong>{user.name}</strong>
                  <small>{user.role}</small>
                </span>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                className={onLoginRoute ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
                to="/login"
              >
                Log in
              </Link>
              <Link
                className={onLoginRoute ? 'btn btn-ghost btn-sm' : 'btn btn-primary btn-sm'}
                to="/register"
              >
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
