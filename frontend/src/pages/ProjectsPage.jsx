
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import ProjectTrackingPanel from '../components/ProjectTrackingPanel.jsx';
import ReviewPanel from '../components/ReviewPanel.jsx';
import ProjectCommentsPanel from '../components/ProjectCommentsPanel.jsx';
import ReviewScoreSummary from '../components/ReviewScoreSummary.jsx';

export default function ProjectsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const isStudent = user.role === 'Student';
  const highlightedLocation = useRef(null);

  const requestedView = searchParams.get('view');
  const activeView = isStudent || !['review', 'feedback'].includes(requestedView)
    ? 'all'
    : requestedView;

  const sectionFilter = isStudent ? '' : (searchParams.get('sectionId') || '');

  const [projects, setProjects] = useState([]);
  const [sections, setSections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    sectionId: '',
    categoryId: '',
    visibility: 'Private'
  });
  const [formError, setFormError] = useState('');
  const [uploadingId, setUploadingId] = useState(null);
  const [statusActionId, setStatusActionId] = useState(null);
  const [fileError, setFileError] = useState('');
  const [projectSearch, setProjectSearch] = useState('');

  const visibleProjects = projects.filter((project) => {
    if (sectionFilter && String(project.sectionId) !== sectionFilter) return false;
    if (activeView === 'review' && project.status !== 'Submitted') return false;
    if (activeView === 'feedback' && !project.reviewSummary) return false;

    const query = projectSearch.trim().toLowerCase();

    if (query && ![
      project.title,
      project.description,
      project.sectionName,
      project.categoryName,
      project.status
    ].some((value) => String(value || '').toLowerCase().includes(query))) {
      return false;
    }

    return true;
  });

  const projectPageTitle = isStudent
    ? 'My Capstone Projects'
    : (activeView === 'review'
      ? 'Project Review Queue'
      : (activeView === 'feedback'
        ? 'Marks & Feedback'
        : 'Assigned Projects'));

  const projectPageDescription = isStudent
    ? 'Create, manage and track your academic projects.'
    : 'Review submissions and monitor student project progress.';

  useEffect(() => {
    if (loading || highlightedLocation.current === location.key) return;

    const uploadProjectId = location.state?.highlightProjectId;
    const projectId = searchParams.get('projectId');

    const target = uploadProjectId
      ? document.getElementById(`project-files-${uploadProjectId}`)
      : (projectId
        ? document.getElementById(
            searchParams.get('focus') === 'review'
              ? `project-reviews-${projectId}`
              : `project-record-${projectId}`
          )
        : null);

    if (!target) return;

    highlightedLocation.current = location.key;
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.focus({ preventScroll: true });

    if (uploadProjectId) target.classList.add('project-upload-highlight');

    const timer = window.setTimeout(
      () => target.classList.remove('project-upload-highlight'),
      5000
    );

    return () => window.clearTimeout(timer);
  }, [loading, location.key, location.state, location.search, searchParams, projects]);

  const loadProjects = useCallback(async () => {
    const { data } = await api.get('/projects');
    setProjects(data.projects || []);
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const responses = await Promise.all([
          api.get('/projects'),
          api.get('/sections'),
          ...(isStudent ? [api.get('/categories')] : [])
        ]);

        if (!active) return;

        setProjects(responses[0].data.projects || []);
        setSections(responses[1].data.sections || []);

        if (isStudent) {
          setCategories(responses[2].data.categories || []);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Could not load the project repository.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [isStudent]);

  function updateProjectFilter(name, value) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);

      if (value) next.set(name, value);
      else next.delete(name);

      next.delete('projectId');
      next.delete('focus');

      return next;
    }, { replace: true });
  }

  async function handleCreate(event) {
    event.preventDefault();
    setFormError('');
    setCreating(true);

    try {
      await api.post('/projects', {
        title: form.title.trim(),
        description: form.description.trim(),
        sectionId: Number(form.sectionId),
        categoryId: Number(form.categoryId),
        visibility: form.visibility
      });

      setForm({
        title: '',
        description: '',
        sectionId: '',
        categoryId: '',
        visibility: 'Private'
      });

      await loadProjects();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not create the project.'));
    } finally {
      setCreating(false);
    }
  }

  async function handleUpload(projectId, event) {
    const fileList = Array.from(event.target.files || []);

    if (fileList.length === 0) return;

    const formData = new FormData();
    fileList.forEach((file) => formData.append('files', file));

    setUploadingId(projectId);

    try {
      await api.post(`/projects/${projectId}/files`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      await loadProjects();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not upload the files.'));
    } finally {
      setUploadingId(null);
      event.target.value = '';
    }
  }

  async function downloadProjectFile(projectId, file) {
    setFileError('');

    try {
      const { data } = await api.get(
        `/projects/${projectId}/files/${file.fileId}`,
        { responseType: 'blob' }
      );

      const url = URL.createObjectURL(data);
      const link = document.createElement('a');

      link.href = url;
      link.download = file.name;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setFileError(getErrorMessage(err, 'Could not download the project file.'));
    }
  }

  async function changeProjectStatus(project) {
    const nextStatus = project.status === 'Accepted'
      ? 'Archived'
      : (project.status === 'Draft' || project.status === 'Changes Requested'
        ? 'In Progress'
        : 'Submitted');

    const confirmation = nextStatus === 'Submitted'
      ? 'Submit this project for review?'
      : (nextStatus === 'Archived'
        ? 'Archive this accepted project? It will become read-only.'
        : null);

    if (confirmation && !window.confirm(confirmation)) return;

    setError('');
    setStatusActionId(project.projectId);

    try {
      await api.put(`/projects/${project.projectId}`, {
        status: nextStatus
      });

      await loadProjects();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update the project status.'));
    } finally {
      setStatusActionId(null);
    }
  }

  function scrollToProjectSection(id) {
    document.getElementById(id)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  return (
    <div className="cg-projects-page">

      {/* PAGE HEADER */}

      <section className="cg-projects-banner">

        <div>
          <span className="cg-project-eyebrow">
            PROJECT WORKSPACE
          </span>

          <h1>{projectPageTitle}</h1>

          <p>{projectPageDescription}</p>
        </div>

        <div className="cg-project-banner-actions">

          <span className="cg-project-total">
            <span>▣</span>
            {visibleProjects.length} {visibleProjects.length === 1 ? 'Project' : 'Projects'}
          </span>

          {isStudent && (
            <button
              type="button"
              className="cg-create-top-button"
              onClick={() => scrollToProjectSection('cg-create-project')}
            >
              + Create New Project
            </button>
          )}

        </div>

      </section>

      {error && <div className="alert alert-error">{error}</div>}
      {fileError && <div className="alert alert-error" role="alert">{fileError}</div>}

      {loading ? (
        <div className="page-loader">
          <span className="spinner" aria-hidden="true" />
          Loading project repository...
        </div>
      ) : (

        <div className={`cg-projects-layout ${isStudent ? '' : 'cg-teacher-project-layout'}`}>

          {/* CREATE PROJECT FORM */}

          {isStudent && (
            <form
              id="cg-create-project"
              className="cg-create-project-card"
              onSubmit={handleCreate}
            >

              <div className="cg-create-card-heading">
                <span>✚</span>
                <span>NEW REPOSITORY</span>
              </div>

              <h2>Create a project</h2>

              <p className="cg-create-description">
                Start your capstone journey today.
              </p>

              {formError && (
                <div className="alert alert-error">{formError}</div>
              )}

              <label className="cg-project-field">
                <span>▣ &nbsp; Project title</span>

                <input
                  type="text"
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="Enter project title..."
                  maxLength={160}
                  required
                />
              </label>

              <label className="cg-project-field">
                <span>▤ &nbsp; Description</span>

                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  placeholder="Describe your project goal, architecture..."
                  required
                />
              </label>

              <div className="cg-project-select-row">

                <label className="cg-project-field">
                  <span>▦ &nbsp; Section</span>

                  <select
                    value={form.sectionId}
                    onChange={(event) =>
                      setForm({ ...form, sectionId: event.target.value })
                    }
                    required
                  >
                    <option value="">Select section</option>

                    {sections.map((section) => (
                      <option
                        key={section.section_id}
                        value={section.section_id}
                      >
                        {section.course_code} · {section.section_name} ({section.semester})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="cg-project-field">
                  <span>▦ &nbsp; Category</span>

                  <select
                    value={form.categoryId}
                    onChange={(event) =>
                      setForm({ ...form, categoryId: event.target.value })
                    }
                    required
                  >
                    <option value="">Select category</option>

                    {categories.map((category) => (
                      <option
                        key={category.category_id}
                        value={category.category_id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

              </div>

              <div className="cg-project-field">
                <span>◉ &nbsp; Visibility</span>

                <div className="cg-visibility-options">

                  <label className={form.visibility === 'Private' ? 'selected' : ''}>
                    <input
                      type="radio"
                      name="visibility"
                      value="Private"
                      checked={form.visibility === 'Private'}
                      onChange={(event) =>
                        setForm({ ...form, visibility: event.target.value })
                      }
                    />
                    🔒 Private
                  </label>

                  <label className={form.visibility === 'Public' ? 'selected' : ''}>
                    <input
                      type="radio"
                      name="visibility"
                      value="Public"
                      checked={form.visibility === 'Public'}
                      onChange={(event) =>
                        setForm({ ...form, visibility: event.target.value })
                      }
                    />
                    ◉ Public
                  </label>

                </div>
              </div>

              <button
                className="cg-create-repository-button"
                type="submit"
                disabled={creating}
              >
                {creating ? 'Creating...' : '✈  Create Repository  →'}
              </button>

            </form>
          )}

          {/* PROJECT LIST */}

          <section className="cg-project-list-panel">

            <div className="cg-project-list-heading">

              <h2>
                <span>▰</span>
                {isStudent ? 'Project List' : projectPageTitle}
              </h2>

              <span className="cg-project-count">
                {visibleProjects.length}
              </span>

            </div>

            <div className="cg-project-list-toolbar">

              <input
                type="search"
                value={projectSearch}
                onChange={(event) => setProjectSearch(event.target.value)}
                placeholder="Search your projects..."
                aria-label="Search projects"
              />

              {!isStudent && (
                <div className="cg-teacher-filters">

                  <select
                    value={activeView}
                    onChange={(event) =>
                      updateProjectFilter(
                        'view',
                        event.target.value === 'all' ? '' : event.target.value
                      )
                    }
                  >
                    <option value="all">All projects</option>
                    <option value="review">Review queue</option>
                    <option value="feedback">Marks and feedback</option>
                  </select>

                  <select
                    value={sectionFilter}
                    onChange={(event) =>
                      updateProjectFilter('sectionId', event.target.value)
                    }
                  >
                    <option value="">All sections</option>

                    {sections.map((section) => (
                      <option
                        key={section.section_id}
                        value={section.section_id}
                      >
                        {section.course_code} · {section.section_name}
                      </option>
                    ))}
                  </select>

                </div>
              )}

            </div>

            {visibleProjects.length === 0 ? (

              <div className="cg-project-empty">

                <span>▣</span>

                <h3>
                  {projects.length === 0
                    ? 'No projects yet'
                    : 'No matching projects'}
                </h3>

                <p>
                  {projects.length === 0
                    ? (isStudent
                      ? 'Create your first project repository to start tracking progress.'
                      : 'Projects from your assigned sections will appear here.')
                    : 'Try another search or filter.'}
                </p>

                {isStudent && projects.length === 0 && (
                  <button
                    type="button"
                    onClick={() => scrollToProjectSection('cg-create-project')}
                  >
                    + Create your first project
                  </button>
                )}

              </div>

            ) : (

              <div className="cg-project-cards">

                {visibleProjects.map((project) => (

                  <article
                    className="cg-project-card"
                    id={`project-record-${project.projectId}`}
                    tabIndex="-1"
                    key={project.projectId}
                  >

                    <div className="cg-project-card-main">

                      <div className="cg-project-preview">
                        <div className="cg-project-preview-screen">
                          <span>&lt;/&gt;</span>
                        </div>
                        <span className="cg-project-preview-base" />
                      </div>

                      <div className="cg-project-card-info">

                        <div className="cg-project-title-row">

                          <div>
                            <h3>{project.title}</h3>

                            <p>
                              {project.categoryName || 'Capstone Project'}
                              {' · '}
                              {project.visibility}
                            </p>
                          </div>

                          <span className={`cg-project-status status-${String(project.status).toLowerCase().replace(/\s+/g, '-')}`}>
                            <i />
                            {project.status}
                          </span>

                        </div>

                        {project.description && (
                          <p className="cg-project-card-description">
                            {project.description}
                          </p>
                        )}

                        <div className="cg-project-tags">

                          <span className={project.visibility === 'Public' ? 'public' : 'private'}>
                            {project.visibility === 'Public' ? '◉ Public' : '🔒 Private'}
                          </span>

                          <span>
                            ♧ {project.fileCount || 0} files
                          </span>

                          {project.sectionName && (
                            <span>▦ {project.sectionName}</span>
                          )}

                        </div>

                        <div className="cg-project-progress-row">

                          <div className="cg-project-progress-track">
                            <span
                              style={{
                                width: `${Math.min(100, Math.max(0, Number(project.progressPercent) || 0))}%`
                              }}
                            />
                          </div>

                          <strong>
                            {Number(project.progressPercent) || 0}% Complete
                          </strong>

                        </div>

                        <div className="cg-project-meta">
                          <span>▰ {project.fileCount || 0} Files</span>
                          <span>◷ {project.status}</span>

                          {project.reviewSummary && (
                            <span>
                              ✓ {project.reviewSummary.marks ?? 'Reviewed'}
                            </span>
                          )}
                        </div>

                      </div>

                    </div>

                    {project.studentName && !isStudent && (
                      <div className="cg-project-student">
                        Student: <strong>{project.studentName}</strong>
                      </div>
                    )}

                    <div className="cg-project-card-actions">

                      <button
                        type="button"
                        onClick={() => scrollToProjectSection(`project-files-${project.projectId}`)}
                      >
                        ▣ Project Files
                      </button>

                      <button
                        type="button"
                        onClick={() => scrollToProjectSection(`project-reviews-${project.projectId}`)}
                      >
                        ★ Reviews & Feedback
                      </button>

                      <button
                        type="button"
                        onClick={() => scrollToProjectSection(`project-comments-${project.projectId}`)}
                      >
                        ◉ Conversation
                      </button>

                    </div>

                    <div className="cg-project-extra">

                      {isStudent && ['Draft', 'In Progress', 'Changes Requested', 'Accepted'].includes(project.status) && (

                        <button
                          type="button"
                          className="cg-project-status-action"
                          onClick={() => changeProjectStatus(project)}
                          disabled={statusActionId === project.projectId}
                        >
                          {statusActionId === project.projectId
                            ? 'Updating...'
                            : (project.status === 'Draft'
                              ? 'Start project'
                              : (project.status === 'Changes Requested'
                                ? 'Start revisions'
                                : (project.status === 'Accepted'
                                  ? 'Archive project'
                                  : 'Submit project')))}
                        </button>

                      )}

                      {isStudent && ['Draft', 'In Progress', 'Changes Requested'].includes(project.status) && (

                        <label className="cg-project-upload-button">
                          <input
                            type="file"
                            multiple
                            onChange={(event) => handleUpload(project.projectId, event)}
                          />
                          {uploadingId === project.projectId
                            ? 'Uploading...'
                            : '+ Upload Files'}
                        </label>

                      )}

                    </div>

                    <div className="cg-project-detail-sections">

                      <ProjectTrackingPanel
                        project={project}
                        readOnly={!isStudent || project.status === 'Archived'}
                        onProjectChanged={loadProjects}
                      />

                      <ReviewPanel
                        project={project}
                        isTeacher={!isStudent}
                        onProjectChanged={loadProjects}
                      />

                      <section
                        className={`project-files${!isStudent && project.files?.length ? ' project-files-teacher' : ''}`}
                        id={`project-files-${project.projectId}`}
                        aria-label={`Files for ${project.title}`}
                        tabIndex="-1"
                      >

                        <div className="project-files-heading">
                          <h4>
                            {!isStudent && project.files?.length
                              ? 'Latest student uploads'
                              : 'Project files'}
                          </h4>

                          <span className="pill">
                            {project.files?.length || 0}
                          </span>
                        </div>

                        {project.files?.length ? (

                          <ul className="project-file-list">

                            {project.files.map((file) => (
                              <li key={file.fileId}>

                                <button
                                  className="project-file-link"
                                  type="button"
                                  onClick={() => downloadProjectFile(project.projectId, file)}
                                >
                                  {file.name}
                                </button>

                                <span className="muted small">
                                  {(file.size / (1024 * 1024)).toFixed(2)} MB · {file.uploadedAt}
                                </span>

                              </li>
                            ))}

                          </ul>

                        ) : (

                          <p className="muted small">
                            No files uploaded yet.
                          </p>

                        )}

                      </section>

                      <ProjectCommentsPanel project={project} />

                    </div>

                  </article>

                ))}

              </div>

            )}

            {isStudent && (
              <div className="cg-project-list-footer">
                <span>✓</span>
                Your other projects will appear here.
              </div>
            )}

          </section>

        </div>

      )}

    </div>
  );
}
