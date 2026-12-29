import { useEffect, useState } from 'react';
import { Bug, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../services/api.js';
import { Avatar } from '../components/Avatar.jsx';

export function AuthPage() {
  const { login, signInDemo, demoAvailable } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState([]);

  useEffect(() => {
    if (!demoAvailable) return;
    api.auth.demoAccounts()
      .then((res) => setDemoAccounts(res.accounts || []))
      .catch(() => setDemoAccounts([]));
  }, [demoAvailable]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
      showToast('Signed in to BugPilot.');
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (userId) => {
    setError('');
    setSubmitting(true);
    try {
      await signInDemo(userId);
      showToast('Signed into preview workspace.');
    } catch (err) {
      setError(err.message || 'Could not start demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-showcase">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="brand-mark" style={{ width: 38, height: 38 }}>
            <Bug size={20} />
          </span>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: 21, fontWeight: 700, color: '#FFFFFF' }}>
            BugPilot
          </span>
        </div>

        <div style={{ maxWidth: 440 }}>
          <h1 style={{ color: '#FFFFFF', fontSize: 34, lineHeight: 1.2, marginBottom: 16 }}>
            Ship reliable software with clear triage and fast feedback.
          </h1>
          <p style={{ color: '#A4B1C9', fontSize: 15, lineHeight: 1.65, marginBottom: 28 }}>
            Track bugs across every sprint, coordinate owners on the Kanban board, and measure resolution velocity from one shared workspace.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 14, color: '#D3DCF0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle2 size={17} color="#4FACFE" />
              <span>Normalized issue tracking with full reproduction context</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShieldCheck size={17} color="#4FACFE" />
              <span>Role-based access for Admin, PM, Developer, Tester, and Viewer</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Lock size={17} color="#4FACFE" />
              <span>Signed HTTP-only JWT sessions with bcrypt password hashing</span>
            </div>
          </div>
        </div>

        <p style={{ fontSize: 12.5, color: 'rgba(164, 177, 201, 0.65)' }}>
          Northstar Engineering · BugPilot Workspace
        </p>
      </div>

      <div className="auth-form-side">
        <div className="card auth-card">
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 22, fontWeight: 700 }}>
              Sign in to BugPilot
            </h2>
            <p style={{ fontSize: 13.5, color: 'var(--text-muted)', marginTop: 4 }}>
              Accounts are created by an administrator. Use the sign-in form below.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">Work Email</label>
              <input
                id="auth-email"
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
              />
            </div>

            {error && <div className="form-error">{error}</div>}

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', height: 40 }}>
              {submitting ? 'Please wait...' : 'Sign In'}
            </button>
          </form>

          {demoAvailable && demoAccounts.length > 0 && (
            <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10 }}>
                Quick Preview Sign-In (choose a role)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {demoAccounts.slice(0, 4).map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    className="demo-account-btn"
                    disabled={submitting}
                    onClick={() => handleDemo(acc.id)}
                  >
                    <Avatar user={acc} size={28} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{acc.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{acc.role} · {acc.title}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
