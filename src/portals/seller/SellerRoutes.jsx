import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard, User, Package, ShoppingBag, Users, MessageSquare, Bell, Settings,
} from 'lucide-react';
import PortalShell from '../layout/PortalShell';
import PortalLogin from '../shared/PortalLogin';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePortalStore } from '../context/PortalStoreContext';
import { SELLER_DEMO_CREDS } from '../data/mockPortalData';
import { SellerDashboard, SellerProfile, SellerProducts } from './SellerPagesA';
import {
  SellerOrders, SellerCustomers, SellerEnquiries, SellerNotifications, SellerSettings,
} from './SellerPagesB';
import { isElectronicProduct, resolveSellerProfile } from './sellerHelpers';

function SellerGuard({ children }) {
  const { sellerUser } = usePortalAuth();
  if (!sellerUser) return <Navigate to="/seller/login" replace />;
  return children;
}

export default function SellerRoutes() {
  const { sellerUser, loginSeller, logoutSeller } = usePortalAuth();
  const { state } = usePortalStore();
  const activeSeller = resolveSellerProfile(sellerUser, state.sellers);
  const myId = activeSeller?.id || sellerUser?.sellerId || 1;
  const electronicNames = new Set(
    state.products
      .filter((p) => p.sellerId === myId && isElectronicProduct(p))
      .map((p) => p.name.toLowerCase())
  );
  const pendingOrders = state.orders.filter(
    (o) => o.sellerId === myId && o.status === 'pending' && electronicNames.has(String(o.item || '').toLowerCase())
  ).length;
  const openEnq = state.enquiries.filter((e) => e.sellerId === myId && e.status === 'open').length;
  const unreadNotifs = state.notifications.filter((n) => n.scope === 'seller' && !n.read).length;

  const navGroups = [
    {
      label: 'Overview',
      items: [
        { to: '/seller/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      ],
    },
    {
      label: 'My Store',
      items: [
        { to: '/seller/products', label: 'Products', icon: Package },
        { to: '/seller/orders', label: 'Orders', icon: ShoppingBag, badge: pendingOrders || null },
        { to: '/seller/customers', label: 'Customers', icon: Users },
        { to: '/seller/enquiries', label: 'Enquiries', icon: MessageSquare, badge: openEnq || null, badgeDanger: true },
      ],
    },
    {
      label: 'Account',
      items: [
        { to: '/seller/profile', label: 'Store Profile', icon: User },
        { to: '/seller/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs || null },
        { to: '/seller/settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  return (
    <Routes>
      <Route
        path="login"
        element={
          sellerUser ? (
            <Navigate to="/seller/dashboard" replace />
          ) : (
            <PortalLogin
              title="Seller Portal Login (ID #1)"
              subtitle="Single-seller demo login. Add products and view all orders placed for them."
              heroTitle="Grow Your Store on Kuiky"
              heroDescription="Only Seller #1 (Luna Fashion & Tech) can sign in here to add products, track stock, and see incoming orders instantly."
              demoEmail={SELLER_DEMO_CREDS.email}
              demoPassword={SELLER_DEMO_CREDS.password}
              onSubmit={loginSeller}
              redirectTo="/seller/dashboard"
              otherPortalLabel="Go to Admin Portal Login →"
              otherPortalTo="/admin/login"
            />
          )
        }
      />
      <Route
        element={
          <SellerGuard>
            <PortalShell
              portalLabel="Seller Portal"
              scope="seller"
              basePath="/seller"
              navGroups={navGroups}
              user={sellerUser}
              onLogout={logoutSeller}
              notifRoute="/seller/notifications"
            />
          </SellerGuard>
        }
      >
        <Route index element={<Navigate to="/seller/dashboard" replace />} />
        <Route path="dashboard" element={<SellerDashboard />} />
        <Route path="profile" element={<SellerProfile />} />
        <Route path="products" element={<SellerProducts />} />
        <Route path="orders" element={<SellerOrders />} />
        <Route path="customers" element={<SellerCustomers />} />
        <Route path="enquiries" element={<SellerEnquiries />} />
        <Route path="notifications" element={<SellerNotifications />} />
        <Route path="settings" element={<SellerSettings />} />
        <Route path="*" element={<Navigate to="/seller/dashboard" replace />} />
      </Route>
    </Routes>
  );
}
