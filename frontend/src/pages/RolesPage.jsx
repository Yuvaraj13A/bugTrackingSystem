import { useEffect, useState } from 'react';
import { Pencil, Plus, Shield, Trash2, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { Modal } from '../components/Modal.jsx';

const SYSTEM_ROLES = ['SuperAdmin', 'Admin', 'Project Manager', 'Developer', 'Tester'];

export function RolesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewing, setViewing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({ name: '', description: '' });

  const canManageRoles = user?.role === 'SuperAdmin' || user?.role === 'Admin';

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.roles.list();
      setRoles(res.roles || []);
    } catch (err) {
      setError(err.message || 'Failed to load roles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canManageRoles) load();
  }, [canManageRoles]);

  const openCreate = () => {
    setEditing(null);
    setErrorMsg('');
    setForm({ name: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (role) => {
    setEditing(role);
    setErrorMsg('');
    setForm({ name: role.name, description: role.description || '' });
    setModalOpen(true);
  };

  const openView = (role) => setViewing(role);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!form.name.trim()) {
      setErrorMsg('Role name is required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.roles.update(editing.id, { name: form.name, description: form.description });
        showToast(`Updated role ${form.name}.`);
      } else {
        await api.roles.create({ name: form.name, description: form.description });
        showToast(`Created role ${form.name}.`);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      await api.roles.remove(confirmTarget.id);
      showToast(`Deleted role ${confirmTarget.name}.`);
      setConfirmTarget(null);
      await load();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete role.');
      setConfirmTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Roles</h1>
          <p className="page-desc">
            Manage the role catalog. Admin and SuperAdmin can create, edit, view, and delete roles.
          </p>
        </div>
        {canManageRoles && (
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
            <Plus size={15} /> Create Role
          </button>
        )}
      </div>

      {!canManageRoles ? (
        <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
          You need the Admin or SuperAdmin role to manage roles.
        </div>
      ) : (
        <>
          {error && <div className="form-error" style={{ marginBottom: 14 }}>{error}</div>}

          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Role</th>
                    <th>Description</th>
                    <th>Type</th>
                    <th style={{ width: 140, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {roles.length === 0 && !loading ? (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                        No roles yet.
                      </td>
                    </tr>
                  ) : (
                    roles.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Shield size={16} color="var(--primary)" />
                            <span style={{ fontWeight: 600 }}>{r.name}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {r.description || <span style={{ opacity: 0.5 }}>No description</span>}
                        </td>
                        <td>
                          {r.systemRole ? (
                            <span className="status-label"><span className="status-dot" aria-hidden="true" />Built-in</span>
                          ) : (
                            <span className="status-label"><span className="status-dot" aria-hidden="true" />Custom</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            className="icon-btn"
                            title="View role"
                            onClick={() => openView(r)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Edit role"
                            onClick={() => openEdit(r)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn"
                            title="Delete role"
                            disabled={r.systemRole}
                            onClick={() => setConfirmTarget(r)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title={editing ? `Edit ${editing.name}` : 'Create Role'}
            subtitle={editing ? 'Built-in roles cannot be renamed.' : 'Add a new role to the catalog.'}
            footer={(
              <>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" form="role-form" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Role'}
                </button>
              </>
            )}
          >
            <form id="role-form" onSubmit={handleSubmit} className="form-grid">
              <div className="form-group full">
                <label className="form-label" htmlFor="role-name">Role Name *</label>
                <input
                  id="role-name"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. QA Lead"
                  maxLength={60}
                  disabled={editing && editing.systemRole}
                  required
                />
                {editing?.systemRole && (
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    Built-in roles cannot be renamed.
                  </p>
                )}
              </div>
              <div className="form-group full">
                <label className="form-label" htmlFor="role-desc">Description</label>
                <textarea
                  id="role-desc"
                  className="form-input"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Optional description for this role"
                  maxLength={255}
                />
              </div>
              {errorMsg && <div className="form-group full form-error">{errorMsg}</div>}
            </form>
          </Modal>

          <Modal
            open={Boolean(viewing)}
            onClose={() => setViewing(null)}
            title={viewing?.name || 'Role'}
            subtitle="Role details"
          >
            {viewing && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Name</div>
                  <div style={{ fontWeight: 600 }}>{viewing.name}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Description</div>
                  <div>{viewing.description || <span style={{ opacity: 0.5 }}>No description</span>}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Type</div>
                  <div>{viewing.systemRole ? 'Built-in' : 'Custom'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>ID</div>
                  <div className="mono">{viewing.id}</div>
                </div>
              </div>
            )}
          </Modal>

          <Modal
            open={Boolean(confirmTarget)}
            onClose={() => setConfirmTarget(null)}
            title="Delete Role"
            subtitle={`This will permanently remove "${confirmTarget?.name}". Users assigned to this role will need a new role before they can continue.`}
            footer={(
              <>
                <button type="button" className="btn btn-secondary" onClick={() => setConfirmTarget(null)} disabled={deleting}>
                  Cancel
                </button>
                <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </>
            )}
          >
            <p style={{ color: 'var(--text-secondary)' }}>
              Are you sure you want to delete the role <strong>{confirmTarget?.name}</strong>? This action cannot be undone.
            </p>
          </Modal>
        </>
      )}
    </div>
  );
}
