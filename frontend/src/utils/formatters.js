export const ISSUE_STATUSES = ['Open', 'In Progress', 'In Review', 'Resolved', 'Closed', 'Reopened'];
export const BOARD_COLUMNS = ['Open', 'In Progress', 'In Review', 'Resolved', 'Closed'];
export const ISSUE_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
export const ISSUE_SEVERITIES = ['Blocker', 'Critical', 'Major', 'Minor', 'Trivial'];
export const ISSUE_TYPES = ['Bug', 'Feature', 'Task', 'Improvement'];
export const USER_ROLES = ['Admin', 'Project Manager', 'Developer', 'Tester', 'Viewer'];
export const PROJECT_STATUSES = ['Active', 'On Hold', 'Completed', 'Archived'];
export const SPRINT_STATUSES = ['Planned', 'Active', 'Completed'];

export function getStatusTone(status) {
  switch (status) {
    case 'Open': return 'tone-blue';
    case 'In Progress': return 'tone-indigo';
    case 'In Review': return 'tone-purple';
    case 'Resolved': return 'tone-green';
    case 'Closed': return 'tone-neutral';
    case 'Reopened': return 'tone-red';
    case 'Active': return 'tone-green';
    case 'On Hold': return 'tone-amber';
    case 'Completed': return 'tone-teal';
    case 'Archived': return 'tone-neutral';
    case 'Planned': return 'tone-blue';
    case 'Away': return 'tone-amber';
    case 'Invited': return 'tone-purple';
    case 'Inactive': return 'tone-neutral';
    default: return 'tone-neutral';
  }
}

export function getPriorityTone(priority) {
  switch (priority) {
    case 'Critical': return 'tone-red';
    case 'High': return 'tone-amber';
    case 'Medium': return 'tone-indigo';
    case 'Low': return 'tone-neutral';
    default: return 'tone-neutral';
  }
}

export function getSeverityTone(severity) {
  switch (severity) {
    case 'Blocker': return 'tone-red';
    case 'Critical': return 'tone-red';
    case 'Major': return 'tone-amber';
    case 'Minor': return 'tone-blue';
    case 'Trivial': return 'tone-neutral';
    default: return 'tone-neutral';
  }
}

export function getRoleTone(role) {
  switch (role) {
    case 'Admin': return 'tone-purple';
    case 'Project Manager': return 'tone-indigo';
    case 'Developer': return 'tone-blue';
    case 'Tester': return 'tone-teal';
    default: return 'tone-neutral';
  }
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase() || '?';
}

const AVATAR_BG = ['#556EE6', '#0F766E', '#4F46E5', '#2563EB', '#7C3AED', '#B45309'];

export function getAvatarColor(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_BG[Math.abs(hash) % AVATAR_BG.length];
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value.length === 10 ? `${value}T12:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function formatRelativeTime(value) {
  if (!value) return '';
  const diffSec = Math.floor((Date.now() - new Date(value).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return formatDate(value);
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function canEditIssues(role) {
  return ['Admin', 'Project Manager', 'Developer', 'Tester'].includes(role);
}

export function canManageProjects(role) {
  return ['Admin', 'Project Manager', 'SuperAdmin'].includes(role);
}
