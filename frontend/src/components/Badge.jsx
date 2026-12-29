import { getPriorityTone, getRoleTone, getSeverityTone, getStatusTone } from '../utils/formatters.js';

export function StatusBadge({ value }) {
  return (
    <span className={`status-label ${getStatusTone(value)}`}>
      <span className="status-dot" aria-hidden="true" />
      {value}
    </span>
  );
}

export function PriorityBadge({ value }) {
  return (
    <span className={`status-label ${getPriorityTone(value)}`}>
      <span className="status-dot" aria-hidden="true" />
      {value}
    </span>
  );
}

export function SeverityBadge({ value }) {
  return (
    <span className={`status-label ${getSeverityTone(value)}`}>
      {value}
    </span>
  );
}

export function RoleBadge({ value }) {
  return (
    <span className={`status-label ${getRoleTone(value)}`}>
      {value}
    </span>
  );
}
