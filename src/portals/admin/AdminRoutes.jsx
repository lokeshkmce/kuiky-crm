import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, Store, Package, ShoppingBag, Users, BarChart3, FileSpreadsheet, Settings,
} from 'lucide-react';
import PortalShell from '../layout/PortalShell';
import PortalLogin from '../shared/PortalLogin';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePortalStore } from '../context/PortalStoreContext';
import { ADMIN_DEMO_CREDS } from '../data/mockPortalData';
import { AdminDashboard, AdminSellers, AdminCustomers } from './AdminPagesA';
import { AdminProducts, AdminOrders, AdminAnalytics, AdminReports, AdminSettings } from './AdminPagesB';

function AdminGuard({ children }) {
  const { adminUser } = usePortalAuth();
  if (!adminUser) return <Navigate to="/admin/login" replace />;
  return children;
}

export default function AdminRoutes() {
  const { adminUser, loginAdmin, logoutAdmin } = usePortalAuth();
  const { state } = usePortalStore();
  const pendingSellers = state.sellers.filter((s) => s.approvalStatus === 'pending').length;
  const pendingOrders = state.orders.filter((o) => o.status === 'pending').length;

  const navGroups = [
    {
      label: 'Overview',
      items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
      label: 'Marketplace',
      items: [
        { to: '/admin/sellers', label: 'Sellers', icon: Store, badge: pendingSellers || null },
        { to: '/admin/products', label: 'Products', icon: Package },
        { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, badge: pendingOrders || null },
        { to: '/admin/customers', label: 'Customers', icon: Users },
      ],
    },
    {
      label: 'Insights',
      items: [
        { to: '/admin/analytics', label: 'Sales Analytics', icon: BarChart3 },
        { to: '/admin/reports', label: 'Reports', icon: FileSpreadsheet },
        { to: '/admin/settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  return (
    <Routes>
      <Route
        path="login"
        element={
          adminUser ? (
            <Navigate to="/admin/dashboard" replace />
          ) : (
            <PortalLogin
              title="Admin Portal Login"
              subtitle="Sign in to manage sellers, orders, customers, and analytics."
              heroTitle="Kuiky Admin Control Center"
              heroDescription="Onboard and approve sellers, monitor marketplace orders, inspect customer activity, and export sales reports."
              demoEmail={ADMIN_DEMO_CREDS.email}
              demoPassword={ADMIN_DEMO_CREDS.password}
              onSubmit={loginAdmin}
              redirectTo="/admin/dashboard"
              otherPortalLabel="Go to Seller Portal Login →"
              otherPortalTo="/seller/login"
            />
          )
        }
      />
      <Route
        element={
          <AdminGuard>
            <PortalShell
              portalLabel="Admin Portal"
              scope="admin"
              basePath="/admin"
              navGroups={navGroups}
              user={adminUser}
              onLogout={logoutAdmin}
            />
          </AdminGuard>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminDashboard />} />
        <Route path="sellers" element={<AdminSellers />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="customers" element={<AdminCustomers />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
