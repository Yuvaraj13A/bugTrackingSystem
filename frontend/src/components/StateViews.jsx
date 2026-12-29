import { AlertTriangle, Inbox } from 'lucide-react';

export function EmptyState({ icon: Icon = Inbox, title, description, actionLabel, onAction }) {
  return (
    <div className="state-box">
      <div className="state-icon">
        <Icon size={20} />
      </div>
      <h3 style={{ fontSize: 15, fontWeight: 600 }}>{title}</h3>
      {description && (
        <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 380 }}>{description}</p>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary btn-sm" onClick={onAction} style={{ marginTop: 6 }}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong while loading data.', onRetry }) {
  return (
    <div className="state-box">
      <div className="state-icon" style={{ color: 'var(--danger)', background: 'var(--danger-soft)' }}>
        <AlertTriangle size={20} />
      </div>
      <h3 style={{ fontSize: 15, fontWeight: 600 }}>Unable to load data</h3>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 380 }}>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry} style={{ marginTop: 6 }}>
          Try again
        </button>
      )}
    </div>
  );
}

export function LoadingRows({ rows = 6 }) {
  return (
    <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 34, width: '100%' }} />
      ))}
    </div>
  );
}
