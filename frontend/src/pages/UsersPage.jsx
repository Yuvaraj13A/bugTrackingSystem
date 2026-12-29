import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, User as UserIcon, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { USER_ROLES } from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { RoleBadge, StatusBadge } from '../components/Badge.jsx';
import { Modal } from '../components/Modal.jsx';

const STATUSES = ['Active', 'Away', 'Invited', 'Inactive'];

export function UsersPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [viewing, setViewing] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'Developer',
    department: 'Engineering',
    title: '',
    status: 'Active',
  });

  const canManage = user?.role === 'SuperAdmin' || user?.role === 'Admin';

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.users.list();
      setUsers(res.users || []);
    } catch (err) {
      setError(err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter && u.role !== roleFilter) return false;
      if (!q) return true;
      return `${u.name} ${u.email} ${u.department || ''} ${u.title || ''} ${u.role}`.toLowerCase().includes(q);
    });
  }, [users, search, roleFilter]);

  const openCreate = () => {
    setEditing(null);
    setErrorMsg('');
    setForm({ name: '', email: '', role: 'Developer', department: 'Engineering', title: '', status: 'Active' });
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setErrorMsg('');
    setForm({
      name: u.name,
      email: u.email,
      role: u.role,
      department: u.department || 'Engineering',
      title: u.title || '',
      status: u.status || 'Active',
    });
    setModalOpen(true);
  };

  const openView = (u) => setViewing(u);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!form.name.trim() || !form.email.trim()) {
      setErrorMsg('Name and email are required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.users.update(editing.id, {
          name: form.name,
          email: form.email,
          role: form.role,
          department: form.department,
          title: form.title,
          status: form.status,
        });
        showToast(`Updated ${form.name}.`);
      } else {
        await api.users.invite({
          name: form.name,
          email: form.email,
          role: form.role,
          department: form.department,
          title: form.title,
          status: form.status,
        });
        showToast(`Created ${form.name}.`);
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
    try {
      await api.users.remove(confirmTarget.id);
      showToast(`Deleted ${confirmTarget.name}.`);
      setConfirmTarget(null);
      await load();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete user.');
      setConfirmTarget(null);
    }
  };

  const grouped = useMemo(() => {
    const map = new Map();
    filtered.forEach((u) => {
      if (!map.has(u.role)) map.set(u.role, []);
      map.get(u.role).push(u);
    });
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filtered]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="page-desc">
            Create, view, update, and delete users. Users are grouped by role (one role has many users).
          </p>
        </div>
        {canManage && (
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
            <Plus size={15} /> Create User
          </button>
        )}
      </div>

      {!canManage ? (
        <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
          You need the Admin or SuperAdmin role to manage users.
        </div>
      ) : (
        <>
          {error && <div className="form-error" style={{ marginBottom: 14 }}>{error}</div>}

          <div className="card" style={{ marginBottom: 18 }}>
            <div className="toolbar" style={{ borderBottom: 'none' }}>
              <div className="toolbar-group">
                <div className="search-inline">
                  <Search size={15} />
                  <input
                    className="form-input"
                    placeholder="Search users by name, email, role..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="filter-select"
                  aria-label="Filter by role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="">All Roles</option>
                  {USER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <span className="inline-meta tabular">{filtered.length} user(s)</span>
            </div>
          </div>

          {loading ? (
            <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>Loading users...</div>
          ) : grouped.length === 0 ? (
            <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
              No users found.
            </div>
          ) : (
            grouped.map(([role, members]) => (
              <div key={role} className="card" style={{ marginBottom: 18, padding: 0, overflow: 'hidden' }}>
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 16px', borderBottom: '1px solid var(--border)',
                  background: 'var(--bg-subtle, rgba(0,0,0,0.02))',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <RoleBadge value={role} />
                    <span className="inline-meta">{members.length} user(s)</span>
                  </div>
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Department / Title</th>
                        <th>Status</th>
                        <th style={{ width: 140, textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((u) => (
                        <tr key={u.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <Avatar user={u} size={32} />
                              <span style={{ fontWeight: 500 }}>{u.name}</span>
                            </div>
                          </td>
                          <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                          <td><RoleBadge value={u.role} /></td>
                          <td style={{ color: 'var(--text-secondary)' }}>
                            {u.department || '—'}{u.title ? ` · ${u.title}` : ''}
                          </td>
                          <td><StatusBadge value={u.status} /></td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button type="button" className="icon-btn" title="View user" onClick={() => openView(u)}>
                              <Eye size={14} />
                            </button>
                            <button type="button" className="icon-btn" title="Edit user" onClick={() => openEdit(u)}>
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Delete user"
                              onClick={() => setConfirmTarget(u)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}

          <Modal
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title={editing ? `Edit ${editing.name}` : 'Create User'}
            subtitle={editing ? 'Update this user\'s details and role.' : 'Add a new user to the workspace.'}
            footer={(
              <>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" form="user-form" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create User'}
                </button>
              </>
            )}
          >
            <form id="user-form" onSubmit={handleSubmit} className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="user-name">Full Name *</label>
                <input
                  id="user-name"
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Jordan Taylor"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user-email">Work Email *</label>
                <input
                  id="user-email"
                  type="email"
                  className="form-input"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="you@company.com"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user-role">Role</label>
                <select
                  id="user-role"
                  className="form-select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  {USER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user-status">Status</label>
                <select
                  id="user-status"
                  className="form-select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user-dept">Department</label>
                <input
                  id="user-dept"
                  className="form-input"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="Engineering"
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="user-title">Job Title</label>
                <input
                  id="user-title"
                  className="form-input"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Backend Engineer"
                />
              </div>
              {errorMsg && <div className="form-group full form-error">{errorMsg}</div>}
            </form>
          </Modal>

          <Modal
            open={Boolean(viewing)}
            onClose={() => setViewing(null)}
            title={viewing?.name || 'User'}
            subtitle="User details"
          >
            {viewing && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Avatar user={viewing} size={44} />
                  <div>
                    <div style={{ fontWeight: 600 }}>{viewing.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{viewing.email}</div>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Role</div>
                  <RoleBadge value={viewing.role} />
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Status</div>
                  <StatusBadge value={viewing.status} />
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Department</div>
                  <div>{viewing.department || '—'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Job Title</div>
                  <div>{viewing.title || '—'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Assigned / Resolved / Active</div>
                  <div className="mono">
                    {viewing.assignedCount ?? 0} / {viewing.resolvedCount ?? 0} / {viewing.activeCount ?? 0}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Timezone</div>
                  <div>{viewing.timezone || '—'}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Created</div>
                  <div>{viewing.createdAt ? new Date(viewing.createdAt).toLocaleString() : '—'}</div>
                </div>
              </div>
            )}
          </Modal>

          <Modal
            open={Boolean(confirmTarget)}
            onClose={() => setConfirmTarget(null)}
            title="Delete User"
            subtitle={`This will permanently remove "${confirmTarget?.name}". Issues assigned to them will be unassigned.`}
            footer={(
              <>
                <button type="button" className="btn btn-secondary" onClick={() => setConfirmTarget(null)}>Cancel</button>
                <button type="button" className="btn btn-danger" onClick={handleDelete}>Delete</button>
              </>
            )}
          >
            <p style={{ color: 'var(--text-secondary)' }}>
              Are you sure you want to delete <strong>{confirmTarget?.name}</strong> ({confirmTarget?.email})? This action cannot be undone.
            </p>
          </Modal>
        </>
      )}
    </div>
  );
}
