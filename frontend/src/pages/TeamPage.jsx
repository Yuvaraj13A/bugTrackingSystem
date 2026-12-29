import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit3, Mail, Search, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import { canManageProjects, USER_ROLES } from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { PriorityBadge, RoleBadge, StatusBadge } from '../components/Badge.jsx';
import { Modal } from '../components/Modal.jsx';

export function TeamPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { users, bumpData } = useWorkspace();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [tasksModalMember, setTasksModalMember] = useState(null);
  const [memberTasks, setMemberTasks] = useState([]);

  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'Developer',
    department: 'Engineering',
    title: '',
    status: 'Invited',
  });

  const canManage = canManageProjects(user?.role);
  const canAdmin = user?.role === 'Admin' || user?.role === 'SuperAdmin';

  const filtered = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (search.trim() && !`${u.name} ${u.email} ${u.department} ${u.title || ''}`.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  const openInvite = () => {
    setEditing(null);
    setError('');
    setForm({ name: '', email: '', role: 'Developer', department: 'Engineering', title: '', status: 'Invited' });
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setEditing(member);
    setError('');
    setForm({
      name: member.name,
      email: member.email,
      role: member.role,
      department: member.department,
      title: member.title || '',
      status: member.status,
    });
    setModalOpen(true);
  };

  const viewMemberTasks = async (member) => {
    setTasksModalMember(member);
    setMemberTasks([]);
    try {
      const res = await api.issues.list({ assigneeId: member.id, limit: 50 });
      setMemberTasks(res.items || []);
    } catch {
      setMemberTasks([]);
    }
  };

  const handleSubmit = async (e) => {    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim()) {
      setError('Name and email are required.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.users.update(editing.id, form);
        showToast(`Updated ${form.name}.`);
      } else {
        await api.users.invite(form);
        showToast(`Invited ${form.name} to the workspace.`);
      }
      setModalOpen(false);
      bumpData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Team Members</h1>
          <p className="page-desc">Manage roles, availability, and assigned issue workload across your engineering team.</p>
        </div>
        {canAdmin && (
          <button type="button" className="btn btn-primary btn-sm" onClick={openInvite}>
            <UserPlus size={15} /> Invite Member
          </button>
        )}
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <div className="toolbar" style={{ borderBottom: 'none' }}>
          <div className="toolbar-group">
            <div className="search-inline">
              <Search size={15} />
              <input
                className="form-input"
                placeholder="Search members by name, email, department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="filter-select" aria-label="Filter role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">All Roles</option>
              {USER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <span className="inline-meta tabular">{filtered.length} team member(s)</span>
        </div>
      </div>

      <div className="team-grid">
        {filtered.map((m) => (
          <div key={m.id} className="card team-card">
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                <Avatar user={m} size={44} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.name}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{m.title || m.department}</div>
                </div>
              </div>
              <StatusBadge value={m.status} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="inline-meta" style={{ fontSize: 12.5 }}>
                <Mail size={13} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <RoleBadge value={m.role} />
                <span className="inline-meta">{m.department}</span>
              </div>
            </div>

            <div className="team-metrics">
              <div>
                <div className="kpi-label">Assigned</div>
                <div className="mono" style={{ fontSize: 19, fontWeight: 700 }}>{m.assignedCount || 0}</div>
              </div>
              <div>
                <div className="kpi-label">Resolved</div>
                <div className="mono" style={{ fontSize: 19, fontWeight: 700, color: 'var(--success)' }}>{m.resolvedCount || 0}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => viewMemberTasks(m)}>
                View Tasks
              </button>
              {canAdmin && (
                <button type="button" className="icon-btn" style={{ width: 32, height: 32 }} title="Edit member" onClick={() => openEdit(m)}>
                  <Edit3 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Invite Team Member'}
        footer={(
          <>
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" form="member-form" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Send Invite'}
            </button>
          </>
        )}
      >
        <form id="member-form" onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label className="form-label" htmlFor="mem-name">Full Name *</label>
            <input id="mem-name" className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="mem-email">Work Email *</label>
            <input id="mem-email" type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="mem-role">Role</label>
            <select id="mem-role" className="form-select" value={form.role} disabled={editing && !['Admin', 'SuperAdmin'].includes(user?.role)} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {USER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="mem-status">Account Status</label>
            <select id="mem-status" className="form-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {['Active', 'Away', 'Invited', 'Inactive'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="mem-dept">Department</label>
            <input id="mem-dept" className="form-input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="mem-title">Job Title</label>
            <input id="mem-title" className="form-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          {error && <div className="form-group full form-error">{error}</div>}
        </form>
      </Modal>

      <Modal
        open={Boolean(tasksModalMember)}
        onClose={() => setTasksModalMember(null)}
        title={`Tasks assigned to ${tasksModalMember?.name || ''}`}
      >
        {memberTasks.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13.5, textAlign: 'center', padding: '18px 0' }}>
            No issues currently assigned to this member.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {memberTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                className="demo-account-btn"
                onClick={() => { setTasksModalMember(null); navigate(`/issues/${t.issueKey}`); }}
              >
                <span className="mono" style={{ fontSize: 12, fontWeight: 600, color: 'var(--primary)' }}>{t.issueKey}</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>{t.title}</span>
                <PriorityBadge value={t.priority} />
                <StatusBadge value={t.status} />
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
