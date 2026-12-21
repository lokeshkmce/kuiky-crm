import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RotateCcw, Save } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import { Modal } from '../components/ConfirmModal';
import PermissionGate, { AccessDeniedCard } from '../components/PermissionGate';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { CRM_ROLES, ROLE_MAP, PERMISSION_MATRIX_ROWS } from '../data/rbac';
import { formatDateTime } from '../utils/format';

function SettingsTabs({ active }) {
  const tabs = [
    { key: 'staff', label: 'Staff Users', to: '/crm/settings/staff' },
    { key: 'roles', label: 'Roles & Matrix', to: '/crm/settings/roles' },
    { key: 'audit', label: 'Audit Logs', to: '/crm/settings/audit-logs' },
    { key: 'platform', label: 'Platform Settings', to: '/crm/settings/platform' },
  ];
  return (
    <div className="crm-tabs">
      {tabs.map((t) => (
        <Link key={t.key} to={t.to} className={`crm-tab ${active === t.key ? 'active' : ''}`} style={{ textDecoration: 'none' }}>
          {t.label}
        </Link>
      ))}
    </div>
  );
}

export function StaffUsersPage() {
  const { data, saveStaffUser } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ username: '', full_name: '', email: '', phone: '', role_code: 'super_admin', is_active: true });

  if (!can(['settings.roles.view', 'settings.audit.view', 'settings.audit.finance'])) {
    return <AccessDeniedCard moduleName="Settings & Staff" />;
  }

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Staff Users & Governance</h1>
          <p className="crm-page-subtitle">Manage internal CRM staff accounts isolated from storefront Customer OTP auth.</p>
        </div>
        <PermissionGate allow="*">
          <button className="crm-btn crm-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> Add Staff</button>
        </PermissionGate>
      </div>
      <SettingsTabs active="staff" />
      <div className="crm-card">
        <DataTable
          rows={data.staffUsers}
          columns={[
            { key: 'full_name', label: 'Staff Member', render: (s) => <div><strong>{s.full_name}</strong><div style={{ fontSize: 12, color: '#64748b' }}>@{s.username}</div></div> },
            { key: 'email', label: 'Email' },
            { key: 'role_code', label: 'RBAC Role', render: (s) => <span className="crm-badge crm-badge-dark">{ROLE_MAP[s.role_code]?.name || s.role_code}</span> },
            { key: 'last_login_at', label: 'Last Login', render: (s) => formatDateTime(s.last_login_at) },
            { key: 'is_active', label: 'Status', render: (s) => <StatusBadge status={s.is_active ? 'active' : 'inactive'} /> },
          ]}
        />
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Staff Account" footer={
        <>
          <button className="crm-btn crm-btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
          <button className="crm-btn crm-btn-primary" onClick={() => {
            if (!form.username.trim() || !form.full_name.trim()) return;
            saveStaffUser(form);
            setForm({ username: '', full_name: '', email: '', phone: '', role_code: 'super_admin', is_active: true });
            setOpen(false);
            showToast('Staff member added.', 'success');
          }}>Create Staff</button>
        </>
      }>
        <div className="crm-field-grid">
          <div className="crm-field"><label>Full Name</label><input className="crm-input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
          <div className="crm-field"><label>Username</label><input className="crm-input" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></div>
          <div className="crm-field"><label>Email</label><input className="crm-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="crm-field"><label>Role</label>
            <select className="crm-select" value={form.role_code} onChange={(e) => setForm({ ...form, role_code: e.target.value })}>
              {CRM_ROLES.map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function RolesPage() {
  const { can } = useCrmAuth();
  if (!can(['settings.roles.view', 'settings.audit.view'])) return <AccessDeniedCard moduleName="Roles & Matrix" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Roles & Permission Matrix</h1>
          <p className="crm-page-subtitle">Super Admin access matrix across all CRM modules.</p>
        </div>
      </div>
      <SettingsTabs active="roles" />
      <div className="crm-card">
        <div className="crm-table-wrap">
          <table className="crm-table" style={{ fontSize: 12 }}>
            <thead>
              <tr>
                <th>Module / Capability</th>
                {CRM_ROLES.map((r) => (
                  <th key={r.code} style={{ textAlign: 'center' }} title={r.description}>{r.short}<div style={{ fontSize: 9.5, fontWeight: 500, opacity: 0.75 }}>{r.name.split(' ')[0]}</div></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_MATRIX_ROWS.map((row) => (
                <tr key={row.label}>
                  <td style={{ fontWeight: 600 }}>{row.label}</td>
                  {CRM_ROLES.map((r) => {
                    const val = row.perms[r.code];
                    return (
                      <td key={r.code} style={{ textAlign: 'center', color: val === '—' ? '#cbd5e1' : '#0f172a', fontWeight: val === 'Full' ? 700 : 500 }}>
                        {val}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AuditLogsPage() {
  const { data } = useCrmStore();
  const { can } = useCrmAuth();
  const [expanded, setExpanded] = useState(null);

  if (!can(['settings.audit.view', 'settings.audit.finance'])) return <AccessDeniedCard moduleName="Audit Logs" />;

  const financeOnly = !can('settings.audit.view') && can('settings.audit.finance');
  const rows = financeOnly
    ? data.auditLogs.filter((a) => ['Payment', 'Refund', 'Payout'].includes(a.entity_type))
    : data.auditLogs;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Immutable Audit Trail</h1>
          <p className="crm-page-subtitle">Append-only log capturing actor, action, before/after state diff, IP, and timestamp.</p>
        </div>
      </div>
      <SettingsTabs active="audit" />
      <div className="crm-card">
        <div className="crm-table-wrap">
          <table className="crm-table">
            <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>IP</th><th style={{ textAlign: 'right' }}>Diff</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <React.Fragment key={a.id}>
                  <tr>
                    <td style={{ fontSize: 12 }}>{formatDateTime(a.created_at)}</td>
                    <td><strong>{a.actor_name}</strong><div style={{ fontSize: 11.5, color: '#64748b' }}>{ROLE_MAP[a.role_code]?.short || a.role_code}</div></td>
                    <td><code style={{ fontSize: 11.5, background: '#f1f5f9', padding: '2px 6px', borderRadius: 5 }}>{a.action}</code></td>
                    <td><StatusBadge status={a.entity_type} dot={false} /> <span className="crm-num" style={{ fontSize: 12 }}>#{a.entity_id}</span></td>
                    <td className="crm-num" style={{ fontSize: 12, color: '#64748b' }}>{a.ip_address}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="crm-btn crm-btn-secondary crm-btn-sm" onClick={() => setExpanded(expanded === a.id ? null : a.id)}>
                        {expanded === a.id ? 'Hide' : 'Inspect'}
                      </button>
                    </td>
                  </tr>
                  {expanded === a.id && (
                    <tr>
                      <td colSpan={6} style={{ background: '#f8fafc', padding: 14 }}>
                        <div className="crm-grid-2" style={{ marginBottom: 0 }}>
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#64748b', marginBottom: 4 }}>BEFORE STATE</div>
                            <pre className="crm-json">{JSON.stringify(a.before_state, null, 2)}</pre>
                          </div>
                          <div>
                            <div style={{ fontSize: 11.5, fontWeight: 600, color: '#059669', marginBottom: 4 }}>AFTER STATE</div>
                            <pre className="crm-json">{JSON.stringify(a.after_state, null, 2)}</pre>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function PlatformSettingsPage() {
  const { data, updatePlatformSettings, resetDemoData } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState(data.platformSettings);

  if (!can('settings.roles.view')) return <AccessDeniedCard moduleName="Platform Settings" />;
  const isSuper = can('*');

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Platform Settings</h1>
          <p className="crm-page-subtitle">Global defaults for marketplace commissions, low-stock thresholds, SLA, and payouts.</p>
        </div>
        <button
          className="crm-btn crm-btn-secondary"
          onClick={() => {
            resetDemoData();
            showToast('Static demo data restored to defaults.', 'info');
          }}
        >
          <RotateCcw size={15} /> Reset Demo Data
        </button>
      </div>
      <SettingsTabs active="platform" />
      <div className="crm-card" style={{ maxWidth: 680 }}>
        <div className="crm-card-body">
          <div className="crm-field-grid">
            <div className="crm-field"><label>Default Retail Commission (%)</label><input type="number" disabled={!isSuper} className="crm-input" value={form.default_retail_commission} onChange={(e) => setForm({ ...form, default_retail_commission: Number(e.target.value) })} /></div>
            <div className="crm-field"><label>Default Food Commission (%)</label><input type="number" disabled={!isSuper} className="crm-input" value={form.default_food_commission} onChange={(e) => setForm({ ...form, default_food_commission: Number(e.target.value) })} /></div>
            <div className="crm-field"><label>Low-Stock Threshold (units)</label><input type="number" disabled={!isSuper} className="crm-input" value={form.default_low_stock_threshold} onChange={(e) => setForm({ ...form, default_low_stock_threshold: Number(e.target.value) })} /></div>
            <div className="crm-field"><label>Support SLA Target (hours)</label><input type="number" disabled={!isSuper} className="crm-input" value={form.support_sla_hours} onChange={(e) => setForm({ ...form, support_sla_hours: Number(e.target.value) })} /></div>
            <div className="crm-field"><label>Vendor Payout Cycle (days)</label><input type="number" disabled={!isSuper} className="crm-input" value={form.payout_cycle_days} onChange={(e) => setForm({ ...form, payout_cycle_days: Number(e.target.value) })} /></div>
          </div>
          <PermissionGate allow="*">
            <button
              className="crm-btn crm-btn-primary"
              onClick={() => {
                updatePlatformSettings(form);
                showToast('Platform settings saved.', 'success');
              }}
            >
              <Save size={15} /> Save Settings
            </button>
          </PermissionGate>
        </div>
      </div>
    </div>
  );
}
