import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Student (Alexei)', role: 'student', email: 'student@university.edu', password: 'Password123!' },
  { label: 'Advisor (Dr. Rostova)', role: 'advisor', email: 'advisor@university.edu', password: 'Password123!' },
  { label: 'Admin (Marcus Vance)', role: 'admin', email: 'admin@university.edu', password: 'Password123!' },
];

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [demoOpen, setDemoOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setDemoOpen(false);
      }
    }
    if (demoOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [demoOpen]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ email, fullName, password, department: department || undefined });
      }
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        {mode === 'login' && (
          <div className="demo-popover-anchor" ref={popoverRef}>
            <button
              type="button"
              className={`icon-btn demo-key-btn ${demoOpen ? 'active' : ''}`}
              onClick={() => setDemoOpen((v) => !v)}
              title="Demo credentials"
              aria-label="Show demo credentials"
              aria-expanded={demoOpen}
            >
              <KeyRound size={17} />
            </button>

            {demoOpen && (
              <div className="popover-menu demo-popover" role="menu">
                <div className="popover-title">Quick Demo Credentials</div>
                <div className="demo-popover-list">
                  {DEMO_ACCOUNTS.map((acc) => (
                    <button
                      key={acc.email}
                      type="button"
                      className="popover-item demo-account-item"
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword(acc.password);
                        setError(null);
                        setDemoOpen(false);
                      }}
                    >
                      <span className="demo-acc-name">{acc.label}</span>
                      <span className="demo-acc-email">{acc.email}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="auth-header">
          <div className="auth-badge">UNIVERSITY PORTAL</div>
          <h1>{mode === 'login' ? 'Sign In to Student Services' : 'Create Student Account'}</h1>
          <p>HttpOnly JWT session authentication with role-based access control</p>
        </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError(null);
              setDemoOpen(false);
            }}
          >
            Register Student
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === 'register' && (
            <>
              <label className="form-field">
                <span>Full Name</span>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g., Elena Petrova"
                />
              </label>
              <label className="form-field">
                <span>Department (optional)</span>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Software Engineering"
                />
              </label>
            </>
          )}

          <label className="form-field">
            <span>University Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.edu"
            />
          </label>

          <label className="form-field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={mode === 'register' ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </label>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
