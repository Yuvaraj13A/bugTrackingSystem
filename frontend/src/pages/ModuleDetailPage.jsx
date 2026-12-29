import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import { canEditIssues, canManageProjects, formatDate } from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { PriorityBadge, RoleBadge, SeverityBadge, StatusBadge } from '../components/Badge.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { ModuleModal } from '../components/ModuleModal.jsx';
import { EmptyState, ErrorState, LoadingRows } from '../components/StateViews.jsx';

export function ModuleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { users, dataVersion, bumpData, openCreateIssue } = useWorkspace();

  const [mod, setMod] = useState(null);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.modules.get(id);
      setMod(res.module);
      setIssues(res.issues || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  const toggleModuleMember = async (memberId) => {
    if (!canManageProjects(user?.role)) return;
    const current = mod.memberIds || [];
    const next = current.includes(memberId) ? current.filter((m) => m !== memberId) : [...current, memberId];
    try {
      await api.modules.update(mod.id, { memberIds: next });
      showToast('Module members updated.');
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.modules.remove(mod.id);
      showToast(`Module ${mod.name} deleted.`);
      bumpData();
      navigate(mod.projectId ? `/projects/${mod.projectId}` : '/modules');
    } catch (err) {
      showToast(err.message, 'error');
      setDeleting(false);
    }
  };

  if (loading && !mod) return <div className="card"><LoadingRows rows={8} /></div>;
  if (error || !mod) return <div className="card"><ErrorState message={error || 'Module not found.'} onRetry={load} /></div>;

  const canManage = canManageProjects(user?.role);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="inline-meta" style={{ marginBottom: 6, gap: 8 }}>
            <Link to="/modules" className="inline-meta" style={{ color: 'var(--primary)', fontWeight: 500 }}>
              <ArrowLeft size={14} /> Modules
            </Link>
            {mod.project && (
              <>
                <span>/</span>
                <Link to={`/projects/${mod.project.id}`} style={{ color: 'var(--primary)', fontWeight: 500 }}>
                  {mod.project.name} ({mod.project.projectKey})
                </Link>
              </>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span className="project-key-mark" style={{ background: mod.color || 'var(--primary)' }}>
              {mod.moduleKey}
            </span>
            <div>
              <h1 className="page-title">{mod.name}</h1>
              <div className="inline-meta" style={{ marginTop: 2 }}>
                <span>{formatDate(mod.startDate)} – {formatDate(mod.targetDate)}</span>
                <span>·</span>
                <span>Owner: {mod.owner?.name || '—'}</span>
              </div>
            </div>
            <StatusBadge value={mod.status} />
          </div>
        </div>
        <div className="page-actions">
          {canManage && (
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditOpen(true)}>
                <Edit3 size={14} /> Edit Module
              </button>
              {user?.role === 'Admin' && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 size={14} /> Delete
                </button>
              )}
            </>
          )}
          {canEditIssues(user?.role) && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openCreateIssue({ projectId: mod.projectId, moduleId: mod.id })}
            >
              <Plus size={15} /> Report Issue
            </button>
          )}
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}>
        <div className="card kpi-card">
          <span className="kpi-label">Total Issues</span>
          <div className="kpi-value">{mod.totalIssues}</div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Open & Active</span>
          <div className="kpi-value">{mod.openIssues}</div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Critical / Blocker</span>
          <div className="kpi-value" style={{ color: mod.criticalIssues > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
            {mod.criticalIssues}
          </div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Resolved</span>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>{mod.resolvedIssues}</div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Completion</span>
          <div className="kpi-value">{mod.completionPct}%</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${mod.completionPct}%`, background: mod.color }} />
          </div>
        </div>
      </div>

      <div className="issue-detail-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Module Issues ({issues.length})</h2>
          </div>
          {issues.length === 0 ? (
            <EmptyState
              title="No issues in this module"
              description="Report a bug or task under this module to start module-level tracking."
              actionLabel={canEditIssues(user?.role) ? 'Report Issue' : undefined}
              onAction={() => openCreateIssue({ projectId: mod.projectId, moduleId: mod.id })}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Priority</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((i) => (
                    <tr key={i.id} className="clickable" onClick={() => navigate(`/issues/${i.issueKey}`)}>
                      <td className="mono" style={{ fontWeight: 600, color: 'var(--primary)', whiteSpace: 'nowrap' }}>{i.issueKey}</td>
                      <td style={{ fontWeight: 500, maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.title}</td>
                      <td><PriorityBadge value={i.priority} /></td>
                      <td><SeverityBadge value={i.severity} /></td>
                      <td><StatusBadge value={i.status} /></td>
                      <td>{i.assignee ? <Avatar user={i.assignee} size={24} /> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <aside className="card card-pad">
          <h2 className="card-title" style={{ marginBottom: 6 }}>About Module</h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 16 }}>
            {mod.description || 'No description provided.'}
          </p>
          <div style={{ paddingBottom: 14, marginBottom: 14, borderBottom: '1px solid var(--border)' }}>
            <div className="issue-meta-label" style={{ marginBottom: 6 }}>Module Owner</div>
            {mod.owner ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <Avatar user={mod.owner} size={30} />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{mod.owner.name}</div>
                  <div className="inline-meta">{mod.owner.role}</div>
                </div>
              </div>
            ) : (
              <span className="inline-meta">Unassigned</span>
            )}
          </div>
          <h3 className="issue-section-title">Module Members ({mod.members?.length || 0})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {users.map((u) => {
              const isMember = (mod.memberIds || []).includes(u.id);
              return (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    <Avatar user={u} size={28} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</div>
                      <RoleBadge value={u.role} />
                    </div>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      className={`btn btn-sm ${isMember ? 'btn-secondary' : 'btn-ghost'}`}
                      style={{ height: 26, fontSize: 11.5 }}
                      onClick={() => toggleModuleMember(u.id)}
                    >
                      {isMember ? 'Remove' : 'Add'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      <ModuleModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialModule={mod}
        onSaved={(updated) => setMod(updated)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete ${mod.name}?`}
        message="Issues assigned to this module will be preserved and marked as unassigned to a module. This action cannot be undone."
        confirmLabel="Delete Module"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
