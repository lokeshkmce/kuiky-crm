import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldBan, ShieldCheck } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import ExportMenu from '../components/ExportMenu';
import ConfirmModal from '../components/ConfirmModal';
import PermissionGate, { AccessDeniedCard } from '../components/PermissionGate';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR, formatDate, getCustomerSegment, maskPhone, maskEmail } from '../utils/format';

export default function CustomersListPage() {
  const { data, liveStatus, toggleCustomerStatus } = useCrmStore();
  const { can, shouldMaskPii } = useCrmAuth();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [segmentFilter, setSegmentFilter] = useState('all');
  const [modalTarget, setModalTarget] = useState(null);

  if (!can(['customers.view', 'customers.view_masked'])) {
    return <AccessDeniedCard moduleName="Customer Management" />;
  }

  const enriched = useMemo(() => {
    return data.customers.map((c) => {
      const custOrders = data.orders.filter((o) => o.customer_id === c.id && o.status !== 'cancelled');
      const spend = custOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
      const segment = getCustomerSegment(c, data.orders);
      return { ...c, order_count: custOrders.length, lifetime_spend: spend, segment };
    });
  }, [data.customers, data.orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched.filter((c) => {
      if (q && !(`${c.name} ${c.email} ${c.phone} ${c.city}`.toLowerCase().includes(q))) return false;
      if (statusFilter === 'active' && !c.is_active) return false;
      if (statusFilter === 'blocked' && c.is_active) return false;
      if (segmentFilter !== 'all' && c.segment !== segmentFilter) return false;
      return true;
    });
  }, [enriched, search, statusFilter, segmentFilter]);

  const columns = [
    {
      key: 'name',
      label: 'Customer',
      sortable: true,
      render: (c) => (
        <div>
          <Link to={`/crm/customers/${c.id}`} className="crm-link">
            {c.name}
          </Link>
          <div style={{ fontSize: 12, color: '#64748b' }}>{c.city}</div>
        </div>
      ),
    },
    {
      key: 'contact',
      label: 'Contact',
      render: (c) => (
        <div style={{ fontSize: 12.5, lineHeight: 1.35 }}>
          <div className="crm-num" style={{ whiteSpace: 'nowrap' }}>{maskPhone(c.phone, shouldMaskPii)}</div>
          <div style={{ color: '#64748b', fontSize: 12 }}>{maskEmail(c.email, shouldMaskPii)}</div>
        </div>
      ),
    },
    { key: 'segment', label: 'Type', sortable: true, render: (c) => <StatusBadge status={c.segment} dot={false} /> },
    { key: 'order_count', label: 'Orders', sortable: true, align: 'right', render: (c) => <span className="crm-num">{c.order_count}</span> },
    {
      key: 'lifetime_spend',
      label: 'Total Spent',
      sortable: true,
      align: 'right',
      render: (c) => <strong className="crm-num" style={{ whiteSpace: 'nowrap' }}>{formatINR(c.lifetime_spend)}</strong>,
    },
    { key: 'created_at', label: 'Joined', sortable: true, render: (c) => <span style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDate(c.created_at)}</span> },
    {
      key: 'status',
      label: 'Status',
      render: (c) => <StatusBadge status={c.is_active ? 'active' : 'blocked'} />,
    },
    {
      key: 'actions',
      label: 'Action',
      align: 'right',
      render: (c) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
          <Link to={`/crm/customers/${c.id}`} className="crm-btn crm-btn-secondary crm-btn-sm">
            Manage
          </Link>
          <PermissionGate allow={['customers.write', 'customers.block']}>
            <button
              className={`crm-btn crm-btn-sm ${c.is_active ? 'crm-btn-ghost' : 'crm-btn-success'}`}
              style={c.is_active ? { color: '#dc2626', padding: '0 7px' } : { padding: '0 7px' }}
              onClick={() => setModalTarget(c)}
              title={c.is_active ? 'Block customer' : 'Unblock customer'}
            >
              {c.is_active ? <ShieldBan size={14} /> : <ShieldCheck size={14} />}
            </button>
          </PermissionGate>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Customers</h1>
          <p className="crm-page-subtitle">
            View customers, order history, total spent, and account status.
            {shouldMaskPii && ' (PII masked for Finance role)'}
          </p>
        </div>
        <div className="crm-header-actions">
          <ExportMenu
            filename="kuiky-customers"
            title="Customers Directory"
            headers={['ID', 'Name', 'City', 'Segment', 'Orders', 'Lifetime Spend', 'Status']}
            rows={filtered.map((c) => [c.id, c.name, c.city, c.segment, c.order_count, c.lifetime_spend, c.is_active ? 'Active' : 'Blocked'])}
          />
        </div>
      </div>

      {liveStatus.endpointHealth?.customers && !liveStatus.endpointHealth.customers.ok && (
        <div className="crm-api-banner warn">
          <span>
            <strong>Customers endpoint protected:</strong> <code>GET /kukiy/find/</code> returned{' '}
            <strong>{liveStatus.endpointHealth.customers.error}</strong>. Sign in with a valid Django JWT token
            (or expose a paginated admin customers endpoint) to load live shoppers.
          </span>
        </div>
      )}

      <div className="crm-card">
        <div className="crm-filter-bar">
          <div className="crm-filter-search">
            <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#94a3b8' }} />
            <input
              className="crm-input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Search name, phone, email, city…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="crm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>
          <select className="crm-select" value={segmentFilter} onChange={(e) => setSegmentFilter(e.target.value)}>
            <option value="all">All types</option>
            <option value="High-Value">High-Value</option>
            <option value="Repeat">Repeat</option>
            <option value="New">New</option>
            <option value="Inactive">Inactive</option>
          </select>
          {(search || statusFilter !== 'all' || segmentFilter !== 'all') && (
            <button
              className="crm-btn crm-btn-ghost crm-btn-sm"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setSegmentFilter('all');
              }}
            >
              Reset
            </button>
          )}
        </div>
        <DataTable columns={columns} rows={filtered} />
      </div>

      <ConfirmModal
        open={Boolean(modalTarget)}
        onClose={() => setModalTarget(null)}
        title={modalTarget?.is_active ? `Block ${modalTarget?.name}?` : `Unblock ${modalTarget?.name}?`}
        description={
          modalTarget?.is_active
            ? 'Blocked customers cannot place new orders until reinstated. This action is recorded in the immutable audit log.'
            : 'Restoring this customer re-enables marketplace login and checkout immediately.'
        }
        confirmLabel={modalTarget?.is_active ? 'Block Customer' : 'Unblock Customer'}
        confirmVariant={modalTarget?.is_active ? 'danger' : 'success'}
        requireReason={Boolean(modalTarget?.is_active)}
        onConfirm={(reason) => {
          toggleCustomerStatus(modalTarget.id, !modalTarget.is_active, reason);
          showToast(
            `${modalTarget.name} has been ${modalTarget.is_active ? 'blocked' : 'unblocked'}.`,
            modalTarget.is_active ? 'danger' : 'success'
          );
        }}
      />
    </div>
  );
}
