import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { NewRequestModal } from '../components/NewRequestModal';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import type { Category, ServiceRequest } from '../types';
import { formatRelativeDate } from '../utils/workflow';

export function RequestsPage() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const { eventTick } = useOutletContext<{ eventTick: number }>();

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<ServiceRequest[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [status, setStatus] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState('');
  const [assignedToMe, setAssignedToMe] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    void api.listCategories().then((res) => setCategories(res.data));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 250);
    return () => clearTimeout(timer);
  }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.listRequests({
        page,
        pageSize: 8,
        status,
        categoryId,
        priority,
        q: debouncedQ,
        assignedToMe,
      });
      setItems(res.data);
      setTotalPages(res.meta.totalPages);
      setTotal(res.meta.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }, [page, status, categoryId, priority, debouncedQ, assignedToMe]);

  useEffect(() => {
    void load();
  }, [load, eventTick]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>{t('navRequests')}</h1>
          <p className="subtitle">
            {total} matching {total === 1 ? 'request' : 'requests'}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + {t('newRequest')}
        </button>
      </div>

      <div className="filters-bar card">
        <input
          type="search"
          placeholder="Search by title, description or student..."
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
          className="filter-search"
        />

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="in_review">In Review</option>
          <option value="needs_info">Needs Info</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="closed">Closed</option>
        </select>

        <select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Priorities</option>
          <option value="high">High</option>
          <option value="normal">Normal</option>
          <option value="low">Low</option>
        </select>

        {user?.role !== 'student' && (
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={assignedToMe}
              onChange={(e) => {
                setAssignedToMe(e.target.checked);
                setPage(1);
              }}
            />
            <span>Assigned to me</span>
          </label>
        )}
      </div>

      {loading ? (
        <div className="state-box">Loading service requests...</div>
      ) : error ? (
        <div className="state-box error">
          <p>{error}</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={load}>
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="state-box">
          <p>No service requests match the active filters.</p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setQ('');
              setStatus('');
              setCategoryId('');
              setPriority('');
              setAssignedToMe(false);
              setPage(1);
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Request</th>
                  <th>Student</th>
                  <th>Category</th>
                  <th>Advisor</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id}>
                    <td>#{r.id}</td>
                    <td>
                      <Link to={`/requests/${r.id}`} className="row-link">
                        {r.title}
                      </Link>
                      {r.isOverdue && <span className="overdue-tag">Overdue</span>}
                    </td>
                    <td>{r.student.fullName}</td>
                    <td>{r.category.name}</td>
                    <td>{r.advisor?.fullName ?? <span className="muted">Unassigned</span>}</td>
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

          <div className="pagination">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Previous
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        </div>
      )}

      {showCreate && (
        <NewRequestModal
          categories={categories}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            setPage(1);
            void load();
          }}
        />
      )}
    </div>
  );
}
