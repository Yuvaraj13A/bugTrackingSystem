import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Layers, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import { canEditIssues, canManageProjects, formatDate } from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { PriorityBadge, RoleBadge, StatusBadge } from '../components/Badge.jsx';
import { ModuleModal } from '../components/ModuleModal.jsx';
import { EmptyState, ErrorState, LoadingRows } from '../components/StateViews.jsx';

export function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { users, dataVersion, bumpData, openCreateIssue } = useWorkspace();

  const [project, setProject] = useState(null);
  const [modules, setModules] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [moduleModalOpen, setModuleModalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.projects.get(id);
      setProject(res.project);
      setModules(res.modules || []);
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

  const toggleProjectMember = async (memberId) => {
    if (!canManageProjects(user?.role)) return;
    const current = project.memberIds || [];
    const next = current.includes(memberId) ? current.filter((m) => m !== memberId) : [...current, memberId];
    try {
      await api.projects.update(project.id, { memberIds: next });
      showToast('Project members updated.');
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading && !project) return <div className="card"><LoadingRows rows={8} /></div>;
  if (error || !project) return <div className="card"><ErrorState message={error || 'Project not found.'} onRetry={load} /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <Link to="/projects" className="inline-meta" style={{ color: 'var(--primary)', fontWeight: 500, marginBottom: 6 }}>
            <ArrowLeft size={14} /> Back to Projects
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span className="project-key-mark" style={{ background: project.color || 'var(--primary)' }}>
              {project.projectKey}
            </span>
            <div>
              <h1 className="page-title">{project.name}</h1>
              <div className="inline-meta" style={{ marginTop: 2 }}>
                <span>{formatDate(project.startDate)} – {formatDate(project.targetDate)}</span>
                <span>·</span>
                <span>Owner: {project.owner?.name}</span>
              </div>
            </div>
            <StatusBadge value={project.status} />
          </div>
        </div>
        <div className="page-actions">
          {canManageProjects(user?.role) && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModuleModalOpen(true)}>
              <Layers size={14} /> Add Module
            </button>
          )}
          {canEditIssues(user?.role) && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openCreateIssue({ projectId: project.id })}>
              <Plus size={15} /> Report Issue
            </button>
          )}
        </div>
      </div>

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        <div className="card kpi-card">
          <span className="kpi-label">Modules</span>
          <div className="kpi-value">{modules.length}</div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Total Issues</span>
          <div className="kpi-value">{project.totalIssues}</div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Open & Active</span>
          <div className="kpi-value">{project.openIssues}</div>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Completion</span>
          <div className="kpi-value">{project.completionPct}%</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${project.completionPct}%`, background: project.color }} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">Modules ({modules.length})</h2>
            <p className="card-subtitle">Subsystems, owners, members, and defect completion inside {project.name}</p>
          </div>
          {canManageProjects(user?.role) && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModuleModalOpen(true)}>
              <Plus size={14} /> New Module
            </button>
          )}
        </div>
        {modules.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No modules yet"
            description="Split this project into modules with dedicated owners and members for module-level tracking."
            actionLabel={canManageProjects(user?.role) ? 'Add Module' : undefined}
            onAction={canManageProjects(user?.role) ? () => setModuleModalOpen(true) : undefined}
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Owner</th>
                  <th>Members</th>
                  <th>Open / Critical</th>
                  <th>Status</th>
                  <th>Completion</th>
                </tr>
              </thead>
              <tbody>
                {modules.map((m) => (
                  <tr key={m.id} className="clickable" onClick={() => navigate(`/modules/${m.id}`)}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="project-key-mark" style={{ background: m.color || 'var(--primary)', width: 34, height: 34, fontSize: 11 }}>
                          {m.moduleKey}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600 }}>{m.name}</div>
                          <div className="inline-meta">{formatDate(m.startDate)} – {formatDate(m.targetDate)}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {m.owner ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                          <Avatar user={m.owner} size={24} />
                          <span style={{ fontSize: 13 }}>{m.owner.name}</span>
                        </div>
                      ) : '—'}
                    </td>
                    <td>
                      <div className="avatar-stack">
                        {(m.members || []).slice(0, 4).map((member) => (
                          <Avatar key={member.id} user={member} size={24} />
                        ))}
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: 12.5 }}>
                      {m.openIssues} open
                      {m.criticalIssues > 0 && (
                        <span style={{ color: 'var(--danger)', marginLeft: 6 }}>({m.criticalIssues} crit)</span>
                      )}
                    </td>
                    <td><StatusBadge value={m.status} /></td>
                    <td style={{ minWidth: 150 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="progress-track" style={{ flex: 1 }}>
                          <div className="progress-fill" style={{ width: `${m.completionPct}%`, background: m.color || 'var(--primary)' }} />
                        </div>
                        <span className="mono" style={{ fontSize: 12, width: 36 }}>{m.completionPct}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="issue-detail-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Project Issues ({issues.length})</h2>
          </div>
          {issues.length === 0 ? (
            <EmptyState
              title="No issues in this project"
              description="Report a bug or task to start tracking work here."
              actionLabel="Report Issue"
              onAction={() => openCreateIssue({ projectId: project.id })}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Title</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((i) => (
                    <tr key={i.id} className="clickable" onClick={() => navigate(`/issues/${i.issueKey}`)}>
                      <td className="mono" style={{ fontWeight: 600, color: 'var(--primary)', whiteSpace: 'nowrap' }}>{i.issueKey}</td>
                      <td style={{ fontWeight: 500, maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.title}</td>
                      <td><PriorityBadge value={i.priority} /></td>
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
          <h2 className="card-title" style={{ marginBottom: 6 }}>About Project</h2>
          <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 18 }}>
            {project.description || 'No description provided.'}
          </p>
          <h3 className="issue-section-title">Project Members ({project.members?.length || 0})</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {users.map((u) => {
              const isMember = (project.memberIds || []).includes(u.id);
              return (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                    <Avatar user={u} size={28} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{u.name}</div>
                      <RoleBadge value={u.role} />
                    </div>
                  </div>
                  {canManageProjects(user?.role) && (
                    <button
                      type="button"
                      className={`btn btn-sm ${isMember ? 'btn-secondary' : 'btn-ghost'}`}
                      style={{ height: 26, fontSize: 11.5 }}
                      onClick={() => toggleProjectMember(u.id)}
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
        open={moduleModalOpen}
        onClose={() => setModuleModalOpen(false)}
        defaultProjectId={String(project.id)}
      />
    </div>
  );
}
