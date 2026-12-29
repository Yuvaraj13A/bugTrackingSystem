import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { formatRelativeTime } from '../utils/formatters.js';
import { EmptyState } from '../components/StateViews.jsx';

export function NotificationsPage() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markRead, markAllRead } = useWorkspace();
  const [filter, setFilter] = useState('all');

  const items = filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const openItem = async (n) => {
    if (!n.isRead) await markRead(n.id);
    if (n.issueKey) navigate(`/issues/${n.issueKey}`);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-desc">Stay up to date with assignments, status transitions, comments, and approaching deadlines.</p>
        </div>
        <div className="page-actions">
          <div className="segmented">
            <button type="button" className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
              All ({notifications.length})
            </button>
            <button type="button" className={filter === 'unread' ? 'active' : ''} onClick={() => setFilter('unread')}>
              Unread ({unreadCount})
            </button>
          </div>
          {unreadCount > 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={markAllRead}>
              <CheckCircle2 size={15} /> Mark all as read
            </button>
          )}
        </div>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        {items.length === 0 ? (
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description="When teammates assign issues, comment, or move statuses, updates will appear here."
          />
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`notif-item ${n.isRead ? '' : 'unread'}`}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', gap: 16 }}
              onClick={() => openItem(n)}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
                <span className="notif-title">{n.title}</span>
                <span className="notif-msg">{n.message}</span>
                <span className="notif-time">
                  {formatRelativeTime(n.createdAt)}
                  {n.issueKey ? ` · ${n.issueKey}` : ''}
                </span>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={(e) => { e.stopPropagation(); markRead(n.id); }}
                >
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
