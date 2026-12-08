import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';

export default function AppLayout() {
  const currentYear = new Date().getFullYear();

  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer-inner">
          <span>Capstone Grid · Centralized capstone submissions, reviews and archive.</span>
          <span>&copy; {currentYear} Grid Team. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
