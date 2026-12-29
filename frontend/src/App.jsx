import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { WorkspaceProvider } from './context/WorkspaceContext.jsx';
import { Layout } from './components/Layout.jsx';
import { ToastContainer } from './components/ToastContainer.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { IssuesListPage } from './pages/IssuesListPage.jsx';
import { IssueDetailPage } from './pages/IssueDetailPage.jsx';
import { BoardPage } from './pages/BoardPage.jsx';
import { ProjectsPage } from './pages/ProjectsPage.jsx';
import { ProjectDetailPage } from './pages/ProjectDetailPage.jsx';
import { ModulesPage } from './pages/ModulesPage.jsx';
import { ModuleDetailPage } from './pages/ModuleDetailPage.jsx';
import { SprintsPage } from './pages/SprintsPage.jsx';
import { TeamPage } from './pages/TeamPage.jsx';
import { RolesPage } from './pages/RolesPage.jsx';
import { UsersPage } from './pages/UsersPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { HelpPage } from './pages/HelpPage.jsx';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-app)', color: 'var(--text-muted)', fontSize: 14 }}>
        Loading BugPilot workspace...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <WorkspaceProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/issues" element={<IssuesListPage />} />
          <Route path="/my-issues" element={<IssuesListPage myOnly />} />
          <Route path="/issues/:id" element={<IssueDetailPage />} />
          <Route path="/board" element={<BoardPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route path="/modules" element={<ModulesPage />} />
          <Route path="/modules/:id" element={<ModuleDetailPage />} />
          <Route path="/sprints" element={<SprintsPage />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="/roles" element={<RolesPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </WorkspaceProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
            <ToastContainer />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
