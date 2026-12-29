import { useEffect, useState } from 'react';
import { Paperclip, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import {
  formatBytes,
  ISSUE_PRIORITIES,
  ISSUE_SEVERITIES,
  ISSUE_STATUSES,
  ISSUE_TYPES,
} from '../utils/formatters.js';
import { Modal } from './Modal.jsx';

export function IssueModal({ open, onClose, initialIssue = null, defaults = null, onSaved }) {
  const { projects, modules, users, labels: availableLabels, sprints, activeProjectId, activeModuleId, bumpData } = useWorkspace();
  const { showToast } = useToast();
  const isEdit = Boolean(initialIssue?.id);

  const [form, setForm] = useState({
    title: '',
    description: '',
    projectId: '',
    moduleId: '',
    sprintId: '',
    issueType: 'Bug',
    priority: 'Medium',
    severity: 'Major',
    status: 'Open',
    assigneeId: '',
    dueDate: '',
    environment: 'Production',
    affectedVersion: '',
    fixedVersion: '',
    stepsToReproduce: '',
    expectedResult: '',
    actualResult: '',
    storyPoints: 3,
    labels: [],
    attachments: [],
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (initialIssue) {
      setForm({
        title: initialIssue.title || '',
        description: initialIssue.description || '',
        projectId: String(initialIssue.projectId || ''),
        moduleId: initialIssue.moduleId ? String(initialIssue.moduleId) : '',
        sprintId: initialIssue.sprintId ? String(initialIssue.sprintId) : '',
        issueType: initialIssue.issueType || 'Bug',
        priority: initialIssue.priority || 'Medium',
        severity: initialIssue.severity || 'Major',
        status: initialIssue.status || 'Open',
        assigneeId: initialIssue.assigneeId ? String(initialIssue.assigneeId) : '',
        dueDate: initialIssue.dueDate || '',
        environment: initialIssue.environment || '',
        affectedVersion: initialIssue.affectedVersion || '',
        fixedVersion: initialIssue.fixedVersion || '',
        stepsToReproduce: initialIssue.stepsToReproduce || '',
        expectedResult: initialIssue.expectedResult || '',
        actualResult: initialIssue.actualResult || '',
        storyPoints: initialIssue.storyPoints || 3,
        labels: initialIssue.labels || [],
        attachments: initialIssue.attachments || [],
      });
    } else {
      const defaultProject = defaults?.projectId || activeProjectId || (projects[0] ? String(projects[0].id) : '');
      const defaultModule = defaults?.moduleId ? String(defaults.moduleId) : (activeModuleId ? String(activeModuleId) : '');
      setForm({
        title: '',
        description: '',
        projectId: String(defaultProject),
        moduleId: defaultModule,
        sprintId: defaults?.sprintId ? String(defaults.sprintId) : '',
        issueType: defaults?.issueType || 'Bug',
        priority: defaults?.priority || 'Medium',
        severity: defaults?.severity || 'Major',
        status: defaults?.status || 'Open',
        assigneeId: defaults?.assigneeId ? String(defaults.assigneeId) : '',
        dueDate: '',
        environment: 'Production',
        affectedVersion: '',
        fixedVersion: '',
        stepsToReproduce: '',
        expectedResult: '',
        actualResult: '',
        storyPoints: 3,
        labels: [],
        attachments: [],
      });
    }
  }, [open, initialIssue, defaults, activeProjectId, activeModuleId, projects]);

  const setField = (key, value) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'projectId') {
        const stillValid = modules.some((m) => String(m.id) === String(prev.moduleId) && String(m.projectId) === String(value));
        if (!stillValid) next.moduleId = '';
      }
      return next;
    });
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const projectModules = modules.filter((m) => String(m.projectId) === String(form.projectId));

  const toggleLabel = (name) => {
    setForm((prev) => ({
      ...prev,
      labels: prev.labels.includes(name)
        ? prev.labels.filter((l) => l !== name)
        : [...prev.labels, name],
    }));
  };

  const handleFileAdd = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const mapped = files.map((f) => ({
      fileName: f.name,
      fileSize: f.size,
      mimeType: f.type || 'application/octet-stream',
    }));
    setForm((prev) => ({ ...prev, attachments: [...prev.attachments, ...mapped] }));
    e.target.value = '';
  };

  const validate = () => {
    const next = {};
    if (form.title.trim().length < 3) next.title = 'Enter a descriptive title (at least 3 characters).';
    if (form.description.trim().length < 5) next.description = 'Provide a brief description of the issue.';
    if (!form.projectId) next.projectId = 'Select a project.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        ...form,
        projectId: Number(form.projectId),
        moduleId: form.moduleId ? Number(form.moduleId) : null,
        sprintId: form.sprintId ? Number(form.sprintId) : null,
        assigneeId: form.assigneeId ? Number(form.assigneeId) : null,
        storyPoints: Number(form.storyPoints) || 3,
        dueDate: form.dueDate || null,
      };
      const res = isEdit
        ? await api.issues.update(initialIssue.id, payload)
        : await api.issues.create(payload);

      showToast(isEdit ? `${res.issue.issueKey} updated successfully.` : `Created ${res.issue.issueKey}.`);
      bumpData();
      onSaved?.(res.issue);
      onClose?.();
    } catch (err) {
      showToast(err.message || 'Unable to save issue.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${initialIssue.issueKey}` : 'Report an Issue'}
      subtitle="Capture reproduction details, severity, and ownership so your team can triage quickly."
      size="lg"
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="issue-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Issue'}
          </button>
        </>
      )}
    >
      <form id="issue-form" onSubmit={handleSubmit} className="form-grid">
        <div className="form-group full">
          <label className="form-label" htmlFor="issue-title">Title *</label>
          <input
            id="issue-title"
            className="form-input"
            value={form.title}
            onChange={(e) => setField('title', e.target.value)}
            placeholder="e.g., Payment webhook times out after concurrent retries"
          />
          {errors.title && <span className="form-error">{errors.title}</span>}
        </div>

        <div className="form-group full">
          <label className="form-label" htmlFor="issue-desc">Description *</label>
          <textarea
            id="issue-desc"
            className="form-textarea"
            value={form.description}
            onChange={(e) => setField('description', e.target.value)}
            placeholder="Describe what happened, who is impacted, and any error codes observed..."
          />
          {errors.description && <span className="form-error">{errors.description}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-project">Project *</label>
          <select
            id="issue-project"
            className="form-select"
            value={form.projectId}
            onChange={(e) => setField('projectId', e.target.value)}
          >
            <option value="">Select project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.projectKey})</option>
            ))}
          </select>
          {errors.projectId && <span className="form-error">{errors.projectId}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-module">Module</label>
          <select
            id="issue-module"
            className="form-select"
            value={form.moduleId}
            disabled={!form.projectId}
            onChange={(e) => setField('moduleId', e.target.value)}
          >
            <option value="">{form.projectId ? 'No module (project-level)' : 'Select a project first'}</option>
            {projectModules.map((m) => (
              <option key={m.id} value={m.id}>{m.moduleKey} — {m.name}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-type">Issue Type</label>
          <select
            id="issue-type"
            className="form-select"
            value={form.issueType}
            onChange={(e) => setField('issueType', e.target.value)}
          >
            {ISSUE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-priority">Priority</label>
          <select
            id="issue-priority"
            className="form-select"
            value={form.priority}
            onChange={(e) => setField('priority', e.target.value)}
          >
            {ISSUE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-severity">Severity</label>
          <select
            id="issue-severity"
            className="form-select"
            value={form.severity}
            onChange={(e) => setField('severity', e.target.value)}
          >
            {ISSUE_SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-status">Status</label>
          <select
            id="issue-status"
            className="form-select"
            value={form.status}
            onChange={(e) => setField('status', e.target.value)}
          >
            {ISSUE_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-assignee">Assignee</label>
          <select
            id="issue-assignee"
            className="form-select"
            value={form.assigneeId}
            onChange={(e) => setField('assigneeId', e.target.value)}
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name} — {u.role}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-sprint">Sprint</label>
          <select
            id="issue-sprint"
            className="form-select"
            value={form.sprintId}
            onChange={(e) => setField('sprintId', e.target.value)}
          >
            <option value="">Backlog (Unscheduled)</option>
            {sprints.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.status})</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-due">Due Date</label>
          <input
            id="issue-due"
            type="date"
            className="form-input"
            value={form.dueDate}
            onChange={(e) => setField('dueDate', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-env">Environment</label>
          <input
            id="issue-env"
            className="form-input"
            value={form.environment}
            onChange={(e) => setField('environment', e.target.value)}
            placeholder="Production, Staging, iOS Safari 18..."
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-aff">Affected Version</label>
          <input
            id="issue-aff"
            className="form-input"
            value={form.affectedVersion}
            onChange={(e) => setField('affectedVersion', e.target.value)}
            placeholder="e.g., v3.1.0"
          />
        </div>

        <div className="form-group full">
          <label className="form-label" htmlFor="issue-steps">Steps to Reproduce</label>
          <textarea
            id="issue-steps"
            className="form-textarea"
            value={form.stepsToReproduce}
            onChange={(e) => setField('stepsToReproduce', e.target.value)}
            placeholder={'1. Open checkout page\n2. Submit form twice rapidly\n3. Observe duplicate entry'}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-expected">Expected Result</label>
          <textarea
            id="issue-expected"
            className="form-textarea"
            style={{ minHeight: 70 }}
            value={form.expectedResult}
            onChange={(e) => setField('expectedResult', e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="issue-actual">Actual Result</label>
          <textarea
            id="issue-actual"
            className="form-textarea"
            style={{ minHeight: 70 }}
            value={form.actualResult}
            onChange={(e) => setField('actualResult', e.target.value)}
          />
        </div>

        <div className="form-group full">
          <span className="form-label">Labels</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {availableLabels.map((l) => {
              const active = form.labels.includes(l.name);
              return (
                <button
                  key={l.id}
                  type="button"
                  className={`label-chip-btn ${active ? 'selected' : ''}`}
                  onClick={() => toggleLabel(l.name)}
                >
                  {l.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-group full">
          <span className="form-label">Attachments (optional metadata)</span>
          <label className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
            <Paperclip size={14} /> Attach Files
            <input type="file" multiple onChange={handleFileAdd} style={{ display: 'none' }} />
          </label>
          {form.attachments.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
              {form.attachments.map((att, idx) => (
                <div key={`${att.fileName}-${idx}`} className="attachment-item">
                  <span>{att.fileName} <span style={{ color: 'var(--text-muted)' }}>({formatBytes(att.fileSize)})</span></span>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 26, height: 26 }}
                    onClick={() => setField('attachments', form.attachments.filter((_, i) => i !== idx))}
                    aria-label="Remove attachment"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}
