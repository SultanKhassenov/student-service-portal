import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import { RoleBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import type { AuditLogEntry, Role, User } from '../types';

export function AdminPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [logPage, setLogPage] = useState(1);
  const [logTotalPages, setLogTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, logsRes] = await Promise.all([
        api.listUsers(),
        api.listAuditLogs(logPage),
      ]);
      setUsers(usersRes.data);
      setLogs(logsRes.data);
      setLogTotalPages(logsRes.meta.totalPages);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load admin console');
    } finally {
      setLoading(false);
    }
  }, [logPage]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleRoleChange(userId: number, role: Role) {
    try {
      await api.updateUser(userId, { role });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update role');
    }
  }

  async function handleToggleActive(u: User) {
    try {
      await api.updateUser(u.id, { isActive: !u.isActive });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update account status');
    }
  }

  if (loading) return <div className="state-box">Loading administration console...</div>;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>Administration &amp; Security Audit</h1>
          <p className="subtitle">Manage portal accounts, roles, and immutable security audit events</p>
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      <section className="card">
        <div className="card-header">
          <h2>User Directory ({users.length})</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>#{u.id}</td>
                  <td>{u.fullName}</td>
                  <td>{u.email}</td>
                  <td>{u.department ?? '—'}</td>
                  <td>
                    <select
                      value={u.role}
                      disabled={u.id === currentUser?.id}
                      onChange={(e) => void handleRoleChange(u.id, e.target.value as Role)}
                    >
                      <option value="student">student</option>
                      <option value="advisor">advisor</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>
                    <RoleBadge role={u.role} />{' '}
                    <span className={`badge ${u.isActive ? 'status-approved' : 'status-rejected'}`}>
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={u.id === currentUser?.id}
                      onClick={() => void handleToggleActive(u)}
                    >
                      {u.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Audit Trail</h2>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((entry) => (
                <tr key={entry.id}>
                  <td>{new Date(entry.createdAt).toLocaleString()}</td>
                  <td>{entry.actor?.fullName ?? 'System / Anonymous'}</td>
                  <td>
                    <code>{entry.action}</code>
                  </td>
                  <td>
                    {entry.entityType}
                    {entry.entityId ? ` #${entry.entityId}` : ''}
                  </td>
                  <td>
                    <code className="details-code">
                      {entry.details ? JSON.stringify(entry.details) : '—'}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={logPage <= 1}
            onClick={() => setLogPage((p) => p - 1)}
          >
            ← Previous
          </button>
          <span>
            Page {logPage} of {logTotalPages}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={logPage >= logTotalPages}
            onClick={() => setLogPage((p) => p + 1)}
          >
            Next →
          </button>
        </div>
      </section>
    </div>
  );
}
