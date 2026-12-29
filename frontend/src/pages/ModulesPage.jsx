import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Archive, Edit3, Layers, Plus, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import { canManageProjects, formatDate, PROJECT_STATUSES } from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { StatusBadge } from '../components/Badge.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { ModuleModal } from '../components/ModuleModal.jsx';
import { EmptyState } from '../components/StateViews.jsx';

export function ModulesPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { projects, modules, activeProjectId, bumpData } = useWorkspace();

  const [projectFilter, setProjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);

  const canManage = canManageProjects(user?.role);
  const effectiveProject = projectFilter || activeProjectId;

  const filtered = modules.filter((m) => {
    if (effectiveProject && String(m.projectId) !== String(effectiveProject)) return false;
    if (statusFilter && m.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hay = `${m.name} ${m.moduleKey} ${m.description || ''} ${m.project?.name || ''} ${m.project?.projectKey || ''} ${m.owner?.name || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const totalOpen = filtered.reduce((sum, m) => sum + (m.openIssues || 0), 0);
  const totalCritical = filtered.reduce((sum, m) => sum + (m.criticalIssues || 0), 0);
  const totalResolved = filtered.reduce((sum, m) => sum + (m.resolvedIssues || 0), 0);
  const avgCompletion = filtered.length
    ? Math.round(filtered.reduce((sum, m) => sum + (m.completionPct || 0), 0) / filtered.length)
    : 0;

  const handleArchive = async () => {
    if (!archiveTarget) return;
    try {
      await api.modules.update(archiveTarget.id, { status: 'Archived' });
      showToast(`${archiveTarget.name} archived.`);
      setArchiveTarget(null);
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Modules</h1>
          <p className="page-desc">Track module owners, assigned teams, and defect health inside each project.</p>
        </div>
        <div className="page-actions">
          {canManage && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => { setEditing(null); setModalOpen(true); }}
            >
              <Plus size={15} /> New Module
            </button>
          )}
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        <div className="card kpi-card">
          <span className="kpi-label">Modules Tracked</span>
          <div className="kpi-value">{filtered.length}</div>
          <span className="inline-meta">{effectiveProject ? 'In selected project' : `Across ${projects.length} projects`}</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Open Issues</span>
          <div className="kpi-value">{totalOpen}</div>
          <span className="inline-meta">{totalResolved} resolved</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Critical / Blocker</span>
          <div className="kpi-value" style={{ color: totalCritical > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
            {totalCritical}
          </div>
          <span className="inline-meta">Unresolved high-impact defects</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Avg Completion</span>
          <div className="kpi-value">{avgCompletion}%</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${avgCompletion}%` }} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="toolbar" style={{ borderBottom: 'none' }}>
          <div className="toolbar-group">
            <div className="search-inline">
              <Search size={15} />
              <input
                className="form-input"
                placeholder="Search module, key, owner..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {!activeProjectId && (
              <select
                className="filter-select"
                aria-label="Filter project"
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.projectKey} — {p.name}</option>
                ))}
              </select>
            )}
            <select
              className="filter-select"
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          {(search || projectFilter || statusFilter) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => { setSearch(''); setProjectFilter(''); setStatusFilter(''); }}
            >
              <RotateCcw size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Layers}
            title="No modules found"
            description="Create modules inside a project to assign owners, members, and track defects at the subsystem level."
            actionLabel={canManage ? 'Create Module' : undefined}
            onAction={canManage ? () => { setEditing(null); setModalOpen(true); } : undefined}
          />
        </div>
      ) : (
        <div className="projects-grid">
          {filtered.map((m) => (
            <div
              key={m.id}
              className="card project-card"
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/modules/${m.id}`)}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <span className="project-key-mark" style={{ background: m.color || 'var(--primary)', fontSize: 12 }}>
                    {m.moduleKey}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <h2 style={{ fontSize: 16, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.name}
                    </h2>
                    <div className="inline-meta" style={{ marginTop: 2 }}>
                      <span className="mono" style={{ fontWeight: 600, color: 'var(--primary)' }}>
                        {m.project?.projectKey}
                      </span>
                      <span>·</span>
                      <span>Owner: {m.owner?.name || '—'}</span>
                    </div>
                  </div>
                </div>
                <StatusBadge value={m.status} />
              </div>

              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.55, minHeight: 40 }}>
                {m.description || 'No description provided yet.'}
              </p>

              <div style={{ display: 'flex', gap: 16, fontSize: 12.5 }}>
                <span><strong className="mono">{m.openIssues}</strong> <span style={{ color: 'var(--text-muted)' }}>open</span></span>
                <span><strong className="mono" style={{ color: m.criticalIssues > 0 ? 'var(--danger)' : 'inherit' }}>{m.criticalIssues}</strong> <span style={{ color: 'var(--text-muted)' }}>critical</span></span>
                <span><strong className="mono" style={{ color: 'var(--success)' }}>{m.resolvedIssues}</strong> <span style={{ color: 'var(--text-muted)' }}>resolved</span></span>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Completion</span>
                  <span className="mono" style={{ fontWeight: 600 }}>
                    {m.resolvedIssues}/{m.totalIssues} ({m.completionPct}%)
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${m.completionPct}%`, background: m.color || 'var(--primary)' }} />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, borderTop: '1px solid var(--border)', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="avatar-stack">
                    {(m.members || []).slice(0, 4).map((member) => (
                      <Avatar key={member.id} user={member} size={26} />
                    ))}
                  </div>
                  <span className="inline-meta tabular">
                    {formatDate(m.startDate)} – {formatDate(m.targetDate)}
                  </span>
                </div>
                {canManage && (
                  <div style={{ display: 'flex', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 30, height: 30 }}
                      title="Edit module"
                      onClick={() => { setEditing(m); setModalOpen(true); }}
                    >
                      <Edit3 size={14} />
                    </button>
                    {m.status !== 'Archived' && (
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 30, height: 30 }}
                        title="Archive module"
                        onClick={() => setArchiveTarget(m)}
                      >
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

      <ModuleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialModule={editing}
        defaultProjectId={effectiveProject}
      />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title={`Archive ${archiveTarget?.name}?`}
        message="Archived modules remain visible under the Archived filter with all historical issues intact."
        confirmLabel="Archive Module"
        danger={false}
        onConfirm={handleArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
