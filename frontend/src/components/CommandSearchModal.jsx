import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FolderKanban, Layers, Search, X } from 'lucide-react';
import { api } from '../services/api.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { PriorityBadge, StatusBadge } from './Badge.jsx';

export function CommandSearchModal({ open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const debounced = useDebounce(query, 180);
  const [results, setResults] = useState({ issues: [], projects: [], modules: [] });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults({ issues: [], projects: [], modules: [] });
      return undefined;
    }
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    if (!debounced.trim()) {
      setResults({ issues: [], projects: [], modules: [] });
      return;
    }
    setLoading(true);
    api.search(debounced)
      .then((res) => setResults({ issues: res.issues || [], projects: res.projects || [], modules: res.modules || [] }))
      .catch(() => setResults({ issues: [], projects: [], modules: [] }))
      .finally(() => setLoading(false));
  }, [debounced, open]);

  if (!open) return null;

  const go = (path) => {
    navigate(path);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      style={{ alignItems: 'flex-start', paddingTop: '10vh' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ maxWidth: 600 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px', borderBottom: '1px solid var(--border)' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search issues by ID (BUG-1001), title, label, or project..."
            style={{
              flex: 1,
              border: 'none',
              background: 'transparent',
              outline: 'none',
              fontSize: 14.5,
              color: 'var(--text-primary)',
            }}
          />
          <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={onClose} aria-label="Close search">
            <X size={16} />
          </button>
        </div>

        <div style={{ maxHeight: 400, overflowY: 'auto', padding: 10 }}>
          {loading && (
            <p style={{ padding: 16, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>Searching...</p>
          )}
          {!loading && !debounced.trim() && (
            <div style={{ padding: 18, color: 'var(--text-muted)', fontSize: 13 }}>
              Type a keyword such as <span className="mono">BUG-1001</span>, <span className="mono">webhook</span>, or <span className="mono">Payment</span> to jump directly to issues and projects.
            </div>
          )}
          {!loading && debounced.trim() && results.issues.length === 0 && results.projects.length === 0 && results.modules.length === 0 && (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No matching issues, projects, or modules found for &ldquo;{debounced}&rdquo;.
            </div>
          )}

          {results.projects.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)', padding: '6px 10px' }}>Projects</div>
              {results.projects.map((p) => (
                <button key={p.id} type="button" className="dropdown-item" onClick={() => go(`/projects/${p.id}`)}>
                  <FolderKanban size={15} color="var(--primary)" />
                  <span style={{ flex: 1, fontWeight: 500 }}>{p.name}</span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.projectKey}</span>
                </button>
              ))}
            </div>
          )}

          {results.modules.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)', padding: '6px 10px' }}>Modules</div>
              {results.modules.map((m) => (
                <button key={m.id} type="button" className="dropdown-item" onClick={() => go(`/modules/${m.id}`)}>
                  <Layers size={15} color={m.color || 'var(--primary)'} />
                  <span style={{ flex: 1, fontWeight: 500 }}>{m.name}</span>
                  <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {m.project?.projectKey ? `${m.project.projectKey} / ` : ''}{m.moduleKey}
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.issues.length > 0 && (
            <div>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-muted)', padding: '6px 10px' }}>Issues</div>
              {results.issues.map((issue) => (
                <button
                  key={issue.id}
                  type="button"
                  className="dropdown-item"
                  style={{ gap: 10, padding: '10px 10px' }}
                  onClick={() => go(`/issues/${issue.issueKey}`)}
                >
                  <span className="mono" style={{ fontSize: 12, color: 'var(--primary)', fontWeight: 600 }}>{issue.issueKey}</span>
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{issue.title}</span>
                  <PriorityBadge value={issue.priority} />
                  <StatusBadge value={issue.status} />
                  <ArrowRight size={14} color="var(--text-muted)" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
