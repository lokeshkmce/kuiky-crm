import React from 'react';
import { useCrmAuth } from '../context/CrmAuthContext';
import { ShieldAlert } from 'lucide-react';

export default function PermissionGate({ allow, children, fallback = null }) {
  const { can } = useCrmAuth();
  if (!allow || can(allow)) return children;
  return fallback;
}

export function AccessDeniedCard({ moduleName = 'this section' }) {
  const { role } = useCrmAuth();
  return (
    <div className="crm-card">
      <div className="crm-card-body" style={{ textAlign: 'center', padding: '56px 24px' }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: '#fee2e2',
            color: '#dc2626',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 14,
          }}
        >
          <ShieldAlert size={28} />
        </div>
        <h2 style={{ margin: '0 0 6px', fontSize: 20, color: '#0f172a' }}>Access Restricted (HTTP 403)</h2>
        <p style={{ margin: 0, color: '#64748b', fontSize: 14, maxWidth: 440, marginInline: 'auto' }}>
          Your current role (<strong>{role?.name || 'Guest'}</strong>) does not have permission to view{' '}
          {moduleName}. Switch roles from the top-right profile menu to preview another RBAC perspective.
        </p>
      </div>
    </div>
  );
}
