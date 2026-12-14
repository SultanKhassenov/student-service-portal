import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { usePortalEvents } from '../hooks/usePortalEvents';
import { LANG_LABELS, type Lang } from '../i18n/translations';
import { getInitials } from '../pages/ProfilePage';
import type { PortalEvent } from '../types';
import { formatRelativeDate } from '../utils/workflow';

interface NotificationItem {
  id: string;
  requestId: number;
  title: string;
  timestamp: string;
  read: boolean;
}

export function Layout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, lang, setLang, liveToasts, t } = usePreferences();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [liveNotice, setLiveNotice] = useState<string | null>(null);
  const [eventTick, setEventTick] = useState(0);

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [openMenu, setOpenMenu] = useState<'notif' | 'lang' | 'user' | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (openMenu && shellRef.current && !(e.target as HTMLElement).closest('.popover-scope')) {
        setOpenMenu(null);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenu]);

  const handleEvent = useCallback(
    (ev: PortalEvent) => {
      setEventTick((tick) => tick + 1);
      const label = `${ev.type.replace('.', ' ')} (#${ev.requestId})`;
      setNotifications((prev) => [
        {
          id: `${ev.timestamp}-${ev.requestId}-${Math.random()}`,
          requestId: ev.requestId,
          title: label,
          timestamp: ev.timestamp,
          read: false,
        },
        ...prev.slice(0, 14),
      ]);

      if (liveToasts) {
        setLiveNotice(`Live update: ${label}`);
        setTimeout(() => setLiveNotice(null), 4000);
      }
    },
    [liveToasts],
  );

  usePortalEvents(Boolean(user), handleEvent);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function handleLogout() {
    setOpenMenu(null);
    await logout();
    navigate('/login');
  }

  return (
    <div className="app-shell" ref={shellRef}>
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''} ${collapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-row">
            <div className="brand-copy">
              <div className="brand-title">{t('portalTitle')}</div>
              <div className="brand-sub">{t('portalSub')}</div>
            </div>
            <button
              type="button"
              className="icon-btn sidebar-collapse-btn"
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose size={18} />
            </button>
          </div>
        </div>

        <nav className="sidebar-nav" onClick={() => setMobileOpen(false)}>
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={16} />
            <span>{t('navDashboard')}</span>
          </NavLink>
          <NavLink to="/requests" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <FileText size={16} />
            <span>{t('navRequests')}</span>
          </NavLink>
          {user?.role === 'admin' && (
            <>
              <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <ShieldCheck size={16} />
                <span>{t('navAdmin')}</span>
              </NavLink>
              <a href="/api/docs" target="_blank" rel="noreferrer" className="nav-link">
                <ExternalLink size={16} />
                <span>{t('navSwagger')}</span>
              </a>
            </>
          )}
        </nav>

        <div className="sidebar-footer popover-scope">
          {user && (
            <div className="user-card-wrap">
              {openMenu === 'user' && (
                <div className="popover-menu user-popup-menu" role="menu">
                  <button
                    type="button"
                    className="popover-item"
                    onClick={() => {
                      setOpenMenu(null);
                      setMobileOpen(false);
                      navigate('/profile');
                    }}
                  >
                    <UserIcon size={15} />
                    <span>{t('menuProfile')}</span>
                  </button>
                  <button
                    type="button"
                    className="popover-item"
                    onClick={() => {
                      setOpenMenu(null);
                      setMobileOpen(false);
                      navigate('/settings');
                    }}
                  >
                    <Settings size={15} />
                    <span>{t('menuSettings')}</span>
                  </button>
                  <div className="popover-divider" />
                  <button type="button" className="popover-item danger" onClick={handleLogout}>
                    <LogOut size={15} />
                    <span>{t('menuLogout')}</span>
                  </button>
                </div>
              )}

              <div className="user-card">
                <div className="user-avatar">{getInitials(user.fullName)}</div>
                <div className="user-info">
                  <div className="user-name" title={user.fullName}>
                    {user.fullName}
                  </div>
                  <div className="user-role-sub">{user.role}</div>
                </div>
                <button
                  type="button"
                  className="icon-btn user-kebab-btn"
                  onClick={() => setOpenMenu((m) => (m === 'user' ? null : 'user'))}
                  aria-label="Account menu"
                  aria-expanded={openMenu === 'user'}
                >
                  <MoreVertical size={17} />
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {mobileOpen && <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />}

      <div className="main-area">
        <header className="topbar">
          {collapsed && (
            <button
              type="button"
              className="icon-btn desktop-expand-btn"
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen size={18} />
            </button>
          )}
          <button
            type="button"
            className="icon-btn mobile-menu-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation"
          >
            <Menu size={19} />
          </button>
          <div className="topbar-title">{t('topbarTitle')}</div>

          <div className="topbar-right">
            {/* Notifications */}
            <div className="popover-anchor popover-scope">
              <button
                type="button"
                className={`icon-btn topbar-icon-btn ${openMenu === 'notif' ? 'active' : ''}`}
                onClick={() => setOpenMenu((m) => (m === 'notif' ? null : 'notif'))}
                aria-label={t('notifications')}
                title={t('notifications')}
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </button>

              {openMenu === 'notif' && (
                <div className="popover-menu topbar-popover notif-popover">
                  <div className="popover-header-row">
                    <span>{t('notifications')}</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="text-link-btn"
                        onClick={() =>
                          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                        }
                      >
                        {t('markAllRead')}
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <div className="popover-empty">{t('noNotifications')}</div>
                  ) : (
                    <div className="notif-list">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          className={`popover-item notif-item ${n.read ? '' : 'unread'}`}
                          onClick={() => {
                            setNotifications((prev) =>
                              prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)),
                            );
                            setOpenMenu(null);
                            navigate(`/requests/${n.requestId}`);
                          }}
                        >
                          <span className="notif-title">{n.title}</span>
                          <span className="notif-time">{formatRelativeDate(n.timestamp)}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Language Switcher */}
            <div className="popover-anchor popover-scope">
              <button
                type="button"
                className={`icon-btn topbar-icon-btn lang-btn ${openMenu === 'lang' ? 'active' : ''}`}
                onClick={() => setOpenMenu((m) => (m === 'lang' ? null : 'lang'))}
                aria-label="Select language"
                title="Language"
              >
                <Globe size={17} />
                <span className="lang-code">{LANG_LABELS[lang]}</span>
              </button>

              {openMenu === 'lang' && (
                <div className="popover-menu topbar-popover lang-popover">
                  {(
                    [
                      { code: 'en', label: 'English' },
                      { code: 'kz', label: 'Қазақша' },
                      { code: 'ru', label: 'Русский' },
                    ] as Array<{ code: Lang; label: string }>
                  ).map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      className="popover-item"
                      onClick={() => {
                        setLang(item.code);
                        setOpenMenu(null);
                      }}
                    >
                      <span>{item.label}</span>
                      {lang === item.code && <Check size={14} style={{ marginLeft: 'auto' }} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Theme Switcher */}
            <button
              type="button"
              className="icon-btn topbar-icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
              title={theme === 'dark' ? t('themeLight') : t('themeDark')}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        <main className="page-content">
          {liveNotice && (
            <div className="toast-banner" role="status" aria-live="polite">
              {liveNotice}
            </div>
          )}
          <Outlet context={{ eventTick }} />
        </main>
      </div>
    </div>
  );
}
