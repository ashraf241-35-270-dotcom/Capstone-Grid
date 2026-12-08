import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../api/client.js';
import './LoginPage.css';

const REMEMBER_STORAGE_KEY = 'cg_remembered_login';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_CONFIGS = {
  Student: {
    id: 'Student',
    title: 'Student',
    shortDesc: 'Submit & track capstones',
    portalBadge: 'Student Portal',
    headline: 'Ship your capstone with clarity.',
    lead: 'Organize deliverables, track milestone deadlines, and review structured supervisor feedback in one focused academic workspace.',
    highlights: [
      'Manage project repositories, abstracts, and final report uploads',
      'Track milestone progress and upcoming section deadlines',
      'Receive rubric scores, advisor notes, and revision requests'
    ],
    pillars: {
      submissions: {
        kicker: 'Student Workflow · Deliverables',
        title: 'Accessible Campus Navigator',
        status: 'On Schedule',
        description: 'Versioned technical report, architecture diagram, and demo bundle synced with CSE-499 Section A.',
        metrics: [
          { value: '4 / 5', label: 'Milestones' },
          { value: '92%', label: 'Readiness' },
          { value: '2 Days', label: 'Next Check' }
        ],
        progress: 80,
        progressLabel: 'Capstone completion',
        progressValue: '80%'
      },
      reviews: {
        kicker: 'Faculty Feedback · Rubric',
        title: 'Supervisor Evaluation Summary',
        status: 'Reviewed',
        description: 'Detailed evaluation on problem framing, engineering execution, and presentation clarity from your assigned mentor.',
        metrics: [
          { value: '9.4 / 10', label: 'Code Quality' },
          { value: '9.0 / 10', label: 'Documentation' },
          { value: 'Approved', label: 'Defense Gate' }
        ],
        progress: 92,
        progressLabel: 'Evaluation score',
        progressValue: '92%'
      },
      archive: {
        kicker: 'University Showcase · Public',
        title: 'Capstone Archive Publishing',
        status: 'Portfolio Ready',
        description: 'Promote completed work to the searchable Capstone Grid archive for future cohorts and departmental showcases.',
        metrics: [
          { value: 'Public', label: 'Visibility' },
          { value: 'CSE', label: 'Department' },
          { value: 'Indexed', label: 'Archive' }
        ],
        progress: 100,
        progressLabel: 'Publication checklist',
        progressValue: '100%'
      }
    }
  },
  Teacher: {
    id: 'Teacher',
    title: 'Teacher',
    shortDesc: 'Manage sections & grade',
    portalBadge: 'Faculty Portal',
    headline: 'Guide cohorts with precision.',
    lead: 'Oversee assigned capstone sections, review student submissions against clear rubrics, and curate exemplary work for the archive.',
    highlights: [
      'Monitor section rosters, team submissions, and review queues',
      'Publish structured rubric grades, comments, and status updates',
      'Approve standout projects for the public university archive'
    ],
    pillars: {
      submissions: {
        kicker: 'Faculty Oversight · Section Queue',
        title: 'CSE-499 Senior Capstone Cohort',
        status: 'Active Term',
        description: 'Real-time visibility into team deliverables, pending milestone approvals, and late-submission alerts across sections.',
        metrics: [
          { value: '18', label: 'Active Teams' },
          { value: '14', label: 'Submitted' },
          { value: '4', label: 'Awaiting Review' }
        ],
        progress: 78,
        progressLabel: 'Cohort submission rate',
        progressValue: '78%'
      },
      reviews: {
        kicker: 'Evaluation Console · Grading',
        title: 'Structured Rubric Assessment',
        status: 'Calibrated',
        description: 'Evaluate technical depth, documentation rigor, and viva readiness with consistent department-wide scoring criteria.',
        metrics: [
          { value: '12', label: 'Graded' },
          { value: '2', label: 'Revisions' },
          { value: '88.5%', label: 'Cohort Avg' }
        ],
        progress: 86,
        progressLabel: 'Review cycle progress',
        progressValue: '86%'
      },
      archive: {
        kicker: 'Department Archive · Curation',
        title: 'Exemplary Capstone Curation',
        status: 'Curated',
        description: 'Highlight top-performing capstones so incoming students can explore reference architectures and research baselines.',
        metrics: [
          { value: '36', label: 'Archived' },
          { value: '6', label: 'Categories' },
          { value: 'Verified', label: 'Faculty Sign-off' }
        ],
        progress: 94,
        progressLabel: 'Archive completeness',
        progressValue: '94%'
      }
    }
  }
};

