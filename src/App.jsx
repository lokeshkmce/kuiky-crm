import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

const CrmRoutes = lazy(() => import('./crm/CrmRoutes.jsx'));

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
        <Route path="/crm/*" element={<CrmRoutes />} />
        <Route path="/" element={<Navigate to="/crm/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/crm/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
}
