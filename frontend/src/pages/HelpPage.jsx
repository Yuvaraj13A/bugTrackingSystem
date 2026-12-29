import { useState } from 'react';
import { ChevronDown, ChevronUp, Database, Keyboard, ShieldCheck } from 'lucide-react';

const FAQS = [
  {
    q: 'How do I quickly search for an issue by ID?',
    a: 'Press Cmd+K (macOS) or Ctrl+K (Windows/Linux) from anywhere in BugPilot to open Global Search. Type an issue key like BUG-1001, a title keyword, or a project name.',
  },
  {
    q: 'How does the Kanban board update issue statuses?',
    a: 'Drag any card between Open, In Progress, In Review, Resolved, and Closed. The board updates optimistically and sends a PATCH request to /api/issues/:id to persist the change and log activity.',
  },
  {
    q: 'How do I connect BugPilot to a real MySQL database?',
    a: 'Import database/schema.sql into MySQL 8, set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, and JWT_SECRET environment variables, and run `mvn spring-boot:run` inside backend/.',
  },
  {
    q: 'What happens if I reopen a resolved bug?',
    a: 'Changing an issue status to Reopened clears the resolved timestamp, increments the reopened counter used in Reports & Analytics, and notifies the reporter.',
  },
];

const RBAC_MATRIX = [
  { role: 'Admin', view: 'Yes', create: 'Yes', edit: 'Yes', projects: 'Full', delete: 'Yes' },
  { role: 'Project Manager', view: 'Yes', create: 'Yes', edit: 'Yes', projects: 'Create & Edit', delete: 'Issues' },
  { role: 'Developer', view: 'Yes', create: 'Yes', edit: 'Yes', projects: 'View', delete: 'Own comments' },
  { role: 'Tester', view: 'Yes', create: 'Yes', edit: 'Yes', projects: 'View', delete: 'Own comments' },
  { role: 'Viewer', view: 'Yes', create: 'No', edit: 'No', projects: 'View', delete: 'No' },
];

export function HelpPage() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Help & Support</h1>
          <p className="page-desc">Keyboard shortcuts, role permissions, MySQL setup guidance, and common questions.</p>
        </div>
      </div>

      <div className="projects-grid" style={{ marginBottom: 20 }}>
        <div className="card card-pad">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Keyboard size={18} color="var(--primary)" />
            <h2 className="card-title">Keyboard Shortcuts</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { keys: '⌘K / Ctrl+K', desc: 'Open global search for issues and projects' },
              { keys: 'Esc', desc: 'Close active modal, dialog, or search overlay' },
              { keys: 'Tab / Shift+Tab', desc: 'Move keyboard focus through interactive controls' },
            ].map((item) => (
              <div key={item.keys} className="attachment-item">
                <span>{item.desc}</span>
                <span className="kbd">{item.keys}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-pad">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <Database size={18} color="var(--teal)" />
            <h2 className="card-title">MySQL Connection Checklist</h2>
          </div>
          <ol style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.8 }}>
            <li>Configure <span className="mono">DB_HOST</span>, <span className="mono">DB_PORT</span>, <span className="mono">DB_USER</span>, <span className="mono">DB_PASSWORD</span>, and <span className="mono">DB_NAME</span> in your environment.</li>
            <li>Set a strong <span className="mono">JWT_SECRET</span> (at least 32 characters) and <span className="mono">CLIENT_ORIGIN</span> for CORS.</li>
            <li>Import <span className="mono">database/schema.sql</span> into MySQL 8 and start the Spring Boot API with <span className="mono">mvn spring-boot:run</span>.</li>
            <li>Verify <span className="mono">GET /api/health</span> reports <span className="mono">&quot;dbMode&quot;: &quot;mysql&quot;</span>.</li>
          </ol>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={18} color="var(--purple)" />
            <h2 className="card-title">Role-Based Access Control Matrix</h2>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>View Workspace</th>
                <th>Create Issues</th>
                <th>Edit & Triage</th>
                <th>Manage Projects</th>
                <th>Delete</th>
              </tr>
            </thead>
            <tbody>
              {RBAC_MATRIX.map((r) => (
                <tr key={r.role}>
                  <td style={{ fontWeight: 600 }}>{r.role}</td>
                  <td>{r.view}</td>
                  <td>{r.create}</td>
                  <td>{r.edit}</td>
                  <td>{r.projects}</td>
                  <td>{r.delete}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="card-title">Frequently Asked Questions</h2></div>
        <div>
          {FAQS.map((item, idx) => {
            const expanded = openIdx === idx;
            return (
              <div key={item.q} style={{ borderBottom: idx < FAQS.length - 1 ? '1px solid var(--border)' : 'none' }}>
                <button
                  type="button"
                  onClick={() => setOpenIdx(expanded ? -1 : idx)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '15px 20px',
                    border: 'none',
                    background: 'transparent',
                    textAlign: 'left',
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: 'pointer',
                  }}
                >
                  <span>{item.q}</span>
                  {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>
                {expanded && (
                  <p style={{ padding: '0 20px 16px', color: 'var(--text-secondary)', fontSize: 13.5, lineHeight: 1.65 }}>
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
