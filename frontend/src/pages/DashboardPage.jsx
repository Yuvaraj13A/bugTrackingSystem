import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertOctagon,
  BarChart3,
  Bug,
  CheckCircle2,
  Clock,
  FolderPlus,
  Plus,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import { formatDate, formatRelativeTime } from '../utils/formatters.js';
import { Avatar } from '../components/Avatar.jsx';
import { PriorityBadge, StatusBadge } from '../components/Badge.jsx';
import { EmptyState, ErrorState, LoadingRows } from '../components/StateViews.jsx';

const SEVERITY_COLORS = {
  Blocker: '#DC2626',
  Critical: '#EA580C',
  Major: '#D97706',
  Minor: '#4FACFE',
  Trivial: '#94A3B8',
};

const STATUS_COLORS = {
  Open: '#2563EB',
  'In Progress': '#556EE6',
  'In Review': '#7C3AED',
  Resolved: '#16A34A',
  Closed: '#64748B',
  Reopened: '#DC2626',
};

const tooltipStyle = {
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--chart-tooltip-border)',
  borderRadius: 8,
  color: 'var(--text-primary)',
  fontSize: 12.5,
  boxShadow: 'var(--shadow-md)',
};

export function DashboardPage() {
  const navigate = useNavigate();
  const { activeProjectId, activeModuleId, dataVersion, openCreateIssue } = useWorkspace();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.dashboard(activeProjectId, activeModuleId);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeProjectId, activeModuleId]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  if (loading && !data) {
    return (
      <div className="card">
        <LoadingRows rows={8} />
      </div>
    );
  }

  if (error) {
    return <div className="card"><ErrorState message={error} onRetry={load} /></div>;
  }

  const s = data.summary;
  const kpis = [
    { label: 'Total Issues', value: s.totalIssues.count, delta: s.totalIssues.delta, icon: Bug, color: '#556EE6', bg: 'var(--primary-soft)', positiveGood: false },
    { label: 'Open Issues', value: s.openIssues.count, delta: s.openIssues.delta, icon: Clock, color: '#2563EB', bg: 'var(--info-soft)', positiveGood: false },
    { label: 'In Progress', value: s.inProgressIssues.count, delta: s.inProgressIssues.delta, icon: Wrench, color: '#7C3AED', bg: 'var(--purple-soft)', positiveGood: true },
    { label: 'Resolved Issues', value: s.resolvedIssues.count, delta: s.resolvedIssues.delta, icon: CheckCircle2, color: '#16A34A', bg: 'var(--success-soft)', positiveGood: true },
    { label: 'Critical Bugs', value: s.criticalBugs.count, delta: s.criticalBugs.delta, icon: AlertOctagon, color: '#DC2626', bg: 'var(--danger-soft)', positiveGood: false },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-desc">Live overview of issue health, sprint progress, and team workload across your workspace.</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/reports')}>
            <BarChart3 size={15} /> View Reports
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openCreateIssue()}>
            <Plus size={15} /> Report a Bug
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions-grid">
        <button type="button" className="quick-action-btn" onClick={() => openCreateIssue({ issueType: 'Bug' })}>
          <span className="kpi-icon" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}>
            <Bug size={16} />
          </span>
          <span>Report a Bug</span>
        </button>
        <button type="button" className="quick-action-btn" onClick={() => navigate('/projects')}>
          <span className="kpi-icon" style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}>
            <FolderPlus size={16} />
          </span>
          <span>Create a Project</span>
        </button>
        <button type="button" className="quick-action-btn" onClick={() => navigate('/team')}>
          <span className="kpi-icon" style={{ background: 'var(--teal-soft)', color: 'var(--teal)' }}>
            <UserPlus size={16} />
          </span>
          <span>Invite Team Member</span>
        </button>
        <button type="button" className="quick-action-btn" onClick={() => navigate('/reports')}>
          <span className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--info)' }}>
            <BarChart3 size={16} />
          </span>
          <span>View Reports</span>
        </button>
      </div>

      {/* 5 Summary KPI Cards */}
      <section className="kpi-grid" aria-label="Issue summary metrics">
        {kpis.map(({ label, value, delta, icon: Icon, color, bg, positiveGood }) => {
          const isUp = delta >= 0;
          const favorable = positiveGood ? isUp : !isUp;
          return (
            <div key={label} className="card kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">{label}</span>
                <span className="kpi-icon" style={{ background: bg, color }}>
                  <Icon size={17} />
                </span>
              </div>
              <div className="kpi-value">{value}</div>
              <div className={`kpi-trend ${favorable ? 'up' : 'down'}`}>
                {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                <span>{isUp ? `+${delta}%` : `${delta}%`}</span>
                <span className="kpi-trend-note">vs prior period</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Primary Charts Row */}
      <div className="chart-grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Issues Created vs Resolved</h2>
              <p className="card-subtitle">Weekly throughput over the past 6 weeks</p>
            </div>
          </div>
          <div className="chart-box tall">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.charts.trend} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="gradCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#556EE6" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#556EE6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.24} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12.5 }} />
                <Area type="monotone" dataKey="created" name="Created" stroke="#556EE6" strokeWidth={2.2} fill="url(#gradCreated)" />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#16A34A" strokeWidth={2.2} fill="url(#gradResolved)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Issues by Severity</h2>
              <p className="card-subtitle">Distribution across impact tiers</p>
            </div>
          </div>
          <div className="chart-box tall">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.charts.bySeverity.filter((x) => x.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {data.charts.bySeverity.filter((x) => x.value > 0).map((entry) => (
                    <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] || '#556EE6'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="chart-grid-3">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Issues by Status</h2>
              <p className="card-subtitle">Current workflow pipeline</p>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.byStatus} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--chart-axis)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" name="Issues" radius={[5, 5, 0, 0]}>
                  {data.charts.byStatus.map((entry) => (
                    <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#556EE6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Bugs by Project</h2>
              <p className="card-subtitle">Open vs resolved per project</p>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.byProject} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="open" name="Open" stackId="a" fill="#556EE6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#4FACFE" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Team Workload</h2>
              <p className="card-subtitle">Assigned active vs resolved tasks</p>
            </div>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.workload} layout="vertical" margin={{ top: 4, right: 14, left: 6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={54} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="active" name="Active" stackId="w" fill="#556EE6" />
                <Bar dataKey="resolved" name="Resolved" stackId="w" fill="#16A34A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bugs by Module */}
      {data.charts.byModule?.length > 0 && (
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-header">
            <div>
              <h2 className="card-title">Bugs by Module</h2>
              <p className="card-subtitle">Open vs resolved defects per module — click a module bar to drill in</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/modules')}>
              View all modules
            </button>
          </div>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.charts.byModule}
                margin={{ top: 8, right: 16, left: -20, bottom: 0 }}
                style={{ cursor: 'pointer' }}
                onClick={(state) => {
                  const mod = state?.activePayload?.[0]?.payload;
                  if (mod?.id) navigate(`/modules/${mod.id}`);
                }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value, name) => [value, name]}
                  labelFormatter={(_, payload) => {
                    const row = payload?.[0]?.payload;
                    return row ? `${row.fullName} (${row.projectKey})` : '';
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="open" name="Open" stackId="m" fill="#556EE6" />
                <Bar dataKey="resolved" name="Resolved" stackId="m" fill="#16A34A" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Bottom Grid: My Tasks + Recent Activity */}
      <div className="dashboard-bottom-grid">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">My Tasks</h2>
              <p className="card-subtitle">Issues currently assigned to you</p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate('/my-issues')}>
              View all
            </button>
          </div>
          {data.myTasks.length === 0 ? (
            <EmptyState
              title="No assigned issues"
              description="Issues assigned to you will appear here for quick triage."
              actionLabel="Browse Issues"
              onAction={() => navigate('/issues')}
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Issue</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Due Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.myTasks.map((task) => (
                    <tr key={task.id} className="clickable" onClick={() => navigate(`/issues/${task.issueKey}`)}>
                      <td>
                        <div className="mono" style={{ fontSize: 11.5, color: 'var(--primary)', fontWeight: 600 }}>{task.issueKey}</div>
                        <div style={{ fontWeight: 500, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {task.title}
                        </div>
                      </td>
                      <td><PriorityBadge value={task.priority} /></td>
                      <td><StatusBadge value={task.status} /></td>
                      <td className="tabular" style={{ fontSize: 12.5, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {formatDate(task.dueDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Recent Activity</h2>
              <p className="card-subtitle">Latest changes across your team</p>
            </div>
          </div>
          <div className="activity-list">
            {data.recentActivity.slice(0, 7).map((act) => (
              <div key={act.id} className="activity-row">
                <Avatar user={act.actor} size={30} />
                <div className="activity-body">
                  <span className="activity-actor">{act.actor?.name || 'System'}</span>{' '}
                  {act.issue ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/issues/${act.issue.issueKey}`)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: 0,
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      {act.summary}
                    </button>
                  ) : (
                    <span style={{ color: 'var(--text-secondary)' }}>{act.summary}</span>
                  )}
                  <div className="activity-time">{formatRelativeTime(act.createdAt)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
