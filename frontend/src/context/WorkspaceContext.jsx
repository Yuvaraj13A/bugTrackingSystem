import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [modules, setModules] = useState([]);
  const [users, setUsers] = useState([]);
  const [labels, setLabels] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeProjectId, setActiveProjectIdState] = useState('');
  const [activeModuleId, setActiveModuleId] = useState('');
  const [dataVersion, setDataVersion] = useState(0);

  // Global modals
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [issueModalDefaults, setIssueModalDefaults] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const setActiveProjectId = useCallback((nextId) => {
    setActiveProjectIdState(nextId);
    setActiveModuleId('');
  }, []);

  const loadWorkspaceMeta = useCallback(async () => {
    if (!user) return;
    try {
      const [projRes, modRes, usersRes, labelsRes, sprintRes, notifRes] = await Promise.all([
        api.projects.list(),
        api.modules.list(),
        api.users.list(),
        api.labels(),
        api.sprints.list(),
        api.notifications.list(),
      ]);
      setProjects(projRes.projects || []);
      setModules(modRes.modules || []);
      setUsers(usersRes.users || []);
      setLabels(labelsRes.labels || []);
      setSprints(sprintRes.sprints || []);
      setNotifications(notifRes.notifications || []);
      setUnreadCount(notifRes.unreadCount || 0);
    } catch {
      // Errors handled on individual pages
    }
  }, [user]);

  useEffect(() => {
    loadWorkspaceMeta();
  }, [loadWorkspaceMeta, dataVersion]);

  const bumpData = useCallback(() => setDataVersion((v) => v + 1), []);

  const openCreateIssue = useCallback((defaults = null) => {
    setIssueModalDefaults(defaults);
    setIssueModalOpen(true);
  }, []);

  const closeCreateIssue = useCallback(() => {
    setIssueModalOpen(false);
    setIssueModalDefaults(null);
  }, []);

  const markRead = useCallback(async (id) => {
    await api.notifications.markRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  const markAllRead = useCallback(async () => {
    await api.notifications.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);

  return (
    <WorkspaceContext.Provider value={{
      projects,
      modules,
      users,
      labels,
      sprints,
      notifications,
      unreadCount,
      activeProjectId,
      setActiveProjectId,
      activeModuleId,
      setActiveModuleId,
      dataVersion,
      bumpData,
      loadWorkspaceMeta,
      issueModalOpen,
      issueModalDefaults,
      openCreateIssue,
      closeCreateIssue,
      searchOpen,
      setSearchOpen,
      markRead,
      markAllRead,
    }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}