const PILLAR_TABS = [
  { id: 'submissions', label: 'Submissions' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'archive', label: 'Archive' }
];

function readRememberedLogin() {
  try {
    const raw = localStorage.getItem(REMEMBER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const email = typeof parsed?.email === 'string' ? parsed.email : '';
    const role = parsed?.role === 'Teacher' ? 'Teacher' : 'Student';
    return email ? { email, role } : null;
  } catch {
    return null;
  }
}

function saveRememberedLogin(email, role) {
  try {
    localStorage.setItem(
      REMEMBER_STORAGE_KEY,
      JSON.stringify({ email: email.trim(), role })
    );
  } catch {
    // Ignore storage quota or privacy-mode errors safely.
  }
}

function clearRememberedLogin() {
  try {
    localStorage.removeItem(REMEMBER_STORAGE_KEY);
  } catch {
    // Ignore storage errors safely.
  }
}

function StudentCapIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3L2 8.5L12 14L22 8.5L12 3Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6 11V16.2C6 17.8 8.7 19.5 12 19.5C15.3 19.5 18 17.8 18 16.2V11"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M21 9.5V15.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function TeacherBoardIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="3"
        y="4"
        width="18"
        height="13"
        rx="2.2"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M8 20H16M12 17V20"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M7.5 9.5H12.5M7.5 12.5H16.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M4.5 7L12 12.8L19.5 7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2.2" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M8 11V7.8C8 5.6 9.8 4 12 4C14.2 4 16 5.6 16 7.8V11"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function EyeIcon({ visible }) {
  if (visible) {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M3 3L21 21"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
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

function ShieldCheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3L4.5 6.2V11.6C4.5 16.4 7.7 20.5 12 21.8C16.3 20.5 19.5 16.4 19.5 11.6V6.2L12 3Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M9 12.2L11.1 14.3L15.3 10.1"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12.5L9.5 17L19 7.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.9" />
      <path d="M12 8V12.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="12" cy="16" r="1" fill="currentColor" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 6L18 18M18 6L6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12H19M13.5 6.5L19 12L13.5 17.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChevronDownIcon({ open }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={open ? 'cg-login-chevron is-open' : 'cg-login-chevron'}
    >
      <path
        d="M6 9L12 15L18 9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RolePortalSwitch({ value, onChange, disabled }) {
  const roles = ['Student', 'Teacher'];
  const optionRefs = useRef([]);

  function handleKeyDown(event, currentIndex) {
    if (disabled) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIndex = (currentIndex + 1) % roles.length;
      onChange(roles[nextIndex]);
      optionRefs.current[nextIndex]?.focus();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIndex = (currentIndex - 1 + roles.length) % roles.length;
      onChange(roles[prevIndex]);
      optionRefs.current[prevIndex]?.focus();
    }
  }

  return (
    <div className="cg-login-role-group">
      <div className="cg-login-label-row">
        <span className="cg-login-field-label" id="cg-login-role-label">
          Account role
        </span>
        <span className="cg-login-label-hint">Must match your registered role</span>
      </div>
      <div
        className="cg-login-role-grid"
        role="radiogroup"
        aria-labelledby="cg-login-role-label"
      >
        {roles.map((roleKey, index) => {
          const item = ROLE_CONFIGS[roleKey];
          const active = value === roleKey;
          return (
            <button
              key={roleKey}
              ref={(node) => {
                optionRefs.current[index] = node;
              }}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={disabled}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(roleKey)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={active ? 'cg-login-role-card is-active' : 'cg-login-role-card'}
            >
              <span className="cg-login-role-icon">
                {roleKey === 'Student' ? <StudentCapIcon /> : <TeacherBoardIcon />}
              </span>
              <span className="cg-login-role-meta">
                <strong>{item.title}</strong>
                <small>{item.shortDesc}</small>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function WorkspaceShowcase({ activeRole, activePillar, onPillarChange }) {
  const roleCopy = ROLE_CONFIGS[activeRole] || ROLE_CONFIGS.Student;
  const preview = roleCopy.pillars[activePillar] || roleCopy.pillars.submissions;
  const tabRefs = useRef([]);
  const tabPanelId = useId();

  function handleTabKeyDown(event, currentIndex) {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const nextIndex = (currentIndex + 1) % PILLAR_TABS.length;
      onPillarChange(PILLAR_TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prevIndex = (currentIndex - 1 + PILLAR_TABS.length) % PILLAR_TABS.length;
      onPillarChange(PILLAR_TABS[prevIndex].id);
      tabRefs.current[prevIndex]?.focus();
    }
  }

  return (
    <aside className="cg-login-showcase" aria-label="Platform overview">
      <div className="cg-login-showcase-top">
        <div className="cg-login-badge-row">
          <span className="cg-login-edition-pill">
            <span className="cg-login-pulse-dot" aria-hidden="true" />
            University Capstone Workspace
          </span>
          <span className="cg-login-role-chip">{roleCopy.portalBadge}</span>
        </div>

        <h2 className="cg-login-headline">{roleCopy.headline}</h2>
        <p className="cg-login-lead">{roleCopy.lead}</p>
      </div>

      <div className="cg-login-showcase-mid">
        <div
          className="cg-login-pillar-tabs"
          role="tablist"
          aria-label="Workspace highlights"
        >
          {PILLAR_TABS.map((tab, index) => {
            const isSelected = activePillar === tab.id;
            return (
              <button
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                id={`cg-login-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={tabPanelId}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onPillarChange(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={isSelected ? 'cg-login-pillar-tab is-active' : 'cg-login-pillar-tab'}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <article
          id={tabPanelId}
          className="cg-login-preview-card"
          role="tabpanel"
          aria-labelledby={`cg-login-tab-${activePillar}`}
        >
          <div className="cg-login-preview-head">
            <div>
              <span className="cg-login-preview-kicker">{preview.kicker}</span>
              <h3 className="cg-login-preview-title">{preview.title}</h3>
            </div>
            <span className="cg-login-preview-status">{preview.status}</span>
          </div>

          <p className="cg-login-preview-desc">{preview.description}</p>

          <div className="cg-login-preview-metrics">
            {preview.metrics.map((metric) => (
              <div className="cg-login-metric-box" key={metric.label}>
                <span className="cg-login-metric-value">{metric.value}</span>
                <span className="cg-login-metric-label">{metric.label}</span>
              </div>
            ))}
          </div>

          <div className="cg-login-progress-track" aria-hidden="true">
            <span
              className="cg-login-progress-fill"
              style={{ width: `${preview.progress}%` }}
            />
          </div>
          <div className="cg-login-progress-meta">
            <span>{preview.progressLabel}</span>
            <strong>{preview.progressValue}</strong>
          </div>
        </article>

        <ul className="cg-login-highlights">
          {roleCopy.highlights.map((item) => (
            <li className="cg-login-highlight-item" key={item}>
              <span className="cg-login-highlight-icon">
                <CheckIcon />
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="cg-login-showcase-foot">
        <div className="cg-login-trust-items">
          <span className="cg-login-trust-item">
            <ShieldCheckIcon />
            Role-verified sign-in
          </span>
          <span className="cg-login-trust-item">
            <ShieldCheckIcon />
            Token-secured session
          </span>
        </div>

        <Link className="cg-login-explore-link" to="/explore">
          Explore public archive
          <ArrowRightIcon />
        </Link>
      </div>
    </aside>
  );
}

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const initialRemembered = useMemo(() => readRememberedLogin(), []);
  const emailInputId = useId();
  const passwordInputId = useId();
  const emailErrorId = useId();
  const passwordErrorId = useId();

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const [role, setRole] = useState(initialRemembered?.role || 'Student');
  const [activePillar, setActivePillar] = useState('submissions');
  const [email, setEmail] = useState(initialRemembered?.email || '');
  const [password, setPassword] = useState('');
  const [rememberEmail, setRememberEmail] = useState(Boolean(initialRemembered?.email));
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [error, setError] = useState('');
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const statusMessage = !dismissedNotice ? location.state?.message : '';
  const redirectTarget = typeof location.state?.from === 'string' ? location.state.from : '';

  useEffect(() => {
    setDismissedNotice(false);
  }, [location.state?.message]);

  const emailValidationError = useMemo(() => {
    const trimmed = email.trim();
    if (!trimmed) return 'Email address is required.';
    if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid university or personal email address.';
    return '';
  }, [email]);

  const passwordValidationError = useMemo(() => {
    if (!password) return 'Password is required.';
    return '';
  }, [password]);

  const showEmailError = touched.email && Boolean(emailValidationError);
  const showPasswordError = touched.password && Boolean(passwordValidationError);
  const activeRoleCopy = ROLE_CONFIGS[role] || ROLE_CONFIGS.Student;
  const alternateRole = role === 'Student' ? 'Teacher' : 'Student';

  if (loading) {
    return (
      <div className="page-loader">
        <span className="spinner" aria-hidden="true" />
        Checking your session...
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  function handleRoleChange(nextRole) {
    setRole(nextRole);
    setError('');
  }

  function handleEmailChange(event) {
    setEmail(event.target.value);
    if (error) setError('');
  }

  function handlePasswordChange(event) {
    setPassword(event.target.value);
    if (error) setError('');
  }

  function handlePasswordKeyState(event) {
    if (typeof event.getModifierState === 'function') {
      setCapsLockOn(event.getModifierState('CapsLock'));
    }
  }

  function handleClearEmail() {
    setEmail('');
    setError('');
    setTouched((prev) => ({ ...prev, email: false }));
    emailRef.current?.focus();
  }

  function handleRememberToggle(event) {
    const checked = event.target.checked;
    setRememberEmail(checked);
    if (!checked) {
      clearRememberedLogin();
    } else if (email.trim()) {
      saveRememberedLogin(email, role);
    }
  }

  function handleQuickRoleSwitch() {
    setRole(alternateRole);
    setError('');
    passwordRef.current?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setTouched({ email: true, password: true });

    if (emailValidationError) {
      emailRef.current?.focus();
      return;
    }
    if (passwordValidationError) {
      passwordRef.current?.focus();
      return;
    }

    const trimmedEmail = email.trim();
    setSubmitting(true);

    try {
      await login({ email: trimmedEmail, password, role });
      if (rememberEmail) {
        saveRememberedLogin(trimmedEmail, role);
      } else {
        clearRememberedLogin();
      }
      setPassword('');
      navigate(redirectTarget || '/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Could not log in. Please try again.'));
      setPassword('');
      setCapsLockOn(false);
      passwordRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="cg-login-shell">
      <WorkspaceShowcase
        activeRole={role}
        activePillar={activePillar}
        onPillarChange={setActivePillar}
      />

      <section className="cg-login-main" aria-label="Sign in form">
        <div className="cg-login-container">
          <div className="cg-login-topbar">
            <Link className="cg-login-back-link" to="/">
              ← Back to home
            </Link>
            <span className="cg-login-session-pill">
              <ShieldCheckIcon />
              Secure Academic Sign-In
            </span>
          </div>

          <div className="cg-login-card">
            <header className="cg-login-card-head">
              <span
                className={
                  role === 'Teacher'
                    ? 'cg-login-portal-badge is-teacher'
                    : 'cg-login-portal-badge is-student'
                }
              >
                {role === 'Teacher' ? <TeacherBoardIcon /> : <StudentCapIcon />}
                {activeRoleCopy.portalBadge}
              </span>
              <h1>Sign in to Capstone Grid</h1>
              <p>
                Access your {role.toLowerCase()} workspace, submissions, and section updates.
              </p>
            </header>

            {redirectTarget && !statusMessage && !error && (
              <div className="cg-login-alert is-info" role="status">
                <div className="cg-login-alert-body">
                  <span className="cg-login-alert-icon">
                    <AlertIcon />
                  </span>
                  <div className="cg-login-alert-content">
                    <strong>Authentication required</strong>
                    <p>Sign in to continue to {redirectTarget}.</p>
                  </div>
                </div>
              </div>
            )}

            {statusMessage && (
              <div className="cg-login-alert is-success" role="status">
                <div className="cg-login-alert-body">
                  <span className="cg-login-alert-icon">
                    <CheckIcon />
                  </span>
                  <div className="cg-login-alert-content">
                    <p>{statusMessage}</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="cg-login-alert-close"
                  onClick={() => setDismissedNotice(true)}
                  aria-label="Dismiss notification"
                >
                  <CloseIcon />
                </button>
              </div>
            )}

            {error && (
              <div className="cg-login-alert is-error" role="alert">
                <div className="cg-login-alert-body">
                  <span className="cg-login-alert-icon">
                    <AlertIcon />
                  </span>
                  <div className="cg-login-alert-content">
                    <strong>Unable to sign in</strong>
                    <p>{error}</p>
                    <div className="cg-login-alert-actions">
                      <button
                        type="button"
                        className="cg-login-inline-btn"
                        onClick={handleQuickRoleSwitch}
                      >
                        Try {alternateRole} role instead
                      </button>
                      <Link className="cg-login-inline-btn" to="/forgot-password">
                        Reset password
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate autoComplete="off">
              <RolePortalSwitch
                value={role}
                onChange={handleRoleChange}
                disabled={submitting}
              />

              <div className="cg-login-field">
                <div className="cg-login-label-row">
                  <label className="cg-login-field-label" htmlFor={emailInputId}>
                    Email address
                  </label>
                </div>
                <div className="cg-login-input-wrap">
                  <span className="cg-login-input-icon">
                    <MailIcon />
                  </span>
                  <input
                    ref={emailRef}
                    id={emailInputId}
                    type="email"
                    name="login-email-entry"
                    autoComplete="username"
                    inputMode="email"
                    value={email}
                    onChange={handleEmailChange}
                    onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                    placeholder="you@university.edu"
                    aria-invalid={showEmailError}
                    aria-describedby={showEmailError ? emailErrorId : undefined}
                    className={showEmailError ? 'cg-login-input has-error' : 'cg-login-input'}
                    disabled={submitting}
                    required
                  />
                  {email && !submitting && (
                    <button
                      type="button"
                      className="cg-login-input-action"
                      onClick={handleClearEmail}
                      aria-label="Clear email address"
                      title="Clear email"
                    >
                      <CloseIcon />
                    </button>
                  )}
                </div>
                {showEmailError && (
                  <div className="cg-login-field-error" id={emailErrorId} role="status">
                    <AlertIcon />
                    <span>{emailValidationError}</span>
                  </div>
                )}
              </div>

              <div className="cg-login-field">
                <div className="cg-login-label-row">
                  <label className="cg-login-field-label" htmlFor={passwordInputId}>
                    Password
                  </label>
                </div>
                <div className="cg-login-input-wrap">
                  <span className="cg-login-input-icon">
                    <LockIcon />
                  </span>
                  <input
                    ref={passwordRef}
                    id={passwordInputId}
                    type={showPassword ? 'text' : 'password'}
                    name="login-password-entry"
                    autoComplete="current-password"
                    value={password}
                    onChange={handlePasswordChange}
                    onKeyDown={handlePasswordKeyState}
                    onKeyUp={handlePasswordKeyState}
                    onBlur={() => {
                      setCapsLockOn(false);
                      setTouched((prev) => ({ ...prev, password: true }));
                    }}
                    placeholder="Enter your password"
                    aria-invalid={showPasswordError}
                    aria-describedby={showPasswordError ? passwordErrorId : undefined}
                    className={showPasswordError ? 'cg-login-input has-error' : 'cg-login-input'}
                    disabled={submitting}
                    required
                  />
                  <button
                    type="button"
                    className="cg-login-input-action"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    disabled={submitting}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <EyeIcon visible={showPassword} />
                  </button>
                </div>
                {capsLockOn && (
                  <div className="cg-login-caps-warning" role="status">
                    <AlertIcon />
                    <span>Caps Lock is on</span>
                  </div>
                )}
                {showPasswordError && (
                  <div className="cg-login-field-error" id={passwordErrorId} role="status">
                    <AlertIcon />
                    <span>{passwordValidationError}</span>
                  </div>
                )}
              </div>

              <div className="cg-login-options-row">
                <label className="cg-login-remember">
                  <input
                    type="checkbox"
                    checked={rememberEmail}
                    onChange={handleRememberToggle}
                    disabled={submitting}
                  />
                  <span>Remember my email</span>
                </label>
                <Link className="cg-login-forgot-link" to="/forgot-password">
                  Forgot password?
                </Link>
              </div>

              <button
                className="cg-login-submit"
                type="submit"
                disabled={submitting}
                aria-busy={submitting}
              >
                {submitting ? (
                  <>
                    <span className="cg-login-btn-spinner" aria-hidden="true" />
                    <span>Signing in to {activeRoleCopy.portalBadge}...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in as {role}</span>
                    <ArrowRightIcon />
                  </>
                )}
              </button>
            </form>

            <div className="cg-login-divider">New to Capstone Grid?</div>

            <div className="cg-login-secondary-actions">
              <Link className="cg-login-secondary-btn" to="/register">
                Create an account
              </Link>
              <Link className="cg-login-secondary-btn" to="/explore">
                Browse public projects
              </Link>
            </div>

            <div className="cg-login-help-box">
              <button
                type="button"
                className="cg-login-help-toggle"
                aria-expanded={helpOpen}
                onClick={() => setHelpOpen((prev) => !prev)}
              >
                <span className="cg-login-help-toggle-label">
                  <AlertIcon />
                  <span>Need help signing in?</span>
                </span>
                <ChevronDownIcon open={helpOpen} />
              </button>

              {helpOpen && (
                <div className="cg-login-help-panel">
                  <ul>
                    <li>
                      Select the exact role (<strong>Student</strong> or <strong>Teacher</strong>)
                      you chose when creating your account.
                    </li>
                    <li>
                      Use your registered email address without trailing spaces.
                    </li>
                    <li>
                      If you forgot your password, request a one-time reset link on the{' '}
                      <Link to="/forgot-password">password recovery page</Link>.
                    </li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
