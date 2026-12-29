import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { api } from '../services/api.js';
import { Avatar } from '../components/Avatar.jsx';
import { StatusBadge } from '../components/Badge.jsx';
import { EmptyState, ErrorState, LoadingRows } from '../components/StateViews.jsx';

const PALETTE = ['#556EE6', '#4FACFE', '#16A34A', '#D97706', '#DC2626', '#7C3AED'];

const tooltipStyle = {
  background: 'var(--chart-tooltip-bg)',
  border: '1px solid var(--chart-tooltip-border)',
  borderRadius: 8,
  color: 'var(--text-primary)',
  fontSize: 12.5,
};

export function ReportsPage() {
  const navigate = useNavigate();
  const { projects, modules, activeProjectId, activeModuleId, dataVersion } = useWorkspace();
  const [projectId, setProjectId] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [rangeDays, setRangeDays] = useState('90');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const effectiveProject = projectId || activeProjectId;
  const effectiveModule = moduleId || activeModuleId;
  const scopedModules = effectiveProject
    ? modules.filter((m) => String(m.projectId) === String(effectiveProject))
    : modules;

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.reports({ projectId: effectiveProject, moduleId: effectiveModule, rangeDays });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [effectiveProject, effectiveModule, rangeDays]);

  useEffect(() => {
    load();
  }, [load, dataVersion]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-desc">Measure discovery versus resolution velocity, module defect health, and team throughput.</p>
        </div>
        <div className="page-actions">
          {!activeProjectId && (
            <select
              className="filter-select"
              aria-label="Filter project"
              value={projectId}
              onChange={(e) => { setProjectId(e.target.value); setModuleId(''); }}
            >
              <option value="">All Projects</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.projectKey} — {p.name}</option>)}
            </select>
          )}
          {!activeModuleId && (
            <select className="filter-select" aria-label="Filter module" value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
              <option value="">All Modules</option>
              {scopedModules.map((m) => <option key={m.id} value={m.id}>{m.moduleKey} — {m.name}</option>)}
            </select>
          )}
          <div className="segmented">
            {[
              { value: '14', label: '14 Days' },
              { value: '30', label: '30 Days' },
              { value: '90', label: '90 Days' },
              { value: '365', label: '1 Year' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={rangeDays === opt.value ? 'active' : ''}
                onClick={() => setRangeDays(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && !data ? (
        <div className="card"><LoadingRows rows={8} /></div>
      ) : error ? (
        <div className="card"><ErrorState message={error} onRetry={load} /></div>
      ) : data.metrics.totalIssues === 0 ? (
        <div className="card">
          <EmptyState title="No issues in selected range" description="Widen the date range or clear the project filter to view analytics." />
        </div>
      ) : (
        <>
          <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
            <div className="card kpi-card">
              <span className="kpi-label">Issues in Period</span>
              <div className="kpi-value">{data.metrics.totalIssues}</div>
              <span className="inline-meta">{data.metrics.openCount} open · {data.metrics.resolvedCount} resolved</span>
            </div>
            <div className="card kpi-card">
              <span className="kpi-label">Avg Resolution Time</span>
              <div className="kpi-value">{data.metrics.avgResolutionDays}d</div>
              <span className="inline-meta">Mean days from report to resolve</span>
            </div>
            <div className="card kpi-card">
              <span className="kpi-label">Reopened Issue Rate</span>
              <div className="kpi-value">{data.metrics.reopenedPct}%</div>
              <span className="inline-meta">{data.metrics.reopenedCount} issue(s) reopened</span>
            </div>
            <div className="card kpi-card">
              <span className="kpi-label">Resolution Ratio</span>
              <div className="kpi-value">
                {data.metrics.totalIssues > 0 ? Math.round((data.metrics.resolvedCount / data.metrics.totalIssues) * 100) : 0}%
              </div>
              <span className="inline-meta">Resolved / total in range</span>
            </div>
          </div>

          <div className="chart-grid-2">
            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Bug Discovery vs Resolution Trend</h2>
                  <p className="card-subtitle">Weekly intake compared with closed items</p>
                </div>
              </div>
              <div className="chart-box tall">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.charts.trend} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12.5 }} />
                    <Line type="monotone" dataKey="created" name="Discovered" stroke="#556EE6" strokeWidth={2.4} dot={{ r: 3.5 }} />
                    <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#16A34A" strokeWidth={2.4} dot={{ r: 3.5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">Open vs Resolved</h2>
                  <p className="card-subtitle">Backlog health split</p>
                </div>
              </div>
              <div className="chart-box tall">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.charts.openVsResolved} dataKey="value" nameKey="name" innerRadius={60} outerRadius={92} paddingAngle={3}>
                      <Cell fill="#556EE6" />
                      <Cell fill="#16A34A" />
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12.5 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="chart-grid-3">
            <div className="card">
              <div className="card-header"><h2 className="card-title">Severity Distribution</h2></div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.bySeverity} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: 'var(--chart-axis)', fontSize: 11.5 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="value" name="Issues" radius={[5, 5, 0, 0]}>
                      {data.charts.bySeverity.map((e, i) => <Cell key={e.name} fill={PALETTE[i % PALETTE.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h2 className="card-title">Priority Distribution</h2></div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.byPriority} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="value" name="Issues" fill="#4FACFE" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><h2 className="card-title">Bugs by Project</h2></div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.byProject} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: 'var(--chart-axis)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="open" name="Open" fill="#556EE6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="resolved" name="Resolved" fill="#16A34A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {data.charts.byModule?.length > 0 && (
            <div className="card" style={{ marginBottom: 18 }}>
              <div className="card-header">
                <div>
                  <h2 className="card-title">Bugs by Module</h2>
                  <p className="card-subtitle">Open vs resolved defects across subsystems</p>
                </div>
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

          {data.moduleBreakdown?.length > 0 && (
            <div className="card" style={{ marginBottom: 18 }}>
              <div className="card-header">
                <div>
                  <h2 className="card-title">Module Health Overview</h2>
                  <p className="card-subtitle">Ownership, open & critical defect counts, turnaround time, and completion rate per module</p>
                </div>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Module</th>
                      <th>Project</th>
                      <th>Owner</th>
                      <th>Members</th>
                      <th>Open</th>
                      <th>Critical</th>
                      <th>Resolved</th>
                      <th>Avg Turnaround</th>
                      <th>Status</th>
                      <th>Completion</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.moduleBreakdown.map((row) => (
                      <tr key={row.id} className="clickable" onClick={() => navigate(`/modules/${row.id}`)}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                            <span
                              className="mono"
                              style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 6, background: row.color || 'var(--primary)', color: '#fff' }}
                            >
                              {row.moduleKey}
                            </span>
                            <span style={{ fontWeight: 500 }}>{row.name}</span>
                          </div>
                        </td>
                        <td className="mono" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                          {row.project?.projectKey || '—'}
                        </td>
                        <td>
                          {row.owner ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                              <Avatar user={row.owner} size={24} />
                              <span style={{ fontSize: 13 }}>{row.owner.name}</span>
                            </div>
                          ) : '—'}
                        </td>
                        <td className="mono">{row.membersCount}</td>
                        <td className="mono">{row.open}</td>
                        <td className="mono" style={{ color: row.critical > 0 ? 'var(--danger)' : 'var(--text-muted)' }}>
                          {row.critical}
                        </td>
                        <td className="mono" style={{ color: 'var(--success)' }}>{row.resolved}</td>
                        <td className="mono">{row.avgDays !== null ? `${row.avgDays}d` : '—'}</td>
                        <td><StatusBadge value={row.status} /></td>
                        <td style={{ minWidth: 140 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className="progress-track" style={{ flex: 1 }}>
                              <div className="progress-fill" style={{ width: `${row.completionPct}%`, background: row.color || 'var(--primary)' }} />
                            </div>
                            <span className="mono" style={{ fontSize: 12, width: 36 }}>{row.completionPct}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">Team Performance Overview</h2>
                <p className="card-subtitle">Assigned volume, resolved count, and average resolution turnaround</p>
              </div>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Team Member</th>
                    <th>Role</th>
                    <th>Assigned</th>
                    <th>Open</th>
                    <th>Resolved</th>
                    <th>Avg Turnaround</th>
                    <th>Completion Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {data.teamPerformance.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Avatar user={row} size={28} />
                          <span style={{ fontWeight: 500 }}>{row.name}</span>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{row.role}</td>
                      <td className="mono">{row.assigned}</td>
                      <td className="mono">{row.open}</td>
                      <td className="mono" style={{ color: 'var(--success)' }}>{row.resolved}</td>
                      <td className="mono">{row.avgDays !== null ? `${row.avgDays}d` : '—'}</td>
                      <td style={{ minWidth: 160 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div className="progress-track" style={{ flex: 1 }}>
                            <div className="progress-fill" style={{ width: `${row.resolutionRate}%` }} />
                          </div>
                          <span className="mono" style={{ fontSize: 12, width: 36 }}>{row.resolutionRate}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
