-- ============================================================
-- BugPilot - Initial Seed Script (MySQL 8.0+)
-- NOTE: User accounts should be registered via POST /api/auth/register
-- (or invited by an Admin via POST /api/users) so passwords are hashed with BCrypt.
-- ============================================================

USE bugpilot;

INSERT IGNORE INTO labels (id, name, color) VALUES
  (1, 'Backend', '#556EE6'),
  (2, 'Frontend', '#4FACFE'),
  (3, 'Security', '#DC2626'),
  (4, 'Performance', '#D97706'),
  (5, 'UI/UX', '#7C3AED'),
  (6, 'Database', '#0F766E'),
  (7, 'API', '#2563EB'),
  (8, 'Regression', '#BE123C');

INSERT IGNORE INTO workspace_settings (
  id, workspace_name, workspace_slug, default_issue_type,
  default_priority, default_severity, default_assignee_rule,
  issue_key_prefix, require_repro_steps, auto_close_days, workflow_statuses
) VALUES (
  1,
  'Northstar Engineering',
  'northstar-engineering',
  'Bug',
  'Medium',
  'Major',
  'Project Owner',
  'BUG',
  0,
  14,
  JSON_ARRAY('Open', 'In Progress', 'In Review', 'Resolved', 'Closed', 'Reopened')
);
