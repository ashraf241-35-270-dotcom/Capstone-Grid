
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate
} from 'react-router-dom';

import { useState } from 'react';
import Navbar, { initialsOf } from './Navbar.jsx';
import NotificationCenter from './NotificationCenter.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function SidebarLink({ to, icon, children }) {
  return (
    <NavLink
      to={to}
      end={to === '/dashboard'}
      className={({ isActive }) =>
        `cg-nav-link${isActive ? ' active' : ''}`
      }
    >
      <span className="cg-nav-icon">{icon}</span>
      <span>{children}</span>
    </NavLink>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');

  const authPaths = [
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password'
  ];

  const isAuthPage = authPaths.includes(location.pathname);

  function handleLogout() {
    logout();
    navigate('/');
  }

  function handleSearch(event) {
    event.preventDefault();

    const query = search.trim();

    if (!query) return;

    navigate(`/explore?search=${encodeURIComponent(query)}`);
    setSidebarOpen(false);
  }

  if (!user || isAuthPage) {
    return (
      <div className="app-shell">
        <Navbar />

        <main className="app-main">
          <Outlet />
        </main>

        <footer className="footer">
          <div className="container footer-inner">
            <span>Capstone Grid</span>
            <span>
              Centralized capstone submissions, reviews and archive.
            </span>
          </div>

          <div className="container footer-legal">
            &copy; 2026 Grid Team. All rights reserved.
          </div>
        </footer>
      </div>
    );
  }

  const isTeacher = user.role === 'Teacher';

  return (
    <div className="cg-app-shell cg-layout-v2">

      {/* SIDEBAR */}

      <aside className={`cg-sidebar ${sidebarOpen ? 'cg-sidebar-open' : ''}`}>

        <Link to="/dashboard" className="cg-brand">
          <span className="cg-brand-logo">CG</span>

          <span className="cg-brand-name">
            <strong>Capstone Grid</strong>
            <small>Academic Workspace</small>
          </span>
        </Link>

        <div className="cg-sidebar-section">
          WORKSPACE
        </div>

        <nav className="cg-sidebar-nav">

          <SidebarLink to="/dashboard" icon="⌂">
            Dashboard
          </SidebarLink>

          <SidebarLink to="/projects" icon="▣">
            {isTeacher ? 'Project Reviews' : 'My Projects'}
          </SidebarLink>

          <SidebarLink to="/sections" icon="▤">
            Sections
          </SidebarLink>

          <SidebarLink to="/explore" icon="⌕">
            Explore Projects
          </SidebarLink>

        </nav>

        <div className="cg-sidebar-section cg-discover-label">
          GENERAL
        </div>

        <nav className="cg-sidebar-nav">

          <SidebarLink to="/projects" icon="▥">
            Project Tracking
          </SidebarLink>

          <SidebarLink to="/explore" icon="◇">
            Public Project Grid
          </SidebarLink>

        </nav>

        {/* USER PROFILE */}

        <div className="cg-sidebar-bottom">

          <div className="cg-sidebar-user">

            <span className="cg-avatar">
              {initialsOf(user.name)}
            </span>

            <div className="cg-user-info">
              <strong>{user.name}</strong>
              <small>{user.role}</small>
            </div>

          </div>

          <button
            type="button"
            className="cg-logout-button"
            onClick={handleLogout}
          >
            <span>↪</span>
            Log out
          </button>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <div className="cg-main-area">

        {/* TOPBAR */}

        <header className="cg-topbar cg-topbar-v2">

          <div className="cg-topbar-left">

            <button
              type="button"
              className="cg-menu-toggle"
              aria-label="Toggle sidebar"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              ☰
            </button>

            <div className="cg-topbar-heading">
              <span>CAPSTONE GRID</span>
              <strong>{user.role} Workspace</strong>
            </div>

          </div>

          {/* SEARCH */}

          <form
            className="cg-global-search"
            onSubmit={handleSearch}
          >
            <span>⌕</span>

            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search projects, sections..."
              aria-label="Search projects and sections"
            />

            <button type="submit">
              Search
            </button>
          </form>

          {/* ACTIONS */}

          <div className="cg-topbar-actions">

            <div className="cg-notification">
              <NotificationCenter />
            </div>

            <div className="cg-profile">

              <span className="cg-avatar">
                {initialsOf(user.name)}
              </span>

              <div className="cg-user-info">
                <strong>{user.name}</strong>
                <small>
                  {user.department || user.role}
                </small>
              </div>

            </div>

          </div>

        </header>

        {/* PAGE */}

        <main className="cg-page-content">
          <Outlet />
        </main>

        {/* FOOTER */}

        <footer className="cg-footer">
          <strong>Capstone Grid</strong>

          <span>
            Centralized capstone submissions, reviews and archive.
          </span>
        </footer>

      </div>

      {sidebarOpen && (
        <button
          type="button"
          className="cg-sidebar-backdrop"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
        />
      )}

    </div>
  );
}

