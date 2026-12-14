import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, Mail, Shield, UserCheck } from 'lucide-react';
import { api } from '../api/client';
import { RoleBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import type { PortalStats } from '../types';

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfilePage() {
  const { user } = useAuth();
  const { t } = usePreferences();
  const [stats, setStats] = useState<PortalStats | null>(null);

  useEffect(() => {
    void api.getStats().then((res) => setStats(res.data)).catch(() => {});
  }, []);

  if (!user) return null;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>{t('profileTitle')}</h1>
          <p className="subtitle">{t('profileSub')}</p>
        </div>
        <Link to="/settings" className="btn btn-secondary btn-sm">
          {t('menuSettings')}
        </Link>
      </div>

      <section className="card profile-hero-card">
        <div className="profile-avatar-lg">{getInitials(user.fullName)}</div>
        <div className="profile-hero-info">
          <div className="profile-name-row">
            <h2>{user.fullName}</h2>
            <RoleBadge role={user.role} />
          </div>
          <p className="subtitle">{user.email}</p>
        </div>
      </section>

      <div className="two-col-grid">
        <section className="card">
          <div className="card-header">
            <h2>Account Details</h2>
          </div>
          <dl className="profile-details-list">
            <div className="profile-detail-row">
              <dt><Mail size={15} /> University Email</dt>
              <dd>{user.email}</dd>
            </div>
            <div className="profile-detail-row">
              <dt><Building2 size={15} /> Department / Program</dt>
              <dd>{user.department || 'Not specified'}</dd>
            </div>
            <div className="profile-detail-row">
              <dt><Shield size={15} /> Access Role</dt>
              <dd style={{ textTransform: 'capitalize' }}>{user.role}</dd>
            </div>
            <div className="profile-detail-row">
              <dt><UserCheck size={15} /> Account ID</dt>
              <dd>#{user.id}</dd>
            </div>
            <div className="profile-detail-row">
              <dt><CheckCircle2 size={15} /> Status</dt>
              <dd><span className="badge status-approved">Active</span></dd>
            </div>
          </dl>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Activity Summary</h2>
          </div>
          {stats ? (
            <div className="kpi-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="kpi-card">
                <span className="kpi-label">Total Requests</span>
                <strong className="kpi-value">{stats.total}</strong>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Open</span>
                <strong className="kpi-value">{stats.open}</strong>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">Approved</span>
                <strong className="kpi-value">{stats.byStatus.approved}</strong>
              </div>
              <div className="kpi-card">
                <span className="kpi-label">SLA Overdue</span>
                <strong className="kpi-value">{stats.overdue}</strong>
              </div>
            </div>
          ) : (
            <p className="muted">Loading activity summary...</p>
          )}
        </section>
      </div>
    </div>
  );
}
