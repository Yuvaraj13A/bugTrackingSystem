import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { api } from '../services/api.js';
import { BOARD_COLUMNS, canEditIssues, ISSUE_PRIORITIES } from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { PriorityBadge } from '../components/Badge.jsx';
import { ErrorState, LoadingRows } from '../components/StateViews.jsx';

const COLUMN_DOT = {
  Open: '#2563EB',
  'In Progress': '#556EE6',
  'In Review': '#7C3AED',
  Resolved: '#16A34A',
  Closed: '#64748B',
};

export function BoardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { projects, modules, users, activeProjectId, activeModuleId, dataVersion, bumpData, openCreateIssue } = useWorkspace();

  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 180);
  const [projectId, setProjectId] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [priority, setPriority] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dragId, setDragId] = useState(null);
  const [overCol, setOverCol] = useState('');

  const effectiveProject = projectId || activeProjectId;
  const effectiveModule = moduleId || activeModuleId;
  const scopedModules = effectiveProject
    ? modules.filter((m) => String(m.projectId) === String(effectiveProject))
    : modules;
  const editable = canEditIssues(user?.role);

  const loadIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.issues.list({
        search: debouncedSearch,
        projectId: effectiveProject,
        moduleId: effectiveModule,
        priority,
        assigneeId,
        limit: 200,
      });
      setIssues(res.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, effectiveProject, effectiveModule, priority, assigneeId]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues, dataVersion]);

  const handleDrop = async (targetStatus) => {
    setOverCol('');
    if (!editable || !dragId) return;
    const dragged = issues.find((i) => i.id === dragId);
    setDragId(null);
    if (!dragged || dragged.status === targetStatus) return;

    // Optimistic update
    setIssues((prev) => prev.map((i) => (i.id === dragged.id ? { ...i, status: targetStatus } : i)));
    try {
      await api.issues.update(dragged.id, { status: targetStatus });
      showToast(`Moved ${dragged.issueKey} to ${targetStatus}.`);
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
      loadIssues();
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Board View</h1>
          <p className="page-desc">Drag cards across workflow columns to update status in real time.</p>
        </div>
        <div className="page-actions">
          {editable && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openCreateIssue()}>
              <Plus size={15} /> Add Issue
            </button>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="toolbar" style={{ borderBottom: 'none' }}>
          <div className="toolbar-group">
            <div className="search-inline">
              <Search size={15} />
              <input
                className="form-input"
                placeholder="Search board..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {!activeProjectId && (
              <select
                className="filter-select"
                aria-label="Filter project"
                value={projectId}
                onChange={(e) => { setProjectId(e.target.value); setModuleId(''); }}
              >
                <option value="">All Projects</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.projectKey} — {p.name}</option>)}
              </select>
            )}
            {!activeModuleId && (
              <select className="filter-select" aria-label="Filter module" value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
                <option value="">All Modules</option>
                {scopedModules.map((m) => <option key={m.id} value={m.id}>{m.moduleKey} — {m.name}</option>)}
              </select>
            )}
            <select className="filter-select" aria-label="Filter priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="">All Priorities</option>
              {ISSUE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select className="filter-select" aria-label="Filter assignee" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
              <option value="">All Assignees</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          {(search || projectId || moduleId || priority || assigneeId) && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => { setSearch(''); setProjectId(''); setModuleId(''); setPriority(''); setAssigneeId(''); }}
            >
              <RotateCcw size={14} /> Clear
            </button>
          )}
        </div>
      </div>

      {loading && issues.length === 0 ? (
        <div className="card"><LoadingRows rows={6} /></div>
      ) : error ? (
        <div className="card"><ErrorState message={error} onRetry={loadIssues} /></div>
      ) : (
        <div className="board-columns">
          {BOARD_COLUMNS.map((col) => {
            const colIssues = col === 'Open'
              ? issues.filter((i) => i.status === 'Open' || i.status === 'Reopened')
              : issues.filter((i) => i.status === col);
            return (
              <div
                key={col}
                className={`board-col ${overCol === col ? 'drag-over' : ''}`}
                onDragOver={(e) => {
                  if (!editable) return;
                  e.preventDefault();
                  setOverCol(col);
                }}
                onDragLeave={() => {
                  if (overCol === col) setOverCol('');
                }}
                onDrop={() => handleDrop(col)}
              >
                <div className="board-col-header">
                  <div className="board-col-title">
                    <span className="status-dot" style={{ background: COLUMN_DOT[col], width: 8, height: 8 }} />
                    <span>{col}</span>
                    <span className="board-count">{colIssues.length}</span>
                  </div>
                  {editable && (
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 26, height: 26 }}
                      title={`Add issue to ${col}`}
                      onClick={() => openCreateIssue({ status: col })}
                    >
                      <Plus size={14} />
                    </button>
                  )}
                </div>

                {colIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="board-card"
                    draggable={editable}
                    onDragStart={() => setDragId(issue.id)}
                    onDragEnd={() => { setDragId(null); setOverCol(''); }}
                    onClick={() => navigate(`/issues/${issue.issueKey}`)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span className="mono" style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--primary)' }}>
                        {issue.issueKey}
                      </span>
                      <span className="inline-meta">
                        {issue.module ? (
                          <span className="mono" style={{ color: issue.module.color || 'var(--text-secondary)', fontWeight: 600 }}>
                            {issue.module.moduleKey}
                          </span>
                        ) : issue.issueType}
                      </span>
                    </div>
                    <div className="board-card-title">{issue.title}</div>
                    {issue.labels?.length > 0 && (
                      <div className="inline-meta" style={{ fontSize: 11.5 }}>
                        {issue.labels.slice(0, 2).join(' · ')}
                      </div>
                    )}
                    <div className="board-card-footer">
                      <PriorityBadge value={issue.priority} />
                      {issue.assignee ? (
                        <Avatar user={issue.assignee} size={24} />
                      ) : (
                        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Unassigned</span>
                      )}
                    </div>
                  </div>
                ))}

                {colIssues.length === 0 && (
                  <div style={{ padding: '24px 8px', textAlign: 'center', fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Drop issues here
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
