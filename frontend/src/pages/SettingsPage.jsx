import { useEffect, useState } from 'react';
import { Bell, Building2, GitBranch, Palette, Shield, Sliders, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import {
  canManageProjects,
  ISSUE_PRIORITIES,
  ISSUE_SEVERITIES,
  ISSUE_TYPES,
  USER_ROLES,
} from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { RoleBadge } from '../components/Badge.jsx';

const TABS = [
  { key: 'profile', label: 'Profile', icon: User },
  { key: 'workspace', label: 'Workspace', icon: Building2 },
  { key: 'defaults', label: 'Project Defaults', icon: Sliders },
  { key: 'workflow', label: 'Issue Workflow', icon: GitBranch },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'theme', label: 'Theme', icon: Palette },
  { key: 'roles', label: 'Team & Roles', icon: Shield },
];

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const { users, bumpData } = useWorkspace();

  const [tab, setTab] = useState('profile');
  const [saving, setSaving] = useState(false);

  const [profile, setProfile] = useState({
    name: user?.name || '',
    title: user?.title || '',
    department: user?.department || '',
    timezone: user?.timezone || 'America/Los_Angeles',
  });

  const [settings, setSettings] = useState(null);
  const [initialSettings, setInitialSettings] = useState(null);

  useEffect(() => {
    setProfile({
      name: user?.name || '',
      title: user?.title || '',
      department: user?.department || '',
      timezone: user?.timezone || 'America/Los_Angeles',
    });
  }, [user]);

  useEffect(() => {
    api.settings.get()
      .then((res) => {
        setSettings(res.settings);
        setInitialSettings(res.settings);
      })
      .catch(() => {});
  }, []);

  const canEditWorkspace = canManageProjects(user?.role);

  const saveProfile = async (e) => {
    e.preventDefault();
    if (profile.name.trim().length < 2) {
      showToast('Display name must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await api.users.update(user.id, profile);
      await refreshUser();
      bumpData();
      showToast('Profile saved.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveSettings = async (e) => {
    e?.preventDefault();
    setSaving(true);
    try {
      const res = await api.settings.update(settings);
      setSettings(res.settings);
      setInitialSettings(res.settings);
      showToast('Workspace settings saved.');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleNotif = (key) => {
    setSettings((prev) => ({
      ...prev,
      notificationPreferences: {
        ...prev.notificationPreferences,
        [key]: !prev.notificationPreferences?.[key],
      },
    }));
  };

  const changeUserRole = async (memberId, role) => {
    try {
      await api.users.update(memberId, { role });
      showToast('Role updated.');
      bumpData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-desc">Configure your profile, workspace defaults, workflow statuses, notifications, and roles.</p>
        </div>
      </div>

      <div className="settings-layout">
        <div className="card settings-nav">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`settings-nav-btn ${tab === key ? 'active' : ''}`}
              onClick={() => setTab(key)}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="card card-pad">
          {tab === 'profile' && (
            <form onSubmit={saveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Avatar user={user} size={52} />
                <div>
                  <h2 style={{ fontSize: 16.5, fontWeight: 700 }}>{user?.name}</h2>
                  <p className="inline-meta">{user?.email} · {user?.role}</p>
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-name">Full Name</label>
                  <input id="prof-name" className="form-input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-title">Job Title</label>
                  <input id="prof-title" className="form-input" value={profile.title} onChange={(e) => setProfile({ ...profile, title: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-dept">Department</label>
                  <input id="prof-dept" className="form-input" value={profile.department} onChange={(e) => setProfile({ ...profile, department: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="prof-tz">Timezone</label>
                  <select id="prof-tz" className="form-select" value={profile.timezone} onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}>
                    <option value="America/Los_Angeles">America/Los_Angeles (PT)</option>
                    <option value="America/Denver">America/Denver (MT)</option>
                    <option value="America/Chicago">America/Chicago (CT)</option>
                    <option value="America/New_York">America/New_York (ET)</option>
                    <option value="Europe/Dublin">Europe/Dublin (GMT)</option>
                    <option value="Europe/Berlin">Europe/Berlin (CET)</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setProfile({ name: user?.name || '', title: user?.title || '', department: user?.department || '', timezone: user?.timezone || 'America/Los_Angeles' })}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</button>
              </div>
            </form>
          )}

          {tab === 'workspace' && settings && (
            <form onSubmit={saveSettings} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <h2 className="card-title">Workspace Configuration</h2>
                <p className="card-subtitle">General settings applied across projects and issue keys.</p>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="ws-name">Workspace Name</label>
                  <input id="ws-name" className="form-input" disabled={!canEditWorkspace} value={settings.workspaceName} onChange={(e) => setSettings({ ...settings, workspaceName: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="ws-slug">Workspace Slug</label>
                  <input id="ws-slug" className="form-input mono" disabled={!canEditWorkspace} value={settings.workspaceSlug} onChange={(e) => setSettings({ ...settings, workspaceSlug: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="ws-prefix">Issue Key Prefix</label>
                  <input id="ws-prefix" className="form-input mono" maxLength={8} disabled={!canEditWorkspace} value={settings.issueKeyPrefix} onChange={(e) => setSettings({ ...settings, issueKeyPrefix: e.target.value.toUpperCase() })} />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="ws-close">Auto-Close Resolved Issues (days)</label>
                  <input id="ws-close" type="number" min={1} max={365} className="form-input" disabled={!canEditWorkspace} value={settings.autoCloseDays} onChange={(e) => setSettings({ ...settings, autoCloseDays: Number(e.target.value) })} />
                </div>
              </div>
              {canEditWorkspace && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setSettings(initialSettings)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>Save Changes</button>
                </div>
              )}
            </form>
          )}

          {tab === 'defaults' && settings && (
            <form onSubmit={saveSettings} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <h2 className="card-title">Project & Issue Defaults</h2>
                <p className="card-subtitle">Default field values pre-filled when reporting new issues.</p>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="def-type">Default Issue Type</label>
                  <select id="def-type" className="form-select" disabled={!canEditWorkspace} value={settings.defaultIssueType} onChange={(e) => setSettings({ ...settings, defaultIssueType: e.target.value })}>
                    {ISSUE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="def-prio">Default Priority</label>
                  <select id="def-prio" className="form-select" disabled={!canEditWorkspace} value={settings.defaultPriority} onChange={(e) => setSettings({ ...settings, defaultPriority: e.target.value })}>
                    {ISSUE_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="def-sev">Default Severity</label>
                  <select id="def-sev" className="form-select" disabled={!canEditWorkspace} value={settings.defaultSeverity} onChange={(e) => setSettings({ ...settings, defaultSeverity: e.target.value })}>
                    {ISSUE_SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="def-assign">Default Assignee Rule</label>
                  <select id="def-assign" className="form-select" disabled={!canEditWorkspace} value={settings.defaultAssigneeRule} onChange={(e) => setSettings({ ...settings, defaultAssigneeRule: e.target.value })}>
                    {['Unassigned', 'Project Owner', 'Reporter'].map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>
              <div className="toggle-row">
                <div>
                  <div style={{ fontWeight: 500 }}>Require reproduction steps for new bugs</div>
                  <div className="card-subtitle">Prompts reporters to complete steps before submitting a defect.</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.requireReproSteps}
                  className={`switch ${settings.requireReproSteps ? 'on' : ''}`}
                  disabled={!canEditWorkspace}
                  onClick={() => setSettings({ ...settings, requireReproSteps: !settings.requireReproSteps })}
                />
              </div>
              {canEditWorkspace && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setSettings(initialSettings)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>Save Defaults</button>
                </div>
              )}
            </form>
          )}

          {tab === 'workflow' && settings && (
            <div>
              <h2 className="card-title">Issue Workflow</h2>
              <p className="card-subtitle" style={{ marginBottom: 16 }}>Standard lifecycle stages synchronized across Issue List and Kanban Board.</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(settings.workflowStatuses || []).map((st, idx) => (
                  <div key={st} className="attachment-item">
                    <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="mono" style={{ color: 'var(--text-muted)', width: 22 }}>0{idx + 1}</span>
                      <strong>{st}</strong>
                    </span>
                    <span className="inline-meta">Active Stage</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'notifications' && settings && (
            <form onSubmit={saveSettings}>
              <h2 className="card-title">Notification Preferences</h2>
              <p className="card-subtitle" style={{ marginBottom: 12 }}>Choose which issue events trigger workspace alerts.</p>
              {[
                { key: 'assignedIssues', label: 'New issue assigned to you', desc: 'Alert immediately when an issue is assigned to your queue.' },
                { key: 'statusChanges', label: 'Status transitions', desc: 'Notify when issues you reported move through review or resolve.' },
                { key: 'comments', label: 'Comments & mentions', desc: 'Get notified when teammates comment on your issues.' },
                { key: 'criticalAlerts', label: 'Critical bug alerts', desc: 'Immediate alert for Blocker or Critical priority reports.' },
                { key: 'dueDateReminders', label: 'Approaching due dates', desc: 'Remind owners 48 hours before issue due dates.' },
                { key: 'weeklyDigest', label: 'Weekly summary digest', desc: 'Send a Monday recap of open and resolved team metrics.' },
              ].map((item) => (
                <div key={item.key} className="toggle-row">
                  <div>
                    <div style={{ fontWeight: 500 }}>{item.label}</div>
                    <div className="card-subtitle">{item.desc}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(settings.notificationPreferences?.[item.key])}
                    className={`switch ${settings.notificationPreferences?.[item.key] ? 'on' : ''}`}
                    onClick={() => toggleNotif(item.key)}
                  />
                </div>
              ))}
              {canEditWorkspace && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setSettings(initialSettings)}>Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>Save Preferences</button>
                </div>
              )}
            </form>
          )}

          {tab === 'theme' && (
            <div>
              <h2 className="card-title">Theme Preferences</h2>
              <p className="card-subtitle" style={{ marginBottom: 16 }}>Your theme preference is persisted locally in your browser.</p>
              <div className="form-grid">
                {[
                  { value: 'light', title: 'Light Mode', desc: 'Crisp #F7F8FC canvas with white cards and dark sidebar.' },
                  { value: 'dark', title: 'Dark Mode', desc: 'Low-glare slate surfaces engineered for extended focus.' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => { setTheme(opt.value); showToast(`Switched to ${opt.title}.`); }}
                    className="card card-pad"
                    style={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      borderColor: theme === opt.value ? 'var(--primary)' : 'var(--border)',
                      boxShadow: theme === opt.value ? '0 0 0 2px var(--primary-soft)' : 'none',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: 14.5, marginBottom: 4 }}>{opt.title}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'roles' && (
            <div>
              <h2 className="card-title">Team & Role Management</h2>
              <p className="card-subtitle" style={{ marginBottom: 14 }}>
                Admin can update member permissions. Backend routes enforce role access strictly on every request.
              </p>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Email</th>
                      <th>Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((m) => (
                      <tr key={m.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Avatar user={m} size={28} />
                            <span style={{ fontWeight: 500 }}>{m.name}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{m.email}</td>
                        <td>
                          {user?.role === 'Admin' && m.id !== user.id ? (
                            <select
                              className="filter-select"
                              value={m.role}
                              onChange={(e) => changeUserRole(m.id, e.target.value)}
                            >
                              {USER_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                            </select>
                          ) : (
                            <RoleBadge value={m.role} />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
