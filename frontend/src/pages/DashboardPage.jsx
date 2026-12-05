
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const STUDENT_ITEMS = [
  {
    title: 'My Projects',
    description: 'Manage your project repository, source code, reports and submissions.',
    icon: '▰',
    color: 'teal',
    link: '/projects',
  },
  {
    title: 'Project Tracking',
    description: 'Monitor milestones, tasks, deadlines and completion progress.',
    icon: '↗',
    color: 'blue',
    link: '/projects',
  },
  {
    title: 'Feedback & Reviews',
    description: 'View supervisor decisions, marks, ratings and comments.',
    icon: '☷',
    color: 'green',
    link: '/projects?view=feedback',
  },
];

const TEACHER_ITEMS = [
  {
    title: 'Manage Sections',
    description: 'Create sections, enroll students and organize capstone work.',
    icon: '▤',
    color: 'teal',
    link: '/sections',
  },
  {
    title: 'Project Reviews',
    description: 'Review submitted projects and manage approval decisions.',
    icon: '✓',
    color: 'blue',
    link: '/projects?view=review',
  },
  {
    title: 'Marks & Feedback',
    description: 'Give marks, ratings and constructive feedback to students.',
    icon: '☷',
    color: 'green',
    link: '/projects?view=feedback',
  },
];

function StatCard({ title, value, note, icon, color, to }) {
  const content = (
    <>
      <span className={`cg-stat-icon ${color}`}>{icon}</span>
      <span className="cg-stat-title">{title}</span>
      <strong className="cg-stat-value">{value}</strong>
      <span className="cg-stat-note">{note}</span>
      <span className="cg-stat-chevron">›</span>
    </>
  );

  return to ? (
    <Link className="cg-stat-card cg-stat-card-link" to={to}>
      {content}
    </Link>
  ) : (
    <article className="cg-stat-card">{content}</article>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();

  const isTeacher = user?.role === 'Teacher';
  const firstName = (user?.name || 'there').trim().split(/\s+/)[0];

  const items = isTeacher ? TEACHER_ITEMS : STUDENT_ITEMS;

  const initials = (user?.name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const memberSince = user?.createdAt
    ? String(user.createdAt).slice(0, 10)
    : 'Not available';

  return (
    <div className="cg-dashboard cg-dashboard-reference">

      {/* Welcome Banner */}
      <section className="cg-welcome-banner cg-welcome-banner-reference">

        <div className="cg-welcome-content">
          <span className="cg-eyebrow">
            YOUR ACADEMIC WORKSPACE
          </span>

          <h1>
            Hello, <em>{firstName}!</em>
          </h1>

          <p>
            Plan, manage and accomplish your capstone project with ease.
          </p>

          <Link
            to={isTeacher ? '/sections' : '/projects'}
            className="cg-primary-button"
          >
            {isTeacher ? 'Manage Workspace' : 'Open My Projects'}
            <span>→</span>
          </Link>
        </div>

        {/* University image space intentionally left blank */}
        <div className="cg-banner-image-space" aria-hidden="true" />

      </section>

      {/* Statistics */}
      <section className="cg-stats-grid cg-stats-reference">

        <StatCard
          title={isTeacher ? 'My Sections' : 'Total Projects'}
          value="0"
          note={isTeacher ? 'Teaching sections' : 'Your project repositories'}
          icon="▰"
          color="teal"
          to={isTeacher ? '/sections' : '/projects'}
        />

        <StatCard
          title="Pending Reviews"
          value="0"
          note="Awaiting teacher review"
          icon="◷"
          color="blue"
          to="/projects?view=review"
        />

        <StatCard
          title="Completed Tasks"
          value="0"
          note="Tasks completed so far"
          icon="✓"
          color="green"
          to="/projects"
        />

        <StatCard
          title="Notifications"
          value="0"
          note="Latest workspace updates"
          icon="♢"
          color="gold"
        />

      </section>

      {/* Overview */}
      <section className="cg-dashboard-grid cg-dashboard-reference-grid">

        <div className="cg-panel cg-project-panel cg-reference-panel">

          <div className="cg-panel-header cg-reference-panel-header">

            <div className="cg-reference-heading">
              <span className="cg-reference-heading-icon">▤</span>

              <div>
                <h2>
                  {isTeacher ? 'Teaching Overview' : 'Project Overview'}
                </h2>

                <p>
                  Your capstone workspace at a glance.
                </p>
              </div>
            </div>

            <Link
              to={isTeacher ? '/sections' : '/projects'}
              className="cg-view-all cg-reference-view-all"
            >
              View All <span>→</span>
            </Link>

          </div>

          <div className="cg-project-list cg-reference-project-list">

            {items.map((item) => (
              <Link
                to={item.link}
                className="cg-project-item cg-reference-project-item"
                key={item.title}
              >

                <div className={`cg-project-icon ${item.color}`}>
                  {item.icon}
                </div>

                <div className="cg-project-details">
                  <strong>{item.title}</strong>
                  <p>{item.description}</p>
                </div>

                <span className="cg-project-arrow">›</span>

              </Link>
            ))}

          </div>

          <div className="cg-panel-footer cg-reference-ready">
            <span className="cg-live-dot" />
            Your workspace is ready!
          </div>

        </div>

        {/* Account Overview */}
        <aside className="cg-panel cg-account-panel cg-reference-panel">

          <div className="cg-panel-header cg-account-reference-header">
            <h2>Account Overview</h2>

            <span className="cg-active-pill">
              <i /> Active
            </span>
          </div>

          <div className="cg-account-profile cg-reference-account-profile">

            <div className="cg-account-avatar">
              {initials || 'U'}
            </div>

            <div>
              <strong>{user?.name || 'Workspace member'}</strong>
              <span>{user?.role || 'Member'}</span>
            </div>

          </div>

          <dl className="cg-account-list cg-reference-account-list">

            <div>
              <dt>✉ Email Address</dt>
              <dd>{user?.email || 'Not set'}</dd>
            </div>

            <div>
              <dt>♙ Role</dt>
              <dd>{user?.role || 'Not set'}</dd>
            </div>

            <div>
              <dt>▦ Department</dt>
              <dd>{user?.department || 'Not set'}</dd>
            </div>

            <div>
              <dt>▣ Member Since</dt>
              <dd>{memberSince}</dd>
            </div>

          </dl>

          <Link
            to="/explore"
            className="cg-outline-button cg-reference-explore"
          >
            Explore Public Projects <span>→</span>
          </Link>

        </aside>

      </section>

      {/* Quick Access */}
      <section className="cg-quick-panel cg-quick-reference">

        <div className="cg-quick-heading">

          <div className="cg-quick-symbol">ϟ</div>

          <div>
            <h2>Quick Access</h2>
            <p>Jump into your workspace.</p>
          </div>

        </div>

        <div className="cg-quick-links cg-reference-quick-links">

          <Link to="/projects">
            <span>▰</span> Projects <b>→</b>
          </Link>

          <Link to="/sections">
            <span>♟</span> Sections <b>→</b>
          </Link>

          <Link to="/explore">
            <span>⌕</span> Explore <b>→</b>
          </Link>

        </div>

      </section>

    </div>
  );
}
