import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    number: '01',
    title: 'Smart Sections',
    text: 'Create and manage teaching groups while keeping students and teachers connected.'
  },
  {
    number: '02',
    title: 'Project Management',
    text: 'Organize project details, upload files, share submissions and track progress.'
  },
  {
    number: '03',
    title: 'Feedback & Reviews',
    text: 'Get meaningful feedback, review submissions and improve project quality.'
  }
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">
              Welcome to Capstone Grid
            </span>

            <h1>
              Turn your ideas into
              <br />
              <span>successful projects.</span>
            </h1>

            <p className="hero-lead">
              Your complete academic project workspace.
              Connect with teammates, organize submissions,
              manage progress and bring your capstone ideas to life.
            </p>

            <div className="hero-actions">
              <Link className="btn btn-accent" to="/explore">
                Explore Projects →
              </Link>

              {user ? (
                <Link className="btn btn-outline" to="/dashboard">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link className="btn btn-outline" to="/register">
                    Get Started
                  </Link>

                  <Link className="btn btn-outline" to="/login">
                    Log in
                  </Link>
                </>
              )}
            </div>

            <ul className="hero-points compact">
              <li>Students</li>
              <li>Teachers</li>
              <li>Project Teams</li>
            </ul>
          </div>

          <div className="hero-panel minimal-panel" aria-hidden="true">
            <div className="mock-card mock-main">
              <span className="mock-kicker">Featured Project</span>

              <strong>Campus Assistant</strong>

              <p>
                Building smarter solutions for campus life.
              </p>

              <div className="mock-bar">
                <span style={{ width: '74%' }} />
              </div>

              <div className="mock-row">
                <span className="pill pill-public">Public</span>
                <span className="pill pill-progress">In Progress</span>
              </div>

              <hr />

              <span className="mock-kicker">Project Progress</span>
              <strong>74% Completed</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="section compact-section">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">What We Offer</span>
            <h2>Everything your project needs.</h2>
            <p>
              A collaborative platform designed to make academic
              project management easier and more organized.
            </p>
          </div>

          <div className="feature-grid compact-grid">
            {FEATURES.map((feature) => (
              <article
                className="feature-card compact-card"
                key={feature.number}
              >
                <span className="eyebrow">{feature.number}</span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="feature-card">
            <span className="eyebrow">Start Building Today</span>

            <h2>
              Your next great project starts here.
            </h2>

            <p>
              Join Capstone Grid and make collaboration,
              project tracking and academic work simpler.
            </p>

            <div className="hero-actions">
              <Link className="btn btn-accent" to={user ? '/dashboard' : '/register'}>
                {user ? 'Open Dashboard' : 'Create Your Account'}
              </Link>

              <Link className="btn btn-outline" to="/explore">
                Explore Projects
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}