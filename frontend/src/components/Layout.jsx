import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Bug,
  CheckCircle2,
  ChevronRight,
  FolderKanban,
  HelpCircle,
  KanbanSquare,
  Layers,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Sun,
  Timer,
  Users,
  Shield,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { canEditIssues, formatRelativeTime, canManageProjects } from '../utils/formatters.js';
import { Avatar } from './Avatar.jsx';
import { CommandSearchModal } from './CommandSearchModal.jsx';
import { IssueModal } from './IssueModal.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/issues', label: 'All Issues', icon: Bug },
  { to: '/my-issues', label: 'My Issues', icon: ListTodo },
  { to: '/board', label: 'Board View', icon: KanbanSquare },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/modules', label: 'Modules', icon: Layers },
  { to: '/sprints', label: 'Sprints', icon: Timer },
  { to: '/team', label: 'Team Members', icon: Users },
  { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
];

const SECONDARY_ITEMS = [
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help & Support', icon: HelpCircle },
];
const ROLE_ADMIN_ITEMS = [
  { to: '/roles', label: 'Roles', icon: Shield },
];

function getBreadcrumbs(pathname) {
  if (pathname === '/') return ['Workspace', 'Dashboard'];
  if (pathname === '/issues') return ['Workspace', 'All Issues'];
  if (pathname.startsWith('/issues/')) return ['Issues', pathname.split('/')[2]];
  if (pathname === '/my-issues') return ['Workspace', 'My Issues'];
  if (pathname === '/board') return ['Workspace', 'Board View'];
  if (pathname === '/projects') return ['Workspace', 'Projects'];
  if (pathname.startsWith('/projects/')) return ['Projects', 'Overview'];
  if (pathname === '/modules') return ['Workspace', 'Modules'];
  if (pathname.startsWith('/modules/')) return ['Modules', 'Overview'];
  if (pathname === '/sprints') return ['Workspace', 'Sprints'];
  if (pathname === '/team') return ['Workspace', 'Team Members'];
  if (pathname === '/reports') return ['Workspace', 'Reports & Analytics'];
  if (pathname === '/notifications') return ['Workspace', 'Notifications'];
  if (pathname === '/settings') return ['Workspace', 'Settings'];
  if (pathname === '/help') return ['Workspace', 'Help & Support'];
  return ['Workspace', 'BugPilot'];
}

export function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const {
    projects,
    modules,
    activeProjectId,
    setActiveProjectId,
    activeModuleId,
    setActiveModuleId,
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    issueModalOpen,
    issueModalDefaults,
    openCreateIssue,
    closeCreateIssue,
    searchOpen,
    setSearchOpen,
  } = useWorkspace();

  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const notifRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setSearchOpen]);

  useEffect(() => {
    const onClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const crumbs = getBreadcrumbs(location.pathname);

  const handleNotificationClick = async (n) => {
    if (!n.isRead) await markRead(n.id);
    setNotifOpen(false);
    if (n.issueKey) {
      navigate(`/issues/${n.issueKey}`);
    } else {
      navigate('/notifications');
    }
  };

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <Link to="/" className="brand-link" title="BugPilot">
            <span className="brand-mark">
              <Bug size={17} strokeWidth={2.2} />
            </span>
            <span className="brand-name">BugPilot</span>
          </Link>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed(true)}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={16} />
          </button>
        </div>

        <button
          type="button"
          className="sidebar-expand-floating"
          onClick={() => setCollapsed(false)}
          title="Expand sidebar"
          aria-label="Expand sidebar"
        >
          <PanelLeftOpen size={15} />
        </button>

        <div className="workspace-switcher" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <select
            className="workspace-select"
            aria-label="Filter active project"
            value={activeProjectId}
            onChange={(e) => setActiveProjectId(e.target.value)}
          >
            <option value="">Northstar — All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.projectKey} · {p.name}
              </option>
            ))}
          </select>
          {activeProjectId && (
            <select
              className="workspace-select"
              aria-label="Filter active module"
              value={activeModuleId}
              onChange={(e) => setActiveModuleId(e.target.value)}
            >
              <option value="">All Modules</option>
              {modules
                .filter((m) => String(m.projectId) === String(activeProjectId))
                .map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.moduleKey} · {m.name}
                  </option>
                ))}
            </select>
          )}
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="nav-section-label">Workspace</div>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? label : undefined}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} />
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}

          <div className="nav-section-label" style={{ marginTop: 10 }}>System</div>
          {SECONDARY_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} />
              <span className="nav-label">{label}</span>
            </NavLink>
          ))}

          {(user?.role === 'SuperAdmin' || canManageProjects(user?.role)) && (
            <>
              <div className="nav-section-label" style={{ marginTop: 10 }}>Admin</div>
              {ROLE_ADMIN_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  title={collapsed ? label : undefined}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <Icon size={17} />
                  <span className="nav-label">{label}</span>
                </NavLink>
              ))}
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-user"
            onClick={() => navigate('/settings')}
            title={collapsed ? user?.name : undefined}
          >
            <Avatar user={user} size={32} />
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-role">{user?.role}</div>
            </div>
          </button>
        </div>
      </aside>

      <div className={`main-area ${collapsed ? 'collapsed' : ''}`}>
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <span>{crumbs[0]}</span>
              <ChevronRight size={14} />
              <span className="breadcrumb-current">{crumbs[1]}</span>
            </nav>
          </div>

          <div className="topbar-right">
            <button
              type="button"
              className="search-trigger"
              onClick={() => setSearchOpen(true)}
              aria-label="Global search"
            >
              <Search size={15} />
              <span className="search-trigger-text">Search issues...</span>
              <span className="kbd">⌘K</span>
            </button>

            {canEditIssues(user?.role) && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => openCreateIssue()}
              >
                <Plus size={15} />
                <span>Create Issue</span>
              </button>
            )}

            <div className="dropdown-anchor" ref={notifRef}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-count">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className="dropdown-menu notif-menu">
                  <div className="dropdown-header">
                    <span>Notifications ({unreadCount})</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ height: 24, padding: '0 8px', fontSize: 12 }}
                        onClick={markAllRead}
                      >
                        <CheckCircle2 size={13} /> Mark all read
                      </button>
                    )}
                  </div>
                  <div style={{ maxHeight: 330, overflowY: 'auto' }}>
                    {notifications.slice(0, 6).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        className={`notif-item ${n.isRead ? '' : 'unread'}`}
                        onClick={() => handleNotificationClick(n)}
                      >
                        <span className="notif-title">{n.title}</span>
                        <span className="notif-msg">{n.message}</span>
                        <span className="notif-time">{formatRelativeTime(n.createdAt)}</span>
                      </button>
                    ))}
                    {notifications.length === 0 && (
                      <div style={{ padding: 20, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
                        You are all caught up.
                      </div>
                    )}
                  </div>
                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item"
                    style={{ justifyContent: 'center', color: 'var(--primary)', fontWeight: 500 }}
                    onClick={() => { setNotifOpen(false); navigate('/notifications'); }}
                  >
                    View all notifications
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>

            <div className="dropdown-anchor" ref={userRef}>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setUserMenuOpen((o) => !o)}
                aria-label="Account menu"
                style={{ width: 34, height: 34, padding: 0 }}
              >
                <Avatar user={user} size={32} />
              </button>

              {userMenuOpen && (
                <div className="dropdown-menu">
                  <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{user?.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{user?.email}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--primary)', marginTop: 3, fontWeight: 500 }}>{user?.role}</div>
                  </div>
                  <button type="button" className="dropdown-item" onClick={() => { setUserMenuOpen(false); navigate('/my-issues'); }}>
                    <ListTodo size={15} /> My Issues
                  </button>
                  <button type="button" className="dropdown-item" onClick={() => { setUserMenuOpen(false); navigate('/settings'); }}>
                    <Settings size={15} /> Settings
                  </button>
                  <button type="button" className="dropdown-item" onClick={() => { setUserMenuOpen(false); navigate('/help'); }}>
                    <HelpCircle size={15} /> Help & Support
                  </button>
                  <div className="dropdown-divider" />
                  <button
                    type="button"
                    className="dropdown-item danger"
                    onClick={async () => {
                      setUserMenuOpen(false);
                      await logout();
                    }}
                  >
                    <LogOut size={15} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="content-viewport">
          <Outlet />
        </main>
      </div>

      <IssueModal
        open={issueModalOpen}
        onClose={closeCreateIssue}
        defaults={issueModalDefaults}
      />
      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
