import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Bell, Menu, LogOut, Shield, Store, LayoutGrid, ChevronDown, CheckCheck, RefreshCw } from 'lucide-react';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useCrmStore } from '../context/CrmStoreContext';
import { useToast } from '../context/ToastContext';
import { isFoodCategory } from '../services/kuikyApi';
import { initials, formatDateTime } from '../utils/format';

export default function CrmTopbar({ onOpenMobile }) {
  const { user, role, logout } = useCrmAuth();
  const { data, counts, liveStatus, refreshLiveData, markNotificationRead, markAllNotificationsRead } = useCrmStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits = [];
    data.orders.forEach((o) => {
      if (o.id.toLowerCase().includes(q)) {
        hits.push({ type: 'Order', label: o.id, sub: `${o.order_type} · ${o.status}`, to: `/crm/orders/${o.id}` });
      }
    });
    data.customers.forEach((c) => {
      if (c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.email.toLowerCase().includes(q)) {
        hits.push({ type: 'Customer', label: c.name, sub: c.phone, to: `/crm/customers/${c.id}` });
      }
    });
    data.profiles.forEach((p) => {
      if (p.shop_name.toLowerCase().includes(q) || p.owner_name.toLowerCase().includes(q)) {
        const isFood = isFoodCategory(p.category_id, p.category_name);
        hits.push({
          type: isFood ? 'Restaurant' : 'Seller',
          label: p.shop_name,
          sub: p.email,
          to: isFood ? `/crm/restaurants/${p.id}` : `/crm/sellers/${p.id}`,
        });
      }
    });
    data.products.forEach((pr) => {
      if (pr.name.toLowerCase().includes(q) || pr.sku_prefix.toLowerCase().includes(q)) {
        const isFood = isFoodCategory(pr.category_id, pr.category_name);
        hits.push({
          type: isFood ? 'Dish' : 'Product',
          label: pr.name,
          sub: `${pr.shop_name} · ${pr.sku_prefix}`,
          to: isFood ? `/crm/food/${pr.id}` : `/crm/products/${pr.id}`,
        });
      }
    });
    return hits.slice(0, 8);
  }, [query, data]);

  return (
    <header className="crm-topbar">
      <div className="crm-topbar-left">
        <button className="crm-icon-btn crm-mobile-only" onClick={onOpenMobile} aria-label="Open menu">
          <Menu size={18} />
        </button>

        <div className="crm-global-search" ref={searchRef}>
          <Search size={16} />
          <input
            type="text"
            placeholder="Search Order #, phone, SKU, seller, dish…"
            value={query}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setQuery(e.target.value)}
          />
          {searchFocused && query.trim() && (
            <div className="crm-search-dropdown">
              {searchResults.length === 0 ? (
                <div style={{ padding: 14, textAlign: 'center', fontSize: 13, color: '#64748b' }}>
                  No matches for “{query}”
                </div>
              ) : (
                searchResults.map((hit, idx) => (
                  <div
                    key={idx}
                    className="crm-search-hit"
                    onClick={() => {
                      navigate(hit.to);
                      setSearchFocused(false);
                      setQuery('');
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{hit.label}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{hit.sub}</div>
                    </div>
                    <span className="crm-badge crm-badge-neutral">{hit.type}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="crm-topbar-right">
        <button
          className="crm-icon-btn"
          onClick={async () => {
            await refreshLiveData();
            showToast('Synced latest data from Kuiky API.', 'success');
          }}
          title={`Sync live API (${liveStatus.baseUrl})`}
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

        <span className="crm-badge crm-badge-dark crm-desktop-only" title="Current active role">
          <Shield size={11} /> {role?.name}
        </span>

        {/* Notifications */}
        <div className="crm-popover-wrap" ref={notifRef}>
          <button className="crm-icon-btn" onClick={() => setNotifOpen((o) => !o)} aria-label="Notifications">
            <Bell size={18} />
            {counts.unreadNotifications > 0 && <span className="crm-dot-badge" />}
          </button>
          {notifOpen && (
            <div className="crm-popover wide">
              <div
                style={{
                  padding: '12px 14px',
                  borderBottom: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <strong style={{ fontSize: 13.5 }}>Alerts ({counts.unreadNotifications} unread)</strong>
                <button
                  className="crm-btn crm-btn-ghost crm-btn-sm"
                  onClick={() => {
                    markAllNotificationsRead();
                    showToast('All alerts marked read.', 'success');
                  }}
                >
                  <CheckCheck size={14} /> Mark all
                </button>
              </div>
              <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                {data.notifications.slice(0, 6).map((n) => (
                  <button
                    key={n.id}
                    className="crm-popover-item"
                    style={{
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: 3,
                      borderBottom: '1px solid #f1f5f9',
                      background: n.is_read ? '#fff' : '#fefce8',
                    }}
                    onClick={() => {
                      markNotificationRead(n.id);
                      setNotifOpen(false);
                      if (n.link) navigate(n.link);
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: 12.5 }}>{n.title}</span>
                    <span style={{ color: '#64748b', fontSize: 12 }}>{n.body}</span>
                    <span style={{ color: '#94a3b8', fontSize: 11 }}>{formatDateTime(n.created_at)}</span>
                  </button>
                ))}
              </div>
              <div style={{ padding: 8, borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
                <button
                  className="crm-btn crm-btn-ghost crm-btn-sm"
                  style={{ width: '100%' }}
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/crm/notifications');
                  }}
                >
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Profile & RBAC Switcher */}
        <div className="crm-popover-wrap" ref={profileRef}>
          <button
            onClick={() => setProfileOpen((o) => !o)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              padding: '4px 10px 4px 4px',
              borderRadius: 999,
              border: '1px solid #e2e8f0',
              background: '#fff',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <span className="crm-avatar">{initials(user?.full_name)}</span>
            <span className="crm-desktop-only" style={{ textAlign: 'left', lineHeight: 1.15 }}>
              <span style={{ display: 'block', fontSize: 12.5, fontWeight: 600, color: '#0f172a' }}>
                {user?.full_name}
              </span>
              <span style={{ display: 'block', fontSize: 11, color: '#64748b' }}>
                {role?.short} · {user?.username}
              </span>
            </span>
            <ChevronDown size={14} color="#64748b" />
          </button>

          {profileOpen && (
            <div className="crm-popover" style={{ width: 240 }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid #e2e8f0' }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{user?.full_name}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>{user?.email}</div>
                <span className="crm-badge crm-badge-dark">
                  <Shield size={11} /> Super Admin
                </span>
              </div>
              <div style={{ borderTop: '1px solid #e2e8f0', padding: '6px 0' }}>
                <div style={{ padding: '4px 14px', fontSize: 10.5, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Static Portals (APK)
                </div>
                <button
                  className="crm-popover-item"
                  onClick={() => { setProfileOpen(false); navigate('/admin/login'); }}
                >
                  <Shield size={15} color="#2563eb" /> Admin Portal Login
                </button>
                <button
                  className="crm-popover-item"
                  onClick={() => { setProfileOpen(false); navigate('/seller/login'); }}
                >
                  <Store size={15} color="#059669" /> Seller Portal Login
                </button>
                <button
                  className="crm-popover-item"
                  onClick={() => { setProfileOpen(false); navigate('/portals'); }}
                >
                  <LayoutGrid size={15} color="#64748b" /> Open Portal Switcher
                </button>
              </div>
              <div style={{ borderTop: '1px solid #e2e8f0', padding: 6 }}>
                <button
                  className="crm-popover-item"
                  style={{ color: '#dc2626', fontWeight: 600 }}
                  onClick={() => {
                    logout();
                    navigate('/crm/login');
                  }}
                >
                  <LogOut size={15} /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
