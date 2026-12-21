import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Store,
  UtensilsCrossed,
  Package,
  Soup,
  ShoppingBag,
  CreditCard,
  Headphones,
  BarChart3,
  Bell,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useCrmStore } from '../context/CrmStoreContext';
import kuikyLogoDark from '../assets/kuiky-logo-dark.png';

export default function CrmSidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const { can } = useCrmAuth();
  const { counts, liveStatus } = useCrmStore();

  const groups = [
    {
      label: 'Overview',
      items: [
        { to: '/crm/dashboard', label: 'Dashboard', icon: LayoutDashboard, allow: 'dashboard.view' },
      ],
    },
    {
      label: 'Marketplace',
      items: [
        { to: '/crm/customers', label: 'Customers', icon: Users, allow: ['customers.view', 'customers.view_masked'] },
        {
          to: '/crm/sellers',
          label: 'Sellers',
          icon: Store,
          allow: 'sellers.view',
          badge: counts.pendingSellerApprovals || null,
        },
        {
          to: '/crm/restaurants',
          label: 'Restaurants',
          icon: UtensilsCrossed,
          allow: 'restaurants.view',
          badge: counts.pendingRestaurantApprovals || null,
        },
        {
          to: '/crm/products',
          label: 'Products',
          icon: Package,
          allow: 'products.view',
          badge: counts.lowStockCount || null,
          badgeDanger: true,
        },
        { to: '/crm/food', label: 'Food Menu', icon: Soup, allow: 'food.view' },
      ],
    },
    {
      label: 'Operations',
      items: [
        {
          to: '/crm/orders',
          label: 'Orders',
          icon: ShoppingBag,
          allow: ['orders.view', 'orders.view_retail', 'orders.view_food'],
          badge: counts.pendingOrders || null,
        },
        {
          to: '/crm/payments',
          label: 'Payments & Finance',
          icon: CreditCard,
          allow: ['payments.view', 'payments.view_masked', 'refunds.view', 'refunds.request', 'payouts.view'],
        },
        {
          to: '/crm/support',
          label: 'Support Helpdesk',
          icon: Headphones,
          allow: 'support.view',
          badge: counts.openTickets || null,
          badgeDanger: true,
        },
      ],
    },
    {
      label: 'Growth & Insights',
      items: [
        { to: '/crm/reports', label: 'Reports & Exports', icon: BarChart3, allow: 'reports.view' },
        {
          to: '/crm/notifications',
          label: 'Notifications',
          icon: Bell,
          allow: 'notifications.view',
          badge: counts.unreadNotifications || null,
        },
      ],
    },
    {
      label: 'Governance',
      items: [
        {
          to: '/crm/settings/staff',
          label: 'Settings & RBAC',
          icon: Settings,
          allow: ['settings.roles.view', 'settings.audit.view', 'settings.audit.finance'],
        },
      ],
    },
  ];

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <div
        className={`crm-sidebar-backdrop ${mobileOpen ? 'mobile-open' : ''}`}
        onClick={closeMobile}
      />
      <aside className={`crm-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="crm-sidebar-brand">
          <Link to="/crm/dashboard" className="crm-brand-link" onClick={closeMobile}>
            {collapsed ? (
              <span className="crm-brand-mark">K</span>
            ) : (
              <img src={kuikyLogoDark} alt="Kuiky" className="crm-sidebar-logo-img" />
            )}
          </Link>
          <button
            className="crm-icon-btn dark crm-desktop-only"
            onClick={() => setCollapsed((c) => !c)}
            aria-label="Toggle sidebar"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button
            className="crm-icon-btn dark crm-mobile-only"
            onClick={closeMobile}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="crm-sidebar-nav" aria-label="CRM Navigation">
          {groups.map((group) => {
            const visibleItems = group.items.filter((i) => !i.allow || can(i.allow));
            if (!visibleItems.length) return null;
            return (
              <div className="crm-nav-group" key={group.label}>
                {!collapsed && <div className="crm-nav-group-label">{group.label}</div>}
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={closeMobile}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) => `crm-nav-item ${isActive ? 'active' : ''}`}
                    >
                      <Icon size={18} style={{ flexShrink: 0 }} />
                      {!collapsed && <span>{item.label}</span>}
                      {!collapsed && item.badge ? (
                        <span className={`crm-nav-badge ${item.badgeDanger ? 'danger' : ''}`}>
                          {item.badge}
                        </span>
                      ) : null}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="crm-sidebar-footer">
            <span>{liveStatus.state === 'live' ? 'Live API · /kukiy/' : liveStatus.state === 'syncing' ? 'Connecting…' : 'API Unreachable'}</span>
            <span
              style={{
                color: liveStatus.state === 'live' ? '#34d399' : liveStatus.state === 'syncing' ? '#60a5fa' : '#f87171',
                fontWeight: 600,
              }}
            >
              ● {liveStatus.state === 'live' ? 'Live' : liveStatus.state === 'syncing' ? 'Sync' : 'Offline'}
            </span>
          </div>
        )}
      </aside>
    </>
  );
}
