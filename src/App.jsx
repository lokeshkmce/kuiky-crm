import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

const CrmRoutes = lazy(() => import('./crm/CrmRoutes.jsx'));
const AdminPortalApp = lazy(() =>
  import('./portals/PortalsRoot.jsx').then((m) => ({ default: m.AdminPortalApp }))
);
const SellerPortalApp = lazy(() =>
  import('./portals/PortalsRoot.jsx').then((m) => ({ default: m.SellerPortalApp }))
);
const PortalsLanding = lazy(() =>
  import('./portals/PortalsRoot.jsx').then((m) => ({ default: m.PortalsLanding }))
);

export default function App() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#0a0f1e',
            color: '#60a5fa',
            fontFamily: 'Outfit, sans-serif',
            fontSize: '18px',
            fontWeight: 600,
            letterSpacing: '0.02em',
          }}
        >
          Loading Kuiky CRM…
        </div>
      }
    >
      <Routes>
        <Route path="/portals" element={<PortalsLanding />} />
        <Route path="/admin/*" element={<AdminPortalApp />} />
        <Route path="/seller/*" element={<SellerPortalApp />} />
        <Route path="/crm/*" element={<CrmRoutes />} />
        <Route path="/" element={<Navigate to="/crm/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/crm/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
