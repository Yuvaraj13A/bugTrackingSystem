import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Plus, Timer } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import { canEditIssues, canManageProjects, formatDate, SPRINT_STATUSES } from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { PriorityBadge, StatusBadge } from '../components/Badge.jsx';
import { Modal } from '../components/Modal.jsx';
import { EmptyState, ErrorState, LoadingRows } from '../components/StateViews.jsx';

export function SprintsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { projects, activeProjectId, dataVersion, bumpData } = useWorkspace();

  const [sprints, setSprints] = useState([]);
  const [backlog, setBacklog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    projectId: '',
    name: '',
    goal: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    status: 'Planned',
  });

  const canManage = canManageProjects(user?.role);
  const editable = canEditIssues(user?.role);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.sprints.list({ projectId: activeProjectId });
      setSprints(res.sprints || []);
      setBacklog(res.backlogIssues || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeProjectId]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const moveIssueSprint = async (issueId, targetSprintId) => {
    try {
      await api.issues.update(issueId, { sprintId: targetSprintId ? Number(targetSprintId) : null });
      showToast(targetSprintId ? 'Issue moved to sprint.' : 'Issue returned to backlog.');
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const updateSprintStatus = async (sprintId, status) => {
    try {
      await api.sprints.update(sprintId, { status });
      showToast(`Sprint marked ${status}.`);
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateSprint = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.projectId) {
      showToast('Enter a sprint name and select a project.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.sprints.create({ ...form, projectId: Number(form.projectId) });
      showToast(`Created ${form.name}.`);
      setModalOpen(false);
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sprints</h1>
          <p className="page-desc">Plan iterations, track completed versus remaining points, and pull issues from backlog.</p>
        </div>
        {canManage && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setForm({
                projectId: activeProjectId || String(projects[0]?.id || ''),
                name: '',
                goal: '',
                startDate: new Date().toISOString().slice(0, 10),
                endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
                status: 'Planned',
              });
              setModalOpen(true);
            }}
          >
            <Plus size={15} /> Create Sprint
          </button>
        )}
      </div>

      {loading && sprints.length === 0 ? (
        <div className="card"><LoadingRows rows={6} /></div>
      ) : error ? (
        <div className="card"><ErrorState message={error} onRetry={load} /></div>
      ) : (
        <>
          {sprints.length === 0 ? (
            <div className="card" style={{ marginBottom: 20 }}>
              <EmptyState icon={Timer} title="No sprints scheduled" description="Create a sprint to start grouping backlog issues into delivery windows." />
            </div>
          ) : (
            sprints.map((sprint) => (
              <div key={sprint.id} className="card sprint-card">
                <div className="card-header" style={{ flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <h2 className="card-title">{sprint.name}</h2>
                      <StatusBadge value={sprint.status} />
                      <span className="inline-meta">{sprint.project?.projectKey}</span>
                    </div>
                    <p className="card-subtitle" style={{ marginTop: 4 }}>{sprint.goal || 'No sprint goal specified.'}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="inline-meta tabular">{formatDate(sprint.startDate)} – {formatDate(sprint.endDate)}</span>
                    {canManage && (
                      <select
                        className="filter-select"
                        aria-label={`Change status for ${sprint.name}`}
                        value={sprint.status}
                        onChange={(e) => updateSprintStatus(sprint.id, e.target.value)}
                      >
                        {SPRINT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                    )}
                  </div>
                </div>

                <div className="sprint-stats">
                  <div>
                    <div className="kpi-label">Progress</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
                      <div className="progress-track" style={{ flex: 1 }}>
                        <div className="progress-fill" style={{ width: `${sprint.completionPct}%` }} />
                      </div>
                      <span className="mono" style={{ fontSize: 12.5, fontWeight: 600 }}>{sprint.completionPct}%</span>
                    </div>
                  </div>
                  <div>
                    <div className="kpi-label">Issues Done</div>
                    <div className="mono" style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>
                      {sprint.completedIssuesCount} / {sprint.totalIssues}
                    </div>
                  </div>
                  <div>
                    <div className="kpi-label">Completed Points</div>
                    <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--success)', marginTop: 2 }}>
                      {sprint.completedPoints} pts
                    </div>
                  </div>
                  <div>
                    <div className="kpi-label">Remaining Points</div>
                    <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--warning)', marginTop: 2 }}>
                      {sprint.remainingPoints} pts
                    </div>
                  </div>
                </div>

                <div>
                  {(sprint.issues || []).length === 0 ? (
                    <div style={{ padding: '18px 20px', fontSize: 13, color: 'var(--text-muted)' }}>
                      No issues assigned to this sprint yet. Move items from the backlog below.
                    </div>
                  ) : (
                    sprint.issues.map((issue) => (
                      <div key={issue.id} className="sprint-issue-row">
                        <div
                          style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, cursor: 'pointer' }}
                          onClick={() => navigate(`/issues/${issue.issueKey}`)}
                        >
                          <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>{issue.issueKey}</span>
                          <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                          <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{issue.storyPoints} pt</span>
                          <PriorityBadge value={issue.priority} />
                          <StatusBadge value={issue.status} />
                          {issue.assignee && <Avatar user={issue.assignee} size={24} />}
                          {editable && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ height: 26, fontSize: 12 }}
                              onClick={() => moveIssueSprint(issue.id, null)}
                            >
                              To Backlog
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))
          )}

          {/* Backlog Section */}
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Product Backlog ({backlog.length})</h2>
                <p className="card-subtitle">Unscheduled issues ready to pull into a sprint</p>
              </div>
            </div>
            {backlog.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                All issues are currently scheduled inside sprints.
              </div>
            ) : (
              backlog.map((issue) => (
                <div key={issue.id} className="sprint-issue-row">
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0, cursor: 'pointer' }}
                    onClick={() => navigate(`/issues/${issue.issueKey}`)}
                  >
                    <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>{issue.issueKey}</span>
                    <span style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                    <PriorityBadge value={issue.priority} />
                    <StatusBadge value={issue.status} />
                    {editable && sprints.length > 0 && (
                      <select
                        className="filter-select"
                        defaultValue=""
                        aria-label={`Assign ${issue.issueKey} to sprint`}
                        onChange={(e) => {
                          if (e.target.value) moveIssueSprint(issue.id, e.target.value);
                        }}
                      >
                        <option value="">Move to sprint...</option>
                        {sprints.filter((s) => s.status !== 'Completed').map((s) => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    )}
                    <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => navigate(`/issues/${issue.issueKey}`)}>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Sprint"
        footer={(
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="sprint-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating...' : 'Create Sprint'}
            </button>
          </>
        )}
      >
        <form id="sprint-form" onSubmit={handleCreateSprint} className="form-grid">
          <div className="form-group full">
            <label className="form-label" htmlFor="sp-name">Sprint Name *</label>
            <input id="sp-name" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Sprint 16 — Stability" />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="sp-proj">Project *</label>
            <select id="sp-proj" className="form-select" value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              <option value="">Select project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="sp-status">Status</label>
            <select id="sp-status" className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {SPRINT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="sp-start">Start Date</label>
            <input id="sp-start" type="date" className="form-input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="sp-end">End Date</label>
            <input id="sp-end" type="date" className="form-input" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>
          <div className="form-group full">
            <label className="form-label" htmlFor="sp-goal">Sprint Goal</label>
            <textarea id="sp-goal" className="form-textarea" value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="Key outcome expected by the end of this sprint..." />
          </div>
        </form>
      </Modal>
    </div>
  );
}
