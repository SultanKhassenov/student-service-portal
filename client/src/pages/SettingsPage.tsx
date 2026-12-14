import { useState, type FormEvent } from 'react';
import { Bell, Globe, Lock, Moon, Sun } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { usePreferences } from '../context/PreferencesContext';
import type { Lang } from '../i18n/translations';

export function SettingsPage() {
  const { theme, setTheme, lang, setLang, liveToasts, setLiveToasts, t } = usePreferences();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setSuccess('Password updated successfully and logged in audit trail.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update password');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <h1>{t('settingsTitle')}</h1>
          <p className="subtitle">{t('settingsSub')}</p>
        </div>
      </div>

      <div className="two-col-grid">
        <section className="card">
          <div className="card-header">
            <h2>
              <Lock size={16} style={{ verticalAlign: '-3px', marginRight: 6 }} />
              {t('changePassword')}
            </h2>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handlePasswordSubmit} className="page-stack" style={{ gap: 12 }}>
            <label className="form-field">
              <span>{t('currentPassword')}</span>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </label>

            <label className="form-field">
              <span>{t('newPassword')}</span>
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </label>

            <label className="form-field">
              <span>{t('confirmPassword')}</span>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>

            <div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? 'Saving...' : t('savePassword')}
              </button>
            </div>
          </form>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>{t('interfacePrefs')}</h2>
          </div>

          <div className="settings-list">
            <div className="setting-row">
              <div>
                <strong>
                  {theme === 'dark' ? <Moon size={15} /> : <Sun size={15} />} Appearance Theme
                </strong>
                <p className="subtitle">Choose between light and dark color scheme</p>
              </div>
              <div className="segmented-control">
                <button
                  type="button"
                  className={`seg-btn ${theme === 'light' ? 'active' : ''}`}
                  onClick={() => setTheme('light')}
                >
                  Light
                </button>
                <button
                  type="button"
                  className={`seg-btn ${theme === 'dark' ? 'active' : ''}`}
                  onClick={() => setTheme('dark')}
                >
                  Dark
                </button>
              </div>
            </div>

            <div className="setting-row">
              <div>
                <strong><Globe size={15} /> Interface Language</strong>
                <p className="subtitle">Switch portal navigation and headings</p>
              </div>
              <div className="segmented-control">
                {(['en', 'kz', 'ru'] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    className={`seg-btn ${lang === code ? 'active' : ''}`}
                    onClick={() => setLang(code)}
                  >
                    {code.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="setting-row">
              <div>
                <strong><Bell size={15} /> Live Toast Alerts</strong>
                <p className="subtitle">Show floating toast banners when real-time updates arrive</p>
              </div>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={liveToasts}
                  onChange={(e) => setLiveToasts(e.target.checked)}
                />
                <span>{liveToasts ? 'Enabled' : 'Muted'}</span>
              </label>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
