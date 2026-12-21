import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import './styles/crm.css';
import { ToastProvider } from './context/ToastContext';
import { CrmAuthProvider, useCrmAuth } from './context/CrmAuthContext';
import { CrmStoreProvider } from './context/CrmStoreContext';
import CrmLayout from './layouts/CrmLayout';
import CrmLoginPage from './auth/CrmLoginPage';
import DashboardPage from './dashboard/DashboardPage';
import CustomersListPage from './customers/CustomersListPage';
import CustomerDetailPage from './customers/CustomerDetailPage';
import { VendorsListPage, VendorDetailPage } from './vendors/VendorsModule';
import { CatalogListPage, CatalogDetailPage, CategoriesPage } from './catalog/CatalogModule';
import { OrdersListPage, OrderDetailPage, DeliveryPartnersPage } from './orders/OrdersModule';
import { TransactionsPage, RefundsPage, PayoutsPage } from './payments/FinanceModule';
import { TicketsListPage, TicketDetailPage } from './support/SupportModule';
import { CouponsPage, CampaignsPage, BannersPage } from './marketing/MarketingModule';
import ReportsPage from './reports/ReportsPage';
import { NotificationsPage, TemplatesPage } from './notifications/NotificationsModule';
import { StaffUsersPage, RolesPage, AuditLogsPage, PlatformSettingsPage } from './settings/SettingsModule';

function RequireStaffAuth({ children }) {
  const { isAuthenticated } = useCrmAuth();
  if (!isAuthenticated) return <Navigate to="/crm/login" replace />;
  return children;
}

export default function CrmRoutes() {
  return (
    <ToastProvider>
      <CrmAuthProvider>
        <CrmStoreProvider>
          <Routes>
            <Route path="login" element={<CrmLoginPage />} />
            <Route
              element={
                <RequireStaffAuth>
                  <CrmLayout />
                </RequireStaffAuth>
              }
            >
              <Route index element={<Navigate to="/crm/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />

              {/* Customers */}
              <Route path="customers" element={<CustomersListPage />} />
              <Route path="customers/:id" element={<CustomerDetailPage />} />

              {/* Sellers */}
              <Route path="sellers" element={<VendorsListPage mode="seller" />} />
              <Route path="sellers/approvals" element={<VendorsListPage mode="seller" approvalsOnly />} />
              <Route path="sellers/:id" element={<VendorDetailPage mode="seller" />} />

              {/* Restaurants */}
              <Route path="restaurants" element={<VendorsListPage mode="restaurant" />} />
              <Route path="restaurants/approvals" element={<VendorsListPage mode="restaurant" approvalsOnly />} />
              <Route path="restaurants/:id" element={<VendorDetailPage mode="restaurant" />} />

              {/* Retail Products */}
              <Route path="products" element={<CatalogListPage mode="product" />} />
              <Route path="products/low-stock" element={<CatalogListPage mode="product" lowStockOnly />} />
              <Route path="products/categories" element={<CategoriesPage />} />
              <Route path="products/:id" element={<CatalogDetailPage mode="product" />} />

              {/* Food Menu */}
              <Route path="food" element={<CatalogListPage mode="food" />} />
              <Route path="food/:id" element={<CatalogDetailPage mode="food" />} />

              {/* Orders & Delivery */}
              <Route path="orders" element={<OrdersListPage />} />
              <Route path="orders/:id" element={<OrderDetailPage />} />
              <Route path="delivery-partners" element={<DeliveryPartnersPage />} />

              {/* Payments & Finance */}
              <Route path="payments" element={<TransactionsPage />} />
              <Route path="finance/refunds" element={<RefundsPage />} />
              <Route path="finance/payouts" element={<PayoutsPage />} />
              <Route path="finance/reconciliation" element={<TransactionsPage />} />

              {/* Support */}
              <Route path="support" element={<TicketsListPage />} />
              <Route path="support/:id" element={<TicketDetailPage />} />

              {/* Marketing */}
              <Route path="marketing/coupons" element={<CouponsPage />} />
              <Route path="marketing/campaigns" element={<CampaignsPage />} />
              <Route path="marketing/banners" element={<BannersPage />} />

              {/* Reports */}
              <Route path="reports" element={<ReportsPage />} />

              {/* Notifications */}
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="notifications/templates" element={<TemplatesPage />} />

              {/* Settings & RBAC */}
              <Route path="settings/staff" element={<StaffUsersPage />} />
              <Route path="settings/roles" element={<RolesPage />} />
              <Route path="settings/audit-logs" element={<AuditLogsPage />} />
              <Route path="settings/platform" element={<PlatformSettingsPage />} />

              <Route path="*" element={<Navigate to="/crm/dashboard" replace />} />
            </Route>
          </Routes>
        </CrmStoreProvider>
      </CrmAuthProvider>
    </ToastProvider>
  );
}
