import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpDown,
  Columns3,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { api } from '../services/api.js';
import {
  canEditIssues,
  formatDate,
  ISSUE_PRIORITIES,
  ISSUE_SEVERITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
} from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { PriorityBadge, SeverityBadge, StatusBadge } from '../components/Badge.jsx';
import { EmptyState, ErrorState, LoadingRows } from '../components/StateViews.jsx';

const COLUMN_DEFS = [
  { key: 'project', label: 'Project' },
  { key: 'module', label: 'Module' },
  { key: 'type', label: 'Type' },
  { key: 'priority', label: 'Priority' },
  { key: 'severity', label: 'Severity' },
  { key: 'status', label: 'Status' },
  { key: 'assignee', label: 'Assignee' },
  { key: 'dueDate', label: 'Due Date' },
];

export function IssuesListPage({ myOnly = false }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { projects, modules, users, activeProjectId, activeModuleId, dataVersion, bumpData, openCreateIssue } = useWorkspace();

  const [issues, setIssues] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 200);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [severity, setSeverity] = useState('');
  const [issueType, setIssueType] = useState('');
  const [projectId, setProjectId] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(1);
  const limit = 12;

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkAssignee, setBulkAssignee] = useState('');
  const [bulkModule, setBulkModule] = useState('');
  const [showColumnsMenu, setShowColumnsMenu] = useState(false);
  const [visibleCols, setVisibleCols] = useState({
    project: true,
    module: true,
    type: true,
    priority: true,
    severity: true,
    status: true,
    assignee: true,
    dueDate: true,
  });

  const effectiveProjectId = projectId || activeProjectId;
  const effectiveModuleId = moduleId || activeModuleId;
  const effectiveAssignee = myOnly ? String(user?.id || '') : assigneeId;
  const scopedModules = effectiveProjectId
    ? modules.filter((m) => String(m.projectId) === String(effectiveProjectId))
    : modules;

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.issues.list({
        search: debouncedSearch,
        status,
        priority,
        severity,
        issueType,
        projectId: effectiveProjectId,
        moduleId: effectiveModuleId,
        assigneeId: effectiveAssignee,
        dateFrom,
        sortBy,
        sortDir,
        page,
        limit,
      });
      setIssues(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, priority, severity, issueType, effectiveProjectId, effectiveModuleId, effectiveAssignee, dateFrom, sortBy, sortDir, page]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues, dataVersion]);

  useEffect(() => {
    setPage(1);
    setSelectedIds([]);
  }, [debouncedSearch, status, priority, severity, issueType, effectiveProjectId, effectiveModuleId, effectiveAssignee, dateFrom, myOnly]);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStatus('');
    setPriority('');
    setSeverity('');
    setIssueType('');
    setProjectId('');
    setModuleId('');
    setAssigneeId('');
    setDateFrom('');
  };

  const hasFilters = Boolean(search || status || priority || severity || issueType || projectId || moduleId || assigneeId || dateFrom);

  const toggleSelectAll = () => {
    if (selectedIds.length === issues.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(issues.map((i) => i.id));
    }
  };

  const toggleRow = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const applyBulkUpdate = async () => {
    if (!selectedIds.length) return;
    if (!bulkStatus && !bulkAssignee && !bulkModule) {
      showToast('Select a status, assignee, or module to apply.', 'info');
      return;
    }
    try {
      const payload = { ids: selectedIds };
      if (bulkStatus) payload.status = bulkStatus;
      if (bulkAssignee) payload.assigneeId = bulkAssignee === 'unassigned' ? null : Number(bulkAssignee);
      if (bulkModule) payload.moduleId = bulkModule === 'unassigned' ? null : Number(bulkModule);
      await api.issues.bulk(payload);
      showToast(`Updated ${selectedIds.length} issue(s).`);
      setSelectedIds([]);
      setBulkStatus('');
      setBulkAssignee('');
      setBulkModule('');
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{myOnly ? 'My Issues' : 'All Issues'}</h1>
          <p className="page-desc">
            {myOnly
              ? 'Issues assigned directly to you, prioritized for active sprint work.'
              : 'Search, filter, sort, and triage every issue across your organization.'}
          </p>
        </div>
        <div className="page-actions">
          <div className="dropdown-anchor">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowColumnsMenu((v) => !v)}
            >
              <Columns3 size={15} /> Columns
            </button>
            {showColumnsMenu && (
              <div className="dropdown-menu" style={{ padding: 10, minWidth: 190 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', padding: '2px 6px 8px' }}>
                  Visible Columns
                </div>
                {COLUMN_DEFS.map((col) => (
                  <label
                    key={col.key}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 6px', fontSize: 13, cursor: 'pointer' }}
                  >
                    <input
                      type="checkbox"
                      checked={visibleCols[col.key]}
                      onChange={() => setVisibleCols((prev) => ({ ...prev, [col.key]: !prev[col.key] }))}
                    />
                    {col.label}
                  </label>
                ))}
              </div>
            )}
          </div>
          {canEditIssues(user?.role) && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => openCreateIssue(myOnly ? { assigneeId: user?.id } : null)}
            >
              <Plus size={15} /> Create Issue
            </button>
          )}
        </div>
      </div>

      <div className="card">
        {/* Filter Toolbar */}
        <div className="toolbar">
          <div className="toolbar-group">
            <div className="search-inline">
              <Search size={15} />
              <input
                className="form-input"
                placeholder="Search ID, title, or label..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="filter-select" aria-label="Filter status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              {ISSUE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="filter-select" aria-label="Filter priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="">All Priorities</option>
              {ISSUE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <select className="filter-select" aria-label="Filter severity" value={severity} onChange={(e) => setSeverity(e.target.value)}>
              <option value="">All Severities</option>
              {ISSUE_SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className="filter-select" aria-label="Filter type" value={issueType} onChange={(e) => setIssueType(e.target.value)}>
              <option value="">All Types</option>
              {ISSUE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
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
                <option value="unassigned">No Module</option>
                {scopedModules.map((m) => (
                  <option key={m.id} value={m.id}>{m.moduleKey} — {m.name}</option>
                ))}
              </select>
            )}
            {!myOnly && (
              <select className="filter-select" aria-label="Filter assignee" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                <option value="">All Assignees</option>
                <option value="unassigned">Unassigned</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            )}
            <input
              type="date"
              className="filter-select"
              aria-label="Created after date"
              title="Created on or after"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              <RotateCcw size={14} /> Clear filters
            </button>
          )}
        </div>

        {/* Bulk Actions Bar */}
        {selectedIds.length > 0 && canEditIssues(user?.role) && (
          <div className="bulk-bar">
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--primary)' }}>
              {selectedIds.length} selected
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <select className="filter-select" value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)}>
                <option value="">Change status...</option>
                {ISSUE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <select className="filter-select" value={bulkAssignee} onChange={(e) => setBulkAssignee(e.target.value)}>
                <option value="">Assign to...</option>
                <option value="unassigned">Unassigned</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              <select className="filter-select" value={bulkModule} onChange={(e) => setBulkModule(e.target.value)}>
                <option value="">Move to module...</option>
                <option value="unassigned">No Module</option>
                {scopedModules.map((m) => <option key={m.id} value={m.id}>{m.moduleKey} — {m.name}</option>)}
              </select>
              <button type="button" className="btn btn-primary btn-sm" onClick={applyBulkUpdate}>
                Apply
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedIds([])}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <LoadingRows rows={8} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchIssues} />
        ) : issues.length === 0 ? (
          <EmptyState
            title="No issues match your filters"
            description="Try clearing a filter or create a new issue to track it here."
            actionLabel={hasFilters ? 'Clear Filters' : 'Create Issue'}
            onAction={hasFilters ? clearFilters : () => openCreateIssue()}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 38 }}>
                      <input
                        type="checkbox"
                        aria-label="Select all issues on page"
                        checked={issues.length > 0 && selectedIds.length === issues.length}
                        onChange={toggleSelectAll}
                      />
                    </th>
                    <th className="sortable" onClick={() => toggleSort('issueKey')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>ID <ArrowUpDown size={12} /></span>
                    </th>
                    <th className="sortable" onClick={() => toggleSort('title')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Title <ArrowUpDown size={12} /></span>
                    </th>
                    {visibleCols.project && <th>Project</th>}
                    {visibleCols.module && <th>Module</th>}
                    {visibleCols.type && <th>Type</th>}
                    {visibleCols.priority && (
                      <th className="sortable" onClick={() => toggleSort('priority')}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Priority <ArrowUpDown size={12} /></span>
                      </th>
                    )}
                    {visibleCols.severity && (
                      <th className="sortable" onClick={() => toggleSort('severity')}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Severity <ArrowUpDown size={12} /></span>
                      </th>
                    )}
                    {visibleCols.status && (
                      <th className="sortable" onClick={() => toggleSort('status')}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Status <ArrowUpDown size={12} /></span>
                      </th>
                    )}
                    {visibleCols.assignee && <th>Assignee</th>}
                    {visibleCols.dueDate && (
                      <th className="sortable" onClick={() => toggleSort('dueDate')}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>Due Date <ArrowUpDown size={12} /></span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {issues.map((issue) => (
                    <tr
                      key={issue.id}
                      className="clickable"
                      onClick={() => navigate(`/issues/${issue.issueKey}`)}
                    >
                      <td onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${issue.issueKey}`}
                          checked={selectedIds.includes(issue.id)}
                          onChange={() => toggleRow(issue.id)}
                        />
                      </td>
                      <td className="mono" style={{ fontWeight: 600, color: 'var(--primary)', whiteSpace: 'nowrap' }}>
                        {issue.issueKey}
                      </td>
                      <td style={{ minWidth: 220, maxWidth: 340 }}>
                        <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {issue.title}
                        </div>
                        {issue.labels?.length > 0 && (
                          <div className="inline-meta" style={{ marginTop: 2 }}>
                            {issue.labels.slice(0, 3).join(' · ')}
                          </div>
                        )}
                      </td>
                      {visibleCols.project && (
                        <td style={{ whiteSpace: 'nowrap', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                          {issue.project?.projectKey || '—'}
                        </td>
                      )}
                      {visibleCols.module && (
                        <td style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>
                          {issue.module ? (
                            <span
                              className="mono"
                              title={issue.module.name}
                              style={{ color: issue.module.color || 'var(--primary)', fontWeight: 600 }}
                            >
                              {issue.module.moduleKey}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>
                      )}
                      {visibleCols.type && (
                        <td style={{ whiteSpace: 'nowrap', fontSize: 12.5, color: 'var(--text-secondary)' }}>
                          {issue.issueType}
                        </td>
                      )}
                      {visibleCols.priority && <td><PriorityBadge value={issue.priority} /></td>}
                      {visibleCols.severity && <td><SeverityBadge value={issue.severity} /></td>}
                      {visibleCols.status && <td><StatusBadge value={issue.status} /></td>}
                      {visibleCols.assignee && (
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {issue.assignee ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                              <Avatar user={issue.assignee} size={24} />
                              <span style={{ fontSize: 13 }}>{issue.assignee.name}</span>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)', fontSize: 12.5 }}>Unassigned</span>
                          )}
                        </td>
                      )}
                      {visibleCols.dueDate && (
                        <td className="tabular" style={{ whiteSpace: 'nowrap', fontSize: 12.5, color: 'var(--text-muted)' }}>
                          {formatDate(issue.dueDate)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span className="tabular">
                Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total} issues
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                <span className="tabular" style={{ fontSize: 12.5, padding: '0 4px' }}>
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
