import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import RoleSelect from '../components/RoleSelect.jsx';

const FALLBACK_DEPARTMENTS = [
  'Architecture',
  'Biomedical Engineering',
  'Business Administration',
  'Civil Engineering',
  'Computer Science and Engineering',
  'Data Science',
  'Economics and Finance',
  'Electrical and Electronic Engineering',
  'English and Literature',
  'Environmental Science',
  'Information Technology',
  'Mechanical Engineering',
  'Software Engineering'
];

export default function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('Student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [departmentSelection, setDepartmentSelection] = useState('');
  const [departments, setDepartments] = useState([]);
  const [departmentsError, setDepartmentsError] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    api
      .get('/departments')
      .then(({ data }) => {
        if (active) setDepartments(data.departments);
      })
      .catch(() => {
        if (active) {
          setDepartments(
            FALLBACK_DEPARTMENTS.map((departmentName) => ({
              department_id: `name:${departmentName}`,
              name: departmentName
            }))
          );
          setDepartmentsError(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="page-loader">
        <span className="spinner" aria-hidden="true" />
        Loading...
      </div>
    );
  }

  if (user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);

    try {
      const selectedByName = departmentSelection.startsWith('name:');

      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        departmentId: selectedByName
          ? null
          : departmentSelection
            ? Number(departmentSelection)
            : null,
        ...(selectedByName
          ? { departmentName: departmentSelection.slice(5) }
          : {})
      });

      navigate('/login', {
        state: {
          message: 'Account created successfully. Log in to continue.'
        }
      });
    } catch (err) {
      setError(
        getErrorMessage(err, 'Could not create the account. Please try again.')
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div>
          <span className="eyebrow">START YOUR JOURNEY</span>

          <h2>Build. Collaborate. Achieve.</h2>

          <p>
            Join Capstone Grid and bring your academic projects into one
            organized workspace. Connect with your team, share ideas and
            turn your concepts into real projects.
          </p>
        </div>

        <ul className="auth-list">
          <li>🎓 Create and manage academic projects</li>
          <li>🤝 Collaborate with students and teachers</li>
          <li>📊 Track project progress and feedback</li>
          <li>🚀 Showcase your work to the community</li>
        </ul>

        <div>
          <p className="muted">
            Your next big project starts with one account.
          </p>
        </div>
      </aside>

      <div className="auth-main">
        <div className="auth-card auth-card-wide">
          <header className="auth-header">
            <span className="eyebrow">CREATE YOUR PROFILE</span>

            <h1>Join Capstone Grid</h1>

            <p className="muted">
              Fill in your details to get started with your capstone journey.
            </p>
          </header>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {departmentsError && (
            <div className="alert alert-warning" role="status">
              The department list could not be loaded. Built-in options are
              shown. Start the API and reload this page to enable registration.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <RoleSelect value={role} onChange={setRole} />

            <label className="field">
              <span className="field-label">Full name</span>
              <input
                type="text"
                name="name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Enter your full name"
                minLength={2}
                maxLength={120}
                required
              />
            </label>

            <label className="field">
              <span className="field-label">Email address</span>
              <input
                type="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@university.edu"
                required
              />
            </label>

            <label className="field">
              <span className="field-label">Department</span>
              <select
                name="departmentId"
                value={departmentSelection}
                onChange={(event) =>
                  setDepartmentSelection(event.target.value)
                }
              >
                <option value="">Select your department (optional)</option>

                {departments.map((department) => (
                  <option
                    key={department.department_id}
                    value={department.department_id}
                  >
                    {department.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="field-row">
              <label className="field">
                <span className="field-label">Password</span>
                <input
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Minimum 8 characters"
                  minLength={8}
                  required
                />
              </label>

              <label className="field">
                <span className="field-label">Confirm password</span>
                <input
                  type="password"
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  placeholder="Re-enter password"
                  minLength={8}
                  required
                />
              </label>
            </div>

            <button
              className="btn btn-primary btn-block"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Creating your account...' : 'Create Account →'}
            </button>
          </form>

          <p className="auth-switch">
            Already part of Capstone Grid? <Link to="/login">Log in</Link>
          </p>

          <p className="muted" style={{ textAlign: 'center', fontSize: '13px' }}>
            Start organizing your ideas and projects today.
          </p>
        </div>
      </div>
    </div>
  );
}