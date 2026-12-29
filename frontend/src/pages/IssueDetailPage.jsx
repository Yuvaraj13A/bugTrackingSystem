import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  MessageSquare,
  Paperclip,
  Send,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import {
  canEditIssues,
  canManageProjects,
  formatBytes,
  formatDate,
  formatDateTime,
  formatRelativeTime,
  ISSUE_PRIORITIES,
  ISSUE_SEVERITIES,
  ISSUE_STATUSES,
} from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { PriorityBadge, SeverityBadge, StatusBadge } from '../components/Badge.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { IssueModal } from '../components/IssueModal.jsx';
import { ErrorState, LoadingRows } from '../components/StateViews.jsx';

export function IssueDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { modules, users, labels: allLabels, sprints, bumpData } = useWorkspace();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingCommentText, setEditingCommentText] = useState('');
  const [commentToDelete, setCommentToDelete] = useState(null);

  const loadIssue = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.issues.get(id);
      setIssue(res.issue);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIssue();
  }, [loadIssue]);

  const inlineUpdate = async (patch, message = 'Issue updated.') => {
    try {
      const res = await api.issues.update(issue.id, patch);
      setIssue(res.issue);
      bumpData();
      showToast(message);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleLabel = (name) => {
    if (!canEditIssues(user?.role)) return;
    const current = issue.labels || [];
    const next = current.includes(name) ? current.filter((l) => l !== name) : [...current, name];
    inlineUpdate({ labels: next }, 'Labels updated.');
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      await api.issues.addComment(issue.id, commentText.trim());
      setCommentText('');
      await loadIssue();
      bumpData();
      showToast('Comment posted.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleSaveCommentEdit = async (commentId) => {
    if (!editingCommentText.trim()) return;
    try {
      await api.issues.editComment(issue.id, commentId, editingCommentText.trim());
      setEditingCommentId(null);
      setEditingCommentText('');
      await loadIssue();
      showToast('Comment updated.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteComment = async () => {
    if (!commentToDelete) return;
    try {
      await api.issues.deleteComment(issue.id, commentToDelete.id);
      setCommentToDelete(null);
      await loadIssue();
      showToast('Comment deleted.');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteIssue = async () => {
    setDeleting(true);
    try {
      await api.issues.remove(issue.id);
      showToast(`${issue.issueKey} deleted.`);
      bumpData();
      navigate('/issues');
    } catch (err) {
      showToast(err.message, 'error');
      setDeleting(false);
    }
  };

  if (loading && !issue) {
    return <div className="card"><LoadingRows rows={10} /></div>;
  }

  if (error || !issue) {
    return <div className="card"><ErrorState message={error || 'Issue not found.'} onRetry={loadIssue} /></div>;
  }

  const editable = canEditIssues(user?.role);

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Link to="/issues" className="inline-meta" style={{ color: 'var(--primary)', fontWeight: 500 }}>
            <ArrowLeft size={14} /> Back to Issues
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span className="mono" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--primary)' }}>
              {issue.issueKey}
            </span>
            <StatusBadge value={issue.status} />
            <PriorityBadge value={issue.priority} />
            <SeverityBadge value={issue.severity} />
          </div>
          <h1 className="page-title" style={{ fontSize: 21 }}>{issue.title}</h1>
        </div>
        <div className="page-actions">
          {editable && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditOpen(true)}>
              <Edit3 size={14} /> Edit Details
            </button>
          )}
          {canManageProjects(user?.role) && (
            <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => setDeleteOpen(true)}>
              <Trash2 size={14} /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="issue-detail-grid">
        {/* Left Main Content */}
        <div className="card">
          <div className="issue-section">
            <div className="issue-section-title">Description</div>
            <p className="issue-prose">{issue.description}</p>
          </div>

          {(issue.stepsToReproduce || issue.expectedResult || issue.actualResult) && (
            <div className="issue-section">
              <div className="issue-section-title">Reproduction Details</div>
              {issue.stepsToReproduce && (
                <div style={{ marginBottom: 14 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Steps to Reproduce</div>
                  <p className="issue-prose" style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>{issue.stepsToReproduce}</p>
                </div>
              )}
              <div className="form-grid">
                {issue.expectedResult && (
                  <div style={{ padding: 12, borderRadius: 'var(--radius-md)', background: 'var(--success-soft)' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--success)', marginBottom: 4 }}>Expected Result</div>
                    <p style={{ fontSize: 13, lineHeight: 1.5 }}>{issue.expectedResult}</p>
                  </div>
                )}
                {issue.actualResult && (
                  <div style={{ padding: 12, borderRadius: 'var(--radius-md)', background: 'var(--danger-soft)' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--danger)', marginBottom: 4 }}>Actual Result</div>
                    <p style={{ fontSize: 13, lineHeight: 1.5 }}>{issue.actualResult}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {issue.attachments?.length > 0 && (
            <div className="issue-section">
              <div className="issue-section-title">Attachments ({issue.attachments.length})</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {issue.attachments.map((att) => (
                  <div key={att.id} className="attachment-item">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Paperclip size={14} color="var(--text-muted)" />
                      {att.fileName}
                    </span>
                    <span className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {formatBytes(att.fileSize)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Comments */}
          <div className="issue-section">
            <div className="issue-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <MessageSquare size={14} /> Comments ({issue.comments?.length || 0})
            </div>

            <div>
              {(issue.comments || []).map((c) => {
                const isOwner = c.authorId === user?.id || user?.role === 'Admin';
                const isEditing = editingCommentId === c.id;
                return (
                  <div key={c.id} className="comment-card">
                    <Avatar user={c.author} size={32} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                        <div className="inline-meta">
                          <strong style={{ color: 'var(--text-primary)', fontSize: 13 }}>{c.author?.name}</strong>
                          <span>·</span>
                          <span>{formatRelativeTime(c.createdAt)}</span>
                        </div>
                        {isOwner && editable && !isEditing && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ height: 24, padding: '0 6px', fontSize: 12 }}
                              onClick={() => { setEditingCommentId(c.id); setEditingCommentText(c.body); }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ height: 24, padding: '0 6px', fontSize: 12, color: 'var(--danger)' }}
                              onClick={() => setCommentToDelete(c)}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                      {isEditing ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                          <textarea
                            className="form-textarea"
                            style={{ minHeight: 72 }}
                            value={editingCommentText}
                            onChange={(e) => setEditingCommentText(e.target.value)}
                          />
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveCommentEdit(c.id)}>Save</button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingCommentId(null)}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <p className="issue-prose" style={{ fontSize: 13.5 }}>{c.body}</p>
                      )}
                    </div>
                  </div>
                );
              })}
              {(!issue.comments || issue.comments.length === 0) && (
                <p style={{ fontSize: 13, color: 'var(--text-muted)', padding: '8px 0 14px' }}>
                  No comments yet. Share reproduction notes or status updates below.
                </p>
              )}
            </div>

            {editable && (
              <form onSubmit={handleAddComment} style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <textarea
                  className="form-textarea"
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={postingComment || !commentText.trim()}>
                    <Send size={14} /> {postingComment ? 'Posting...' : 'Post Comment'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="issue-section">
            <div className="issue-section-title">Activity Timeline</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(issue.activities || []).map((act) => (
                <div key={act.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                  <Avatar user={act.actor} size={24} />
                  <span style={{ flex: 1 }}>
                    <strong>{act.actor?.name}</strong> <span style={{ color: 'var(--text-secondary)' }}>{act.summary}</span>
                  </span>
                  <span className="inline-meta">{formatRelativeTime(act.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Metadata Sidebar */}
        <aside className="card card-pad">
          <div className="issue-meta-list">
            <div className="issue-meta-row">
              <label className="issue-meta-label" htmlFor="detail-status">Status</label>
              <select
                id="detail-status"
                className="form-select"
                disabled={!editable}
                value={issue.status}
                onChange={(e) => inlineUpdate({ status: e.target.value }, `Status changed to ${e.target.value}.`)}
              >
                {ISSUE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="issue-meta-row">
              <label className="issue-meta-label" htmlFor="detail-priority">Priority</label>
              <select
                id="detail-priority"
                className="form-select"
                disabled={!editable}
                value={issue.priority}
                onChange={(e) => inlineUpdate({ priority: e.target.value }, `Priority changed to ${e.target.value}.`)}
              >
                {ISSUE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>

            <div className="issue-meta-row">
              <label className="issue-meta-label" htmlFor="detail-severity">Severity</label>
              <select
                id="detail-severity"
                className="form-select"
                disabled={!editable}
                value={issue.severity}
                onChange={(e) => inlineUpdate({ severity: e.target.value }, `Severity changed to ${e.target.value}.`)}
              >
                {ISSUE_SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="issue-meta-row">
              <label className="issue-meta-label" htmlFor="detail-assignee">Assignee</label>
              <select
                id="detail-assignee"
                className="form-select"
                disabled={!editable}
                value={issue.assigneeId || ''}
                onChange={(e) => inlineUpdate({ assigneeId: e.target.value ? Number(e.target.value) : null }, 'Assignee updated.')}
              >
                <option value="">Unassigned</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>

            <div className="issue-meta-row">
              <label className="issue-meta-label" htmlFor="detail-module">Module</label>
              <select
                id="detail-module"
                className="form-select"
                disabled={!editable}
                value={issue.moduleId || ''}
                onChange={(e) => inlineUpdate({ moduleId: e.target.value ? Number(e.target.value) : null }, 'Module assignment updated.')}
              >
                <option value="">No module</option>
                {modules
                  .filter((m) => String(m.projectId) === String(issue.projectId))
                  .map((m) => (
                    <option key={m.id} value={m.id}>{m.moduleKey} — {m.name}</option>
                  ))}
              </select>
            </div>

            <div className="issue-meta-row">
              <label className="issue-meta-label" htmlFor="detail-sprint">Sprint</label>
              <select
                id="detail-sprint"
                className="form-select"
                disabled={!editable}
                value={issue.sprintId || ''}
                onChange={(e) => inlineUpdate({ sprintId: e.target.value ? Number(e.target.value) : null }, 'Sprint assignment updated.')}
              >
                <option value="">Backlog</option>
                {sprints.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>

            <div className="issue-meta-row">
              <label className="issue-meta-label" htmlFor="detail-due">Due Date</label>
              <input
                id="detail-due"
                type="date"
                className="form-input"
                disabled={!editable}
                value={issue.dueDate || ''}
                onChange={(e) => inlineUpdate({ dueDate: e.target.value || null }, 'Due date updated.')}
              />
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div className="issue-meta-row">
                <span className="issue-meta-label">Project</span>
                <Link to={`/projects/${issue.projectId}`} style={{ fontWeight: 500, color: 'var(--primary)' }}>
                  {issue.project?.name} ({issue.project?.projectKey})
                </Link>
              </div>
              {issue.module && (
                <div className="issue-meta-row">
                  <span className="issue-meta-label">Module</span>
                  <Link to={`/modules/${issue.module.id}`} style={{ fontWeight: 500, color: issue.module.color || 'var(--primary)' }}>
                    {issue.module.name} ({issue.module.moduleKey})
                  </Link>
                </div>
              )}
              <div className="issue-meta-row">
                <span className="issue-meta-label">Reporter</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Avatar user={issue.reporter} size={24} />
                  <span>{issue.reporter?.name || 'Unknown'}</span>
                </div>
              </div>
              <div className="issue-meta-row">
                <span className="issue-meta-label">Environment & Version</span>
                <span className="inline-meta" style={{ color: 'var(--text-primary)' }}>
                  {issue.environment || '—'} · {issue.affectedVersion || 'Unversioned'}
                  {issue.fixedVersion ? ` → ${issue.fixedVersion}` : ''}
                </span>
              </div>
              <div className="issue-meta-row">
                <span className="issue-meta-label">Created</span>
                <span className="tabular" style={{ fontSize: 12.5 }}>{formatDateTime(issue.createdAt)}</span>
              </div>
              <div className="issue-meta-row">
                <span className="issue-meta-label">Updated</span>
                <span className="tabular" style={{ fontSize: 12.5 }}>{formatDateTime(issue.updatedAt)}</span>
              </div>
              <div className="issue-meta-row">
                <span className="issue-meta-label">Due</span>
                <span className="tabular" style={{ fontSize: 12.5 }}>{formatDate(issue.dueDate)}</span>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
              <div className="issue-meta-label" style={{ marginBottom: 8 }}>Labels</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {allLabels.map((l) => {
                  const selected = (issue.labels || []).includes(l.name);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      disabled={!editable}
                      className={`label-chip-btn ${selected ? 'selected' : ''}`}
                      onClick={() => toggleLabel(l.name)}
                    >
                      {l.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </aside>
      </div>

      <IssueModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        initialIssue={issue}
        onSaved={(updated) => setIssue(updated)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete ${issue.issueKey}?`}
        message="This will permanently remove the issue along with its comments and activity history. This action cannot be undone."
        confirmLabel="Delete Issue"
        busy={deleting}
        onConfirm={handleDeleteIssue}
        onCancel={() => setDeleteOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(commentToDelete)}
        title="Delete comment?"
        message="Remove this comment permanently from the issue thread?"
        confirmLabel="Delete Comment"
        onConfirm={handleDeleteComment}
        onCancel={() => setCommentToDelete(null)}
      />
    </div>
  );
}
