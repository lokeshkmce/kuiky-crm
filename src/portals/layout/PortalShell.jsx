import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, Outlet, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, X, PanelLeftClose, PanelLeftOpen, CheckCheck, ChevronDown, RefreshCw } from 'lucide-react';
import kuikyLogoDark from '../../crm/assets/kuiky-logo-dark.png';
import { usePortalStore } from '../context/PortalStoreContext';
import { useToast } from '../../crm/context/ToastContext';
import { initials } from '../../crm/utils/format';

/**
 * Shared responsive shell reused independently by Admin & Seller portals.
 * Uses existing Kuiky CRM design tokens & blue/navy styling.
 */
export default function PortalShell({
  portalLabel,
  scope, // 'admin' | 'seller'
  basePath,
  navGroups,
  user,
  onLogout,
  notifRoute,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  const { state, liveStatus, refreshLiveData, markNotifRead, markAllNotifsRead } = usePortalStore();
  const { showToast } = useToast();
  const scopedNotifs = state.notifications.filter((n) => n.scope === scope);
  const unreadCount = scopedNotifs.filter((n) => !n.read).length;

  useEffect(() => {
    const close = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handleLogout = () => {
    onLogout();
    navigate(`${basePath}/login`, { replace: true });
  };

  return (
    <div className="crm-shell">
      <div className={`crm-sidebar-backdrop ${mobileOpen ? 'mobile-open' : ''}`} onClick={() => setMobileOpen(false)} />
      <aside className={`crm-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="crm-sidebar-brand">
          <Link to={`${basePath}/dashboard`} className="crm-brand-link" onClick={() => setMobileOpen(false)}>
            {collapsed ? (
              <span className="crm-brand-mark">K</span>
            ) : (
              <img src={kuikyLogoDark} alt="Kuiky" className="crm-sidebar-logo-img" />
            )}
          </Link>
          <button className="crm-icon-btn dark crm-desktop-only" onClick={() => setCollapsed((c) => !c)} aria-label="Toggle sidebar">
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button className="crm-icon-btn dark crm-mobile-only" onClick={() => setMobileOpen(false)} aria-label="Close menu">
            <X size={16} />
          </button>
        </div>

        <nav className="crm-sidebar-nav" aria-label={`${portalLabel} navigation`}>
          {navGroups.map((group) => (
            <div className="crm-nav-group" key={group.label}>
              {!collapsed && <div className="crm-nav-group-label">{group.label}</div>}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) => `crm-nav-item ${isActive ? 'active' : ''}`}
                  >
                    <Icon size={18} style={{ flexShrink: 0 }} />
                    {!collapsed && <span>{item.label}</span>}
                    {!collapsed && item.badge ? (
                      <span className={`crm-nav-badge ${item.badgeDanger ? 'danger' : ''}`}>{item.badge}</span>
                    ) : null}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {!collapsed && (
          <div className="crm-sidebar-footer">
            <span>{liveStatus.state === 'live' ? 'Live API · /kukiy/' : liveStatus.state === 'syncing' ? 'Connecting…' : 'API Error'}</span>
            <span style={{ color: liveStatus.state === 'live' ? '#34d399' : liveStatus.state === 'syncing' ? '#60a5fa' : '#f87171', fontWeight: 600 }}>
              ● {liveStatus.state === 'live' ? 'Live' : liveStatus.state === 'syncing' ? 'Sync' : 'Offline'}
            </span>
          </div>
        )}
      </aside>

      <div className={`crm-main ${collapsed ? 'collapsed' : ''}`}>
        <header className="crm-topbar">
          <div className="crm-topbar-left">
            <button className="crm-icon-btn crm-mobile-only" onClick={() => setMobileOpen(true)} aria-label="Open menu">
              <Menu size={18} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span className="crm-badge crm-badge-dark">{portalLabel}</span>
              <span className="crm-desktop-only" style={{ fontSize: 13, color: '#64748b' }}>
                {user?.storeName || 'Kuiky Marketplace'}
              </span>
            </div>
          </div>

          <div className="crm-topbar-right">
            <button
              className="crm-icon-btn"
              onClick={async () => {
                await refreshLiveData();
                showToast('Synced live data from /kukiy/.', 'success');
              }}
              title={`Refresh live API (${liveStatus.baseUrl})`}
              aria-label="Refresh live data"
            >
              <RefreshCw
                size={16}
                style={{
                  animation: liveStatus.state === 'syncing' ? 'crm-spin 0.9s linear infinite' : undefined,
                  color: liveStatus.state === 'error' ? '#dc2626' : '#2563eb',
                }}
              />
            </button>
            <div className="crm-popover-wrap" ref={notifRef}>
              <button className="crm-icon-btn" onClick={() => setNotifOpen((o) => !o)} aria-label="Notifications">
                <Bell size={18} />
                {unreadCount > 0 && <span className="crm-dot-badge" />}
              </button>
              {notifOpen && (
                <div className="crm-popover wide">
                  <div style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: 13.5 }}>Notifications ({unreadCount})</strong>
                    <button className="crm-btn crm-btn-ghost crm-btn-sm" onClick={() => markAllNotifsRead(scope)}>
                      <CheckCheck size={14} /> Mark all
                    </button>
                  </div>
                  <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                    {scopedNotifs.map((n) => (
                      <button
                        key={n.id}
                        className="crm-popover-item"
                        style={{
                          flexDirection: 'column',
                          alignItems: 'flex-start',
                          gap: 2,
                          background: n.read ? '#fff' : '#eff6ff',
                          borderBottom: '1px solid #f1f5f9',
                        }}
                        onClick={() => {
                          markNotifRead(n.id);
                          setNotifOpen(false);
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: 12.5 }}>{n.title}</span>
                        <span style={{ color: '#64748b', fontSize: 12 }}>{n.body}</span>
                        <span style={{ color: '#94a3b8', fontSize: 11 }}>{n.time}</span>
                      </button>
                    ))}
                  </div>
                  {notifRoute && (
                    <div style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>
                      <button
                        className="crm-btn crm-btn-ghost crm-btn-sm"
                        style={{ width: '100%' }}
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(notifRoute);
                        }}
                      >
                        View all notifications
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="crm-popover-wrap" ref={profileRef}>
              <button
                onClick={() => setProfileOpen((o) => !o)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '4px 10px 4px 4px',
                  borderRadius: 999,
                  border: '1px solid #e2e8f0',
                  background: '#fff',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <span className="crm-avatar">{initials(user?.name)}</span>
                <span className="crm-desktop-only" style={{ textAlign: 'left', lineHeight: 1.15 }}>
                  <span style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#0f172a' }}>{user?.name}</span>
                  <span style={{ display: 'block', fontSize: 11, color: '#64748b' }}>{user?.email}</span>
                </span>
                <ChevronDown size={14} color="#64748b" />
              </button>
              {profileOpen && (
                <div className="crm-popover" style={{ width: 220 }}>
                  <div style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5 }}>{user?.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{user?.email}</div>
                  </div>
                  <div style={{ padding: 6 }}>
                    <button
                      className="crm-popover-item"
                      style={{ color: '#dc2626', fontWeight: 600 }}
                      onClick={handleLogout}
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="crm-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
