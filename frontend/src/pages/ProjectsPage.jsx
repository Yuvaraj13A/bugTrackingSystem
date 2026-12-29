import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, Edit3, FolderKanban, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import { canManageProjects, formatDate, PROJECT_STATUSES } from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { StatusBadge } from '../components/Badge.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { Modal } from '../components/Modal.jsx';
import { EmptyState } from '../components/StateViews.jsx';

const PROJECT_COLORS = ['#556EE6', '#0F766E', '#DC2626', '#D97706', '#7C3AED', '#2563EB'];

export function ProjectsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { projects, users, bumpData } = useWorkspace();

  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    projectKey: '',
    description: '',
    ownerId: '',
    memberIds: [],
    startDate: new Date().toISOString().slice(0, 10),
    targetDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
    status: 'Active',
    color: '#556EE6',
  });
  const [error, setError] = useState('');

  const canManage = canManageProjects(user?.role);

  const openCreate = () => {
    setEditing(null);
    setError('');
    setForm({
      name: '',
      projectKey: '',
      description: '',
      ownerId: String(user?.id || ''),
      memberIds: user ? [user.id] : [],
      startDate: new Date().toISOString().slice(0, 10),
      targetDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
      status: 'Active',
      color: '#556EE6',
    });
    setModalOpen(true);
  };

  const openEdit = (p, e) => {
    e.stopPropagation();
    setEditing(p);
    setError('');
    setForm({
      name: p.name,
      projectKey: p.projectKey,
      description: p.description || '',
      ownerId: String(p.ownerId || ''),
      memberIds: p.memberIds || [],
      startDate: p.startDate,
      targetDate: p.targetDate,
      status: p.status,
      color: p.color || '#556EE6',
    });
    setModalOpen(true);
  };

  const toggleMember = (id) => {
    setForm((prev) => ({
      ...prev,
      memberIds: prev.memberIds.includes(id)
        ? prev.memberIds.filter((m) => m !== id)
        : [...prev.memberIds, id],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) { setError('Project name is required.'); return; }
    if (!/^[A-Za-z0-9]{2,10}$/.test(form.projectKey.trim())) { setError('Project key must be 2–10 letters/numbers.'); return; }
    setSaving(true);
    try {
      const payload = { ...form, ownerId: Number(form.ownerId || user?.id) };
      if (editing) {
        await api.projects.update(editing.id, payload);
        showToast(`Updated ${form.name}.`);
      } else {
        await api.projects.create(payload);
        showToast(`Created project ${form.name}.`);
      }
      setModalOpen(false);
      bumpData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    try {
      await api.projects.update(archiveTarget.id, { status: 'Archived' });
      showToast(`${archiveTarget.name} archived.`);
      setArchiveTarget(null);
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const filtered = statusFilter ? projects.filter((p) => p.status === statusFilter) : projects;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-desc">Track delivery milestones, team ownership, and issue completion across products.</p>
        </div>
        <div className="page-actions">
          <div className="segmented">
            <button type="button" className={statusFilter === '' ? 'active' : ''} onClick={() => setStatusFilter('')}>All</button>
            {PROJECT_STATUSES.map((s) => (
              <button key={s} type="button" className={statusFilter === s ? 'active' : ''} onClick={() => setStatusFilter(s)}>
                {s}
              </button>
            ))}
          </div>
          {canManage && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
              <Plus size={15} /> New Project
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={FolderKanban}
            title="No projects found"
            description="Create a project to organize issues, sprints, and team responsibilities."
            actionLabel={canManage ? 'Create Project' : undefined}
            onAction={canManage ? openCreate : undefined}
          />
        </div>
      ) : (
        <div className="projects-grid">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="card project-card"
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/projects/${p.id}`)}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <span className="project-key-mark" style={{ background: p.color || 'var(--primary)' }}>
                    {p.projectKey}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ fontSize: 16, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {p.name}
                    </h2>
                    <div className="inline-meta" style={{ marginTop: 2 }}>
                      <span>Owner: {p.owner?.name || '—'}</span>
                      <span>·</span>
                      <span className="mono">{p.modulesCount ?? 0} modules</span>
                    </div>
                  </div>
                </div>
                <StatusBadge value={p.status} />
              </div>

              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55, minHeight: 42 }}>
                {p.description || 'No description added yet.'}
              </p>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Completion</span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {p.resolvedIssues}/{p.totalIssues} ({p.completionPct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${p.completionPct}%`, background: p.color || 'var(--primary)' }} />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--border)', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="avatar-stack">
                    {(p.members || []).slice(0, 4).map((m) => (
                      <Avatar key={m.id} user={m} size={26} />
                    ))}
                  </div>
                  <span className="inline-meta tabular">
                    {formatDate(p.startDate)} – {formatDate(p.targetDate)}
                  </span>
                </div>
                {canManage && (
                  <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="icon-btn" style={{ width: 30, height: 30 }} title="Edit project" onClick={(e) => openEdit(p, e)}>
                      <Edit3 size={14} />
                    </button>
                    {p.status !== 'Archived' && (
                      <button type="button" className="icon-btn" style={{ width: 30, height: 30 }} title="Archive project" onClick={() => setArchiveTarget(p)}>
                        <Archive size={14} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Create Project'}
        footer={(
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="project-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Project'}
            </button>
          </>
        )}
      >
        <form id="project-form" onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="proj-name">Project Name *</label>
            <input id="proj-name" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="proj-key">Project Key *</label>
            <input id="proj-key" className="form-input mono" maxLength={10} value={form.projectKey} onChange={(e) => setForm({ ...form, projectKey: e.target.value.toUpperCase() })} placeholder="ECP" />
          </div>
          <div className="form-group full">
            <label className="form-label" htmlFor="proj-desc">Description</label>
            <textarea id="proj-desc" className="form-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="proj-owner">Owner</label>
            <select id="proj-owner" className="form-select" value={form.ownerId} onChange={(e) => setForm({ ...form, ownerId: e.target.value })}>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="proj-status">Status</label>
            <select id="proj-status" className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="proj-start">Start Date</label>
            <input id="proj-start" type="date" className="form-input" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="proj-target">Target Completion</label>
            <input id="proj-target" type="date" className="form-input" value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} />
          </div>
          <div className="form-group full">
            <span className="form-label">Color Accent</span>
            <div style={{ display: 'flex', gap: 10 }}>
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  style={{
                    width: 26, height: 26, borderRadius: '50%', background: c, border: form.color === c ? '3px solid var(--text-primary)' : '2px solid transparent', cursor: 'pointer',
                  }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
          <div className="form-group full">
            <span className="form-label">Team Members</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {users.map((u) => {
                const selected = form.memberIds.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    className={`label-chip-btn ${selected ? 'selected' : ''}`}
                    onClick={() => toggleMember(u.id)}
                  >
                    {u.name}
                  </button>
                );
              })}
            </div>
          </div>
          {error && <div className="form-group full form-error">{error}</div>}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title={`Archive ${archiveTarget?.name}?`}
        message="Archived projects stay visible under the Archived filter with all issue history preserved."
        confirmLabel="Archive Project"
        danger={false}
        onConfirm={handleArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
