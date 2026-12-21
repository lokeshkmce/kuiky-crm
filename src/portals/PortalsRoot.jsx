import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Store, LayoutDashboard, ArrowRight } from 'lucide-react';
import '../crm/styles/crm.css';
import { ToastProvider } from '../crm/context/ToastContext';
import { PortalAuthProvider } from './context/PortalAuthContext';
import { PortalStoreProvider } from './context/PortalStoreContext';
import AdminRoutes from './admin/AdminRoutes';
import SellerRoutes from './seller/SellerRoutes';
import kuikyLogoDark from '../crm/assets/kuiky-logo-dark.png';

export function PortalsLanding() {
  return (
    <div style={{ minHeight: '100dvh', background: 'linear-gradient(180deg, #111827 0%, #0a0f1e 100%)', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <img src={kuikyLogoDark} alt="Kuiky" style={{ height: 50, marginBottom: 18 }} />
      <h1 style={{ margin: '0 0 8px', fontSize: 30, textAlign: 'center' }}>Kuiky Web Portals</h1>
      <p style={{ margin: '0 0 28px', color: '#94a3b8', fontSize: 14.5, textAlign: 'center', maxWidth: 460 }}>
        Choose a portal to explore. Admin &amp; Seller portals run 100% statically with local demo data and separated sessions.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16, width: '100%', maxWidth: 820 }}>
        <Link to="/admin/login" style={{ background: '#1e293b', border: '1px solid rgba(59,130,246,0.35)', borderRadius: 14, padding: 22, color: '#fff', textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Shield size={28} color="#60a5fa" />
          <strong style={{ fontSize: 18 }}>Admin Portal (Static)</strong>
          <span style={{ fontSize: 13, color: '#cbd5e1' }}>Manage sellers, products, orders, customers, analytics &amp; reports.</span>
          <span style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, color: '#60a5fa', fontWeight: 600, fontSize: 13 }}>Open Admin Login <ArrowRight size={14} /></span>
        </Link>
        <Link to="/seller/login" style={{ background: '#1e293b', border: '1px solid rgba(16,185,129,0.35)', borderRadius: 14, padding: 22, color: '#fff', textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Store size={28} color="#34d399" />
          <strong style={{ fontSize: 18 }}>Seller Portal (Static)</strong>
          <span style={{ fontSize: 13, color: '#cbd5e1' }}>Manage store profile, products, orders, customers, enquiries &amp; sales.</span>
          <span style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, color: '#34d399', fontWeight: 600, fontSize: 13 }}>Open Seller Login <ArrowRight size={14} /></span>
        </Link>
        <Link to="/crm/dashboard" style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 14, padding: 22, color: '#fff', textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <LayoutDashboard size={28} color="#94a3b8" />
          <strong style={{ fontSize: 18 }}>Existing Live CRM</strong>
          <span style={{ fontSize: 13, color: '#94a3b8' }}>Your existing working /crm/* console (untouched).</span>
          <span style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, color: '#cbd5e1', fontWeight: 600, fontSize: 13 }}>Open CRM <ArrowRight size={14} /></span>
        </Link>
      </div>
    </div>
  );
}

export function AdminPortalApp() {
  return (
    <ToastProvider>
      <PortalAuthProvider>
        <PortalStoreProvider>
          <AdminRoutes />
        </PortalStoreProvider>
      </PortalAuthProvider>
    </ToastProvider>
  );
}

export function SellerPortalApp() {
  return (
    <ToastProvider>
      <PortalAuthProvider>
        <PortalStoreProvider>
          <SellerRoutes />
        </PortalStoreProvider>
      </PortalAuthProvider>
    </ToastProvider>
  );
}
