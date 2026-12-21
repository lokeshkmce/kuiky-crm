import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Star, ShieldBan, ShieldCheck } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import ConfirmModal from '../components/ConfirmModal';
import PermissionGate, { AccessDeniedCard } from '../components/PermissionGate';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR, formatDate, formatDateTime, initials, getCustomerSegment, maskPhone, maskEmail } from '../utils/format';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const { data, toggleCustomerStatus } = useCrmStore();
  const { can, shouldMaskPii } = useCrmAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('overview');
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!can(['customers.view', 'customers.view_masked'])) {
    return <AccessDeniedCard moduleName="Customer Profile" />;
  }

  const customer = data.customers.find((c) => String(c.id) === String(id));
  if (!customer) {
    return (
      <div className="crm-card">
        <div className="crm-empty">
          Customer #{id} not found. <Link to="/crm/customers" className="crm-link">Back to Customers</Link>
        </div>
      </div>
    );
  }

  const orders = data.orders.filter((o) => o.customer_id === customer.id);
  const tickets = data.tickets.filter((t) => t.customer_id === customer.id);
  const spend = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total_amount), 0);
  const segment = getCustomerSegment(customer, data.orders);

  return (
    <div>
      <div className="crm-breadcrumb">
        <Link to="/crm/customers">Customers</Link> / <span>#{customer.id}</span>
      </div>

      <div className="crm-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className="crm-avatar lg">{initials(customer.name)}</span>
          <div>
            <h1 className="crm-page-title">
              {customer.name}
              <StatusBadge status={customer.is_active ? 'active' : 'blocked'} />
              <StatusBadge status={segment} dot={false} />
            </h1>
            <p className="crm-page-subtitle">
              {maskPhone(customer.phone, shouldMaskPii)} · {maskEmail(customer.email, shouldMaskPii)} · {customer.city}
            </p>
          </div>
        </div>
        <div className="crm-header-actions">
          <Link to="/crm/customers" className="crm-btn crm-btn-secondary">
            <ArrowLeft size={15} /> Back
          </Link>
          <PermissionGate allow={['customers.write', 'customers.block']}>
            <button
              className={`crm-btn ${customer.is_active ? 'crm-btn-danger' : 'crm-btn-success'}`}
              onClick={() => setConfirmOpen(true)}
            >
              {customer.is_active ? <ShieldBan size={15} /> : <ShieldCheck size={15} />}
              {customer.is_active ? 'Block Customer' : 'Unblock Customer'}
            </button>
          </PermissionGate>
        </div>
      </div>

      {!customer.is_active && customer.blocked_reason && (
        <div style={{ background: '#fee2e2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 18, fontSize: 13 }}>
          <strong>Blocked reason:</strong> {customer.blocked_reason}
        </div>
      )}

      <div className="crm-tabs">
        {['overview', 'orders', 'addresses', 'tickets', 'reviews'].map((t) => (
          <button key={t} className={`crm-tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
            {t === 'orders' ? ` (${orders.length})` : t === 'tickets' ? ` (${tickets.length})` : ''}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="crm-grid-2">
          <div className="crm-card">
            <div className="crm-card-header"><h2 className="crm-card-title">Customer Summary</h2></div>
            <div className="crm-card-body">
              <div className="crm-kv">
                <span className="crm-kv-label">Customer ID</span><span className="crm-kv-val crm-num">#{customer.id}</span>
                <span className="crm-kv-label">Segment</span><span className="crm-kv-val"><StatusBadge status={segment} dot={false} /></span>
                <span className="crm-kv-label">Total Orders</span><span className="crm-kv-val crm-num">{orders.length}</span>
                <span className="crm-kv-label">Lifetime Spend</span><span className="crm-kv-val crm-num" style={{ fontWeight: 700 }}>{formatINR(spend)}</span>
                <span className="crm-kv-label">Joined On</span><span className="crm-kv-val">{formatDate(customer.created_at)}</span>
                <span className="crm-kv-label">Last Login</span><span className="crm-kv-val">{formatDateTime(customer.last_login_at)}</span>
              </div>
            </div>
          </div>
          <div className="crm-card">
            <div className="crm-card-header"><h2 className="crm-card-title">Recent Orders</h2></div>
            <div className="crm-card-body" style={{ padding: 0 }}>
              {orders.length === 0 ? (
                <div className="crm-empty">No orders placed yet.</div>
              ) : (
                orders.slice(0, 4).map((o) => (
                  <div key={o.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 20px', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
                    <div>
                      <Link to={`/crm/orders/${o.id}`} className="crm-link crm-num">{o.id}</Link>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{formatDate(o.created_at)}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div className="crm-num" style={{ fontWeight: 600 }}>{formatINR(o.total_amount)}</div>
                      <StatusBadge status={o.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="crm-card">
          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead><tr><th>Order</th><th>Type</th><th>Date</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={6} className="crm-empty">No orders found.</td></tr>
                ) : orders.map((o) => (
                  <tr key={o.id}>
                    <td><Link to={`/crm/orders/${o.id}`} className="crm-link crm-num">{o.id}</Link></td>
                    <td><StatusBadge status={o.order_type} dot={false} /></td>
                    <td>{formatDateTime(o.created_at)}</td>
                    <td className="crm-num" style={{ fontWeight: 600 }}>{formatINR(o.total_amount)}</td>
                    <td><StatusBadge status={o.payment_status} /></td>
                    <td><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'addresses' && (
        <div className="crm-grid-2">
          {customer.addresses.map((a) => (
            <div className="crm-card" key={a.id}>
              <div className="crm-card-body" style={{ display: 'flex', gap: 12 }}>
                <MapPin size={18} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                    {a.label}
                    {a.is_default && <span className="crm-badge crm-badge-gold">Default</span>}
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: 13, color: '#475569' }}>{a.line}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="crm-card">
          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead><tr><th>Ticket</th><th>Subject</th><th>Priority</th><th>Status</th><th>Created</th></tr></thead>
              <tbody>
                {tickets.length === 0 ? (
                  <tr><td colSpan={5} className="crm-empty">No support tickets opened.</td></tr>
                ) : tickets.map((t) => (
                  <tr key={t.id}>
                    <td><Link to={`/crm/support/${t.id}`} className="crm-link crm-num">{t.ticket_number}</Link></td>
                    <td>{t.subject}</td>
                    <td><StatusBadge status={t.priority} /></td>
                    <td><StatusBadge status={t.status} /></td>
                    <td>{formatDate(t.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="crm-card">
          <div className="crm-card-body">
            {customer.reviews.length === 0 ? (
              <div className="crm-empty">No reviews submitted yet.</div>
            ) : customer.reviews.map((r) => (
              <div key={r.id} style={{ padding: '12px 0', borderBottom: '1px solid #f1f5f9' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 14 }}>{r.product}</strong>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#d97706', fontWeight: 600, fontSize: 13 }}>
                    <Star size={14} fill="#fbbf24" color="#d97706" /> {r.rating}.0
                  </span>
                </div>
                <p style={{ margin: '4px 0 2px', fontSize: 13, color: '#475569' }}>{r.comment}</p>
                <span style={{ fontSize: 11.5, color: '#94a3b8' }}>{r.date}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title={customer.is_active ? `Block ${customer.name}?` : `Unblock ${customer.name}?`}
        description="This immediately toggles customer access and logs an audit entry."
        confirmLabel={customer.is_active ? 'Block' : 'Unblock'}
        confirmVariant={customer.is_active ? 'danger' : 'success'}
        requireReason={customer.is_active}
        onConfirm={(reason) => {
          toggleCustomerStatus(customer.id, !customer.is_active, reason);
          showToast(`Customer ${customer.is_active ? 'blocked' : 'unblocked'}.`, customer.is_active ? 'danger' : 'success');
        }}
      />
    </div>
  );
}
