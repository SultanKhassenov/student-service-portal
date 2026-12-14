import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import type { PortalStats, ServiceRequest } from '../types';
import { formatRelativeDate, STATUS_LABELS } from '../utils/workflow';

export function DashboardPage() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const { eventTick } = useOutletContext<{ eventTick: number }>();
  const [stats, setStats] = useState<PortalStats | null>(null);
  const [recent, setRecent] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [statsRes, reqRes] = await Promise.all([
        api.getStats(),
        api.listRequests({ page: 1, pageSize: 5 }),
      ]);
      setStats(statsRes.data);
      setRecent(reqRes.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, eventTick]);

  if (loading) return <div className="state-box">Loading dashboard metrics...</div>;
  if (error) {
    return (
      <div className="state-box error">
        <p>{error}</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={load}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>{t('welcomeBack')}, {user?.fullName}</h1>
          <p className="subtitle">
            {user?.role === 'student'
              ? 'Track your university service requests, SLA deadlines, and advisor feedback.'
              : 'Monitor incoming student requests, SLA compliance, and departmental workload.'}
          </p>
        </div>
        <Link to="/requests" className="btn btn-primary">
          {t('openExplorer')} →
        </Link>
      </div>

      {stats && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <span className="kpi-label">Total Requests</span>
              <strong className="kpi-value">{stats.total}</strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Open in Queue</span>
              <strong className="kpi-value">{stats.open}</strong>
            </div>
            <div className={`kpi-card ${stats.overdue > 0 ? 'kpi-danger' : ''}`}>
              <span className="kpi-label">SLA Overdue</span>
              <strong className="kpi-value">{stats.overdue}</strong>
            </div>
            <div className="kpi-card">
              <span className="kpi-label">Avg Resolution</span>
              <strong className="kpi-value">
                {stats.avgResolutionHours !== null ? `${stats.avgResolutionHours}h` : '—'}
              </strong>
            </div>
          </div>

          <div className="two-col-grid">
            <section className="card">
              <div className="card-header">
                <h2>Status Breakdown</h2>
              </div>
              <div className="status-bars">
                {Object.entries(stats.byStatus).map(([key, count]) => {
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  return (
                    <div key={key} className="bar-row">
                      <div className="bar-label">
                        <span>{STATUS_LABELS[key as keyof typeof STATUS_LABELS]}</span>
                        <strong>{count}</strong>
                      </div>
                      <div className="bar-track">
                        <div className={`bar-fill status-${key}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card">
              <div className="card-header">
                <h2>By Service Category</h2>
              </div>
              <ul className="category-list">
                {stats.byCategory.map((c) => (
                  <li key={c.id} className="category-row">
                    <span>{c.name}</span>
                    <span className="badge">{c.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}

      <section className="card">
        <div className="card-header">
          <h2>Recent Activity</h2>
          <Link to="/requests" className="text-link">
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="empty-text">No service requests yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => (
                  <tr key={r.id}>
                    <td>#{r.id}</td>
                    <td>
                      <Link to={`/requests/${r.id}`} className="row-link">
                        {r.title}
                      </Link>
                      {r.isOverdue && <span className="overdue-tag">SLA Overdue</span>}
                    </td>
                    <td>{r.category.name}</td>
                    <td>
                      <PriorityBadge priority={r.priority} />
                    </td>
                    <td>
                      <StatusBadge status={r.status} />
                    </td>
                    <td>{formatRelativeDate(r.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
