import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ProjectConditionBadge from '../components/ProjectConditionBadge.jsx';
import ReviewScoreSummary from '../components/ReviewScoreSummary.jsx';
import './SectionsPage.css';

const SEMESTERS = (() => {
  const year = new Date().getFullYear();
  const options = [];
  for (let y = year + 1; y >= year - 1; y -= 1) {
    for (const term of ['Spring', 'Summer', 'Fall']) {
      options.push(`${term} ${y}`);
    }
  }
  return options;
})();

const QUICK_SEMESTERS = (() => {
  const year = new Date().getFullYear();
  return [`Spring ${year}`, `Summer ${year}`, `Fall ${year}`];
})();

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
      <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function SectionCard({ section, isTeacher, onChanged }) {
  const [activeTab, setActiveTab] = useState(null);
  const [roster, setRoster] = useState(null);
  const [rosterError, setRosterError] = useState('');
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [email, setEmail] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDeleteSection, setConfirmDeleteSection] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [projectRecords, setProjectRecords] = useState([]);
  const [loadingProjectRecords, setLoadingProjectRecords] = useState(false);
  const [projectRecordsError, setProjectRecordsError] = useState('');

  async function loadRoster() {
    setLoadingRoster(true);
    setRosterError('');
    try {
      const { data } = await api.get(`/sections/${section.section_id}`);
      setRoster(data.students || []);
    } catch (err) {
      setRosterError(getErrorMessage(err, 'Could not load the roster.'));
    } finally {
      setLoadingRoster(false);
    }
  }

  async function loadProjectRecords() {
    setLoadingProjectRecords(true);
    setProjectRecordsError('');
    try {
      const { data } = await api.get('/projects', { params: { sectionId: section.section_id } });
      setProjectRecords(data.projects || []);
    } catch (err) {
      setProjectRecordsError(getErrorMessage(err, 'Could not load project records for this section.'));
    } finally {
      setLoadingProjectRecords(false);
    }
  }

  function handleTabToggle(tab) {
    setActionError('');
    setActionSuccess('');
    setConfirmDeleteSection(false);
    if (activeTab === tab) {
      setActiveTab(null);
      return;
    }
    setActiveTab(tab);
    if (tab === 'roster' && !roster) {
      loadRoster();
    } else if (tab === 'projects') {
      loadProjectRecords();
    }
  }

  async function handleEnroll(event) {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) return;
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      await api.post(`/sections/${section.section_id}/enrollments`, { email: cleanEmail });
      setEmail('');
      setActionSuccess(`Enrolled ${cleanEmail} in ${section.section_name}.`);
      await loadRoster();
      await onChanged();
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not enroll that student.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(student) {
    setActionError('');
    setActionSuccess('');
    setBusy(true);
    try {
      await api.delete(`/sections/${section.section_id}/enrollments/${student.student_id}`);
      setConfirmRemoveId(null);
      setActionSuccess(`Removed ${student.name} from ${section.section_name}.`);
      await loadRoster();
      await onChanged();
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not remove that student.'));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setActionError('');
    setActionSuccess('');
    setDeleting(true);
    try {
      await api.delete(`/sections/${section.section_id}`);
      await onChanged();
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not delete this section.'));
      setDeleting(false);
      setConfirmDeleteSection(false);
    }
  }

  const studentCountLabel = `${section.student_count} ${section.student_count === 1 ? 'student' : 'students'}`;

  return (
    <article className="cg-section-card">
      <div className="cg-section-card-head">
        <div>
          <div className="cg-section-badges">
            <span className="cg-section-code-pill">{section.course_code}</span>
            <span className="cg-section-term-pill">{section.semester}</span>
          </div>
          <h3>{section.section_name}</h3>
          <p className="cg-section-subtitle">
            {section.course_title} · {section.department_name}
          </p>
        </div>
        <span className="pill pill-student">{studentCountLabel}</span>
      </div>

      {isTeacher ? (
        <div className="cg-section-controls">
          <div className="cg-section-tabs" role="group" aria-label={`Manage ${section.section_name}`}>
            <button
              type="button"
              className={activeTab === 'roster' ? 'cg-section-tab is-active' : 'cg-section-tab'}
              aria-expanded={activeTab === 'roster'}
              onClick={() => handleTabToggle('roster')}
            >
              Manage roster ({section.student_count})
            </button>
            <button
              type="button"
              className={activeTab === 'projects' ? 'cg-section-tab is-active' : 'cg-section-tab'}
              aria-expanded={activeTab === 'projects'}
              onClick={() => handleTabToggle('projects')}
            >
              Project records
            </button>
          </div>

          {confirmDeleteSection ? (
            <div className="cg-section-confirm-group">
              <button
                type="button"
                className="cg-btn-danger-solid"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Confirm delete'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmDeleteSection(false)}
                disabled={deleting}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="cg-btn-danger-soft"
              onClick={() => setConfirmDeleteSection(true)}
            >
              Delete section
            </button>
          )}
        </div>
      ) : (
        <div className="cg-section-student-meta">
          <div className="cg-section-teacher-info">
            <span>Instructor</span>
            <strong>{section.teacher_name}</strong>
          </div>
          <Link className="btn btn-ghost btn-sm" to="/projects">
            Open my projects
          </Link>
        </div>
      )}

      {actionSuccess && <div className="alert alert-success" role="status">{actionSuccess}</div>}
      {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}
      {projectRecordsError && <div className="alert alert-error" role="alert">{projectRecordsError}</div>}

      {isTeacher && activeTab === 'projects' && (
        <section className="cg-section-panel" aria-label={`Project records for ${section.section_name}`}>
          <div className="cg-section-panel-head">
            <h4>Student project records</h4>
            <span className="pill">{projectRecords.length}</span>
          </div>

          {loadingProjectRecords ? (
            <p className="muted small">Loading this section's project records...</p>
          ) : projectRecordsError ? null : projectRecords.length === 0 ? (
            <p className="muted small">No student projects in this section yet.</p>
          ) : (
            <div className="roster-table-wrap">
              <table className="roster-table section-project-record-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Project</th>
                    <th>Status</th>
                    <th>Progress</th>
                    <th>Review</th>
                    <th>Files</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {projectRecords.map((project) => {
                    const params = new URLSearchParams({
                      sectionId: String(section.section_id),
                      projectId: String(project.projectId),
                      focus: 'review'
                    });
                    if (project.status === 'Submitted') params.set('view', 'review');
                    else if (project.reviewSummary) params.set('view', 'feedback');

                    return (
                      <tr key={project.projectId}>
                        <td>{project.studentName || 'Unknown student'}</td>
                        <td><strong>{project.title}</strong></td>
                        <td><ProjectConditionBadge status={project.status} /></td>
                        <td>
                          <div className="cg-section-mini-progress">
                            <div className="cg-section-mini-track" aria-hidden="true">
                              <span style={{ width: `${project.progressPercent}%` }} />
                            </div>
                            <span className="muted small">{project.progressPercent}%</span>
                          </div>
                        </td>
                        <td>
                          {project.reviewSummary ? (
                            <ReviewScoreSummary
                              marks={project.reviewSummary.marks}
                              rating={project.reviewSummary.rating}
                              compact
                            />
                          ) : <span className="muted small">Not reviewed</span>}
                        </td>
                        <td>{project.fileCount}</td>
                        <td>
                          <Link className="btn btn-ghost btn-sm" to={`/projects?${params.toString()}`}>
                            {project.status === 'Submitted'
                              ? 'Review submission'
                              : (['Accepted', 'Changes Requested'].includes(project.status) && project.reviewSummary
                                ? 'Update marks & feedback'
                                : (project.reviewSummary ? 'View feedback' : 'View project'))}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {isTeacher && activeTab === 'roster' && (
        <div className="cg-section-panel">
          <div className="cg-section-panel-head">
            <h4>Roster and enrollment</h4>
            <span className="pill">{roster?.length ?? section.student_count}</span>
          </div>

          <form className="roster-form" onSubmit={handleEnroll}>
            <input
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (actionError) setActionError('');
                if (actionSuccess) setActionSuccess('');
              }}
              placeholder="Enroll student by email (e.g. student@university.edu)"
              aria-label="Student email to enroll"
              required
            />
            <button className="btn btn-primary btn-sm" type="submit" disabled={busy}>
              {busy ? 'Enrolling...' : 'Enroll student'}
            </button>
          </form>

          {loadingRoster && <p className="muted small">Loading roster...</p>}
          {rosterError && <div className="alert alert-error" role="alert">{rosterError}</div>}

          {!loadingRoster && !rosterError && roster && (
            roster.length === 0 ? (
              <p className="muted small">No students enrolled yet. Add a student by email above.</p>
            ) : (
              <div className="roster-table-wrap">
                <table className="roster-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Email</th>
                      <th>Department</th>
                      <th>Enrolled</th>
                      <th><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {roster.map((student) => (
                      <tr key={student.enrollment_id}>
                        <td><strong>{student.name}</strong></td>
                        <td className="muted">{student.email}</td>
                        <td className="muted">{student.department_name || '—'}</td>
                        <td className="muted">{String(student.enrolled_at).slice(0, 10)}</td>
                        <td className="roster-actions">
                          {confirmRemoveId === student.student_id ? (
                            <div className="cg-section-confirm-group">
                              <button
                                type="button"
                                className="cg-btn-danger-solid"
                                onClick={() => handleRemove(student)}
                                disabled={busy}
                              >
                                Remove
                              </button>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => setConfirmRemoveId(null)}
                                disabled={busy}
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setConfirmRemoveId(student.student_id)}
                              disabled={busy}
                            >
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </div>
      )}
    </article>
  );
}

export default function SectionsPage() {
  const { user } = useAuth();
  const isTeacher = user.role === 'Teacher';

  const [sections, setSections] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [semesterFilter, setSemesterFilter] = useState('');

  const [courseId, setCourseId] = useState('');
  const [sectionName, setSectionName] = useState('');
  const [semester, setSemester] = useState('');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [creating, setCreating] = useState(false);

  const loadSections = useCallback(async () => {
    const { data } = await api.get('/sections');
    setSections(data.sections || []);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const requests = [api.get('/sections')];
        if (isTeacher) requests.push(api.get('/courses'));
        const [sectionsResponse, coursesResponse] = await Promise.all(requests);
        if (!active) return;
        setSections(sectionsResponse.data.sections || []);
        if (coursesResponse) setCourses(coursesResponse.data.courses || []);
      } catch (err) {
        if (active) setError(getErrorMessage(err, 'Could not load sections.'));
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [isTeacher]);

  async function handleCreate(event) {
    event.preventDefault();
    setFormError('');
    setFormSuccess('');
    setCreating(true);
    try {
      const cleanName = sectionName.trim();
      const cleanSemester = semester.trim();
      await api.post('/sections', {
        courseId: Number(courseId),
        sectionName: cleanName,
        semester: cleanSemester
      });
      setCourseId('');
      setSectionName('');
      setSemester('');
      setFormSuccess(`${cleanName} (${cleanSemester}) created successfully.`);
      await loadSections();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not create the section.'));
    } finally {
      setCreating(false);
    }
  }

  const availableSemesters = useMemo(() => {
    const set = new Set(sections.map((item) => item.semester).filter(Boolean));
    return Array.from(set);
  }, [sections]);

  const filteredSections = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return sections.filter((section) => {
      if (semesterFilter && section.semester !== semesterFilter) return false;
      if (!needle) return true;
      return [
        section.section_name,
        section.course_code,
        section.course_title,
        section.department_name,
        section.semester,
        section.teacher_name
      ].some((value) => String(value || '').toLowerCase().includes(needle));
    });
  }, [sections, searchQuery, semesterFilter]);

  const totalStudents = useMemo(
    () => sections.reduce((sum, item) => sum + Number(item.student_count || 0), 0),
    [sections]
  );

  const hasFilters = Boolean(searchQuery.trim() || semesterFilter);

  return (
    <>
      <section className="cg-sections-head">
        <div className="container cg-sections-head-inner">
          <div>
            <span className="eyebrow eyebrow-dark">Academic structure</span>
            <h1>{isTeacher ? 'Section management' : 'My sections'}</h1>
            <p className="muted">
              {isTeacher
                ? 'Create course sections, enroll students by email, and review section project records.'
                : 'View the capstone sections you are enrolled in and check your instructors.'}
            </p>
          </div>
          <div className="cg-sections-stats">
            <span className="pill pill-public">
              {sections.length} {sections.length === 1 ? 'section' : 'sections'}
            </span>
            {isTeacher && (
              <span className="pill pill-student">
                {totalStudents} enrolled {totalStudents === 1 ? 'student' : 'students'}
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="cg-sections-body">
        <div className="container">
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          {loading ? (
            <div className="page-loader">
              <span className="spinner" aria-hidden="true" />
              Loading sections...
            </div>
          ) : isTeacher ? (
            <div className="cg-sections-layout">
              <form className="cg-sections-create" onSubmit={handleCreate}>
                <span className="eyebrow eyebrow-dark">New section</span>
                <h2>Create a section</h2>
                <p className="muted small">Set up a section, then add students to its roster.</p>

                {formSuccess && <div className="alert alert-success" role="status">{formSuccess}</div>}
                {formError && <div className="alert alert-error" role="alert">{formError}</div>}

                <label className="field">
                  <span className="field-label">Course</span>
                  <select
                    value={courseId}
                    onChange={(event) => {
                      setCourseId(event.target.value);
                      if (formError) setFormError('');
                      if (formSuccess) setFormSuccess('');
                    }}
                    required
                  >
                    <option value="">Select a course</option>
                    {courses.map((course) => (
                      <option key={course.course_id} value={course.course_id}>
                        {course.course_code} — {course.title} ({course.department_name})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="field">
                  <span className="field-label">Section name</span>
                  <input
                    type="text"
                    value={sectionName}
                    onChange={(event) => setSectionName(event.target.value)}
                    placeholder="e.g. Section A"
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </label>

                <div className="field">
                  <label className="field-label" htmlFor="cg-section-semester-input">Semester</label>
                  <input
                    id="cg-section-semester-input"
                    type="text"
                    list="semester-options"
                    value={semester}
                    onChange={(event) => setSemester(event.target.value)}
                    placeholder="e.g. Fall 2026"
                    minLength={2}
                    maxLength={50}
                    required
                  />
                  <datalist id="semester-options">
                    {SEMESTERS.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                  <div className="cg-sections-term-chips" aria-label="Quick semester presets">
                    {QUICK_SEMESTERS.map((term) => (
                      <button
                        key={term}
                        type="button"
                        className={
                          semester === term
                            ? 'cg-sections-term-chip is-active'
                            : 'cg-sections-term-chip'
                        }
                        onClick={() => setSemester(term)}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                <button className="btn btn-primary btn-block" type="submit" disabled={creating}>
                  {creating ? 'Creating...' : 'Create section'}
                </button>
              </form>

              <div className="cg-sections-main">
                <div className="list-head" style={{ marginBottom: 0 }}>
                  <h2>Your sections</h2>
                  <span className="muted small">
                    Showing {filteredSections.length} of {sections.length}
                  </span>
                </div>

                {sections.length > 0 && (
                  <div className="cg-sections-toolbar">
                    <div className="cg-sections-search-wrap">
                      <span className="cg-sections-search-icon">
                        <SearchIcon />
                      </span>
                      <input
                        type="search"
                        className="cg-sections-search-input"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        placeholder="Search sections by course, name, or department..."
                        aria-label="Search sections"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          className="cg-sections-clear-btn"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                        >
                          <CloseIcon />
                        </button>
                      )}
                    </div>

                    {availableSemesters.length > 1 && (
                      <select
                        className="cg-sections-semester-select"
                        value={semesterFilter}
                        onChange={(event) => setSemesterFilter(event.target.value)}
                        aria-label="Filter by semester"
                      >
                        <option value="">All semesters</option>
                        {availableSemesters.map((item) => (
                          <option key={item} value={item}>{item}</option>
                        ))}
                      </select>
                    )}

                    {hasFilters && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setSearchQuery('');
                          setSemesterFilter('');
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}

                {sections.length === 0 ? (
                  <div className="empty-state">
                    <h3>No sections yet</h3>
                    <p className="muted">Use the form on the left to create your first section.</p>
                  </div>
                ) : filteredSections.length === 0 ? (
                  <div className="empty-state">
                    <h3>No matching sections</h3>
                    <p className="muted">Try clearing your search or semester filter.</p>
                  </div>
                ) : (
                  <div className="cg-sections-list">
                    {filteredSections.map((section) => (
                      <SectionCard
                        key={section.section_id}
                        section={section}
                        isTeacher
                        onChanged={loadSections}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="cg-sections-main">
              <div className="list-head" style={{ marginBottom: 0 }}>
                <h2>Enrolled sections</h2>
                <span className="muted small">
                  {filteredSections.length} of {sections.length}
                </span>
              </div>

              {sections.length > 1 && (
                <div className="cg-sections-toolbar">
                  <div className="cg-sections-search-wrap">
                    <span className="cg-sections-search-icon">
                      <SearchIcon />
                    </span>
                    <input
                      type="search"
                      className="cg-sections-search-input"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Search your sections by course, teacher, or semester..."
                      aria-label="Search enrolled sections"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="cg-sections-clear-btn"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                      >
                        <CloseIcon />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {sections.length === 0 ? (
                <div className="empty-state">
                  <h3>Not enrolled yet</h3>
                  <p className="muted">
                    Your teacher will enroll you using your account email. Check back later.
                  </p>
                </div>
              ) : filteredSections.length === 0 ? (
                <div className="empty-state">
                  <h3>No matching sections</h3>
                  <p className="muted">Try clearing your search query.</p>
                </div>
              ) : (
                <div className="cg-sections-student-grid">
                  {filteredSections.map((section) => (
                    <SectionCard key={section.section_id} section={section} isTeacher={false} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
