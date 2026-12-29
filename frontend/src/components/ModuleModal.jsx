import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import { PROJECT_STATUSES } from '../utils/formatters.js';
import { Modal } from './Modal.jsx';

const MODULE_COLORS = ['#556EE6', '#0F766E', '#4FACFE', '#7C3AED', '#D97706', '#DC2626'];

export function ModuleModal({ open, onClose, initialModule = null, defaultProjectId = '', onSaved }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { projects, users, activeProjectId, bumpData } = useWorkspace();
  const isEdit = Boolean(initialModule?.id);

  const [form, setForm] = useState({
    projectId: '',
    name: '',
    moduleKey: '',
    description: '',
    ownerId: '',
    memberIds: [],
    startDate: new Date().toISOString().slice(0, 10),
    targetDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    status: 'Active',
    color: '#556EE6',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialModule) {
      setForm({
        projectId: String(initialModule.projectId || ''),
        name: initialModule.name || '',
        moduleKey: initialModule.moduleKey || '',
        description: initialModule.description || '',
        ownerId: String(initialModule.ownerId || ''),
        memberIds: initialModule.memberIds || [],
        startDate: initialModule.startDate || new Date().toISOString().slice(0, 10),
        targetDate: initialModule.targetDate || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        status: initialModule.status || 'Active',
        color: initialModule.color || '#556EE6',
      });
    } else {
      const projId = defaultProjectId || activeProjectId || (projects[0] ? String(projects[0].id) : '');
      setForm({
        projectId: String(projId),
        name: '',
        moduleKey: '',
        description: '',
        ownerId: String(user?.id || ''),
        memberIds: user ? [user.id] : [],
        startDate: new Date().toISOString().slice(0, 10),
        targetDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        status: 'Active',
        color: '#556EE6',
      });
    }
  }, [open, initialModule, defaultProjectId, activeProjectId, projects, user]);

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
    if (!form.projectId) { setError('Please select a parent project.'); return; }
    if (form.name.trim().length < 2) { setError('Module name is required.'); return; }
    if (!/^[A-Za-z0-9]{2,10}$/.test(form.moduleKey.trim())) {
      setError('Module key must be 2–10 alphanumeric characters.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        projectId: Number(form.projectId),
        ownerId: Number(form.ownerId || user?.id),
        moduleKey: form.moduleKey.trim().toUpperCase(),
      };
      const res = isEdit
        ? await api.modules.update(initialModule.id, payload)
        : await api.modules.create(payload);
      showToast(isEdit ? `Updated module ${res.module.name}.` : `Created module ${res.module.name}.`);
      bumpData();
      onSaved?.(res.module);
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${initialModule.name}` : 'Create Module'}
      subtitle="Assign a dedicated owner and engineering members to track issues at the module level."
      footer={(
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" form="module-form" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Module'}
          </button>
        </>
      )}
    >
      <form id="module-form" onSubmit={handleSubmit} className="form-grid">
        <div className="form-group full">
          <label className="form-label" htmlFor="mod-project">Parent Project *</label>
          <select
            id="mod-project"
            className="form-select"
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
          >
            <option value="">Select project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.projectKey})</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="mod-name">Module Name *</label>
          <input
            id="mod-name"
            className="form-input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Checkout Flow"
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="mod-key">Module Key *</label>
          <input
            id="mod-key"
            className="form-input mono"
            maxLength={10}
            value={form.moduleKey}
            onChange={(e) => setForm({ ...form, moduleKey: e.target.value.toUpperCase() })}
            placeholder="CHK"
          />
        </div>
        <div className="form-group full">
          <label className="form-label" htmlFor="mod-desc">Description</label>
          <textarea
            id="mod-desc"
            className="form-textarea"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Scope, key components, and responsibilities for this module..."
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="mod-owner">Module Owner</label>
          <select
            id="mod-owner"
            className="form-select"
            value={form.ownerId}
            onChange={(e) => setForm({ ...form, ownerId: e.target.value })}
          >
            {users.map((u) => <option key={u.id} value={u.id}>{u.name} — {u.role}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="mod-status">Status</label>
          <select
            id="mod-status"
            className="form-select"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="mod-start">Start Date</label>
          <input
            id="mod-start"
            type="date"
            className="form-input"
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="mod-target">Target Date</label>
          <input
            id="mod-target"
            type="date"
            className="form-input"
            value={form.targetDate}
            onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
          />
        </div>
        <div className="form-group full">
          <span className="form-label">Color Accent</span>
          <div style={{ display: 'flex', gap: 10 }}>
            {MODULE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm({ ...form, color: c })}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: '50%',
                  background: c,
                  border: form.color === c ? '3px solid var(--text-primary)' : '2px solid transparent',
                  cursor: 'pointer',
                }}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>
        </div>
        <div className="form-group full">
          <span className="form-label">Module Members</span>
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
  );
}
