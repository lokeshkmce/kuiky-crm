import React, { useState, useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Search, ArrowLeft, Truck, XCircle, Plus, Star } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import ExportMenu from '../components/ExportMenu';
import ConfirmModal, { Modal } from '../components/ConfirmModal';
import PermissionGate, { AccessDeniedCard } from '../components/PermissionGate';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR, formatDateTime } from '../utils/format';

const ORDER_STATUS_FLOW = ['pending', 'confirmed', 'preparing', 'shipped', 'out_for_delivery', 'delivered'];

export function OrdersListPage() {
  const { data, liveStatus } = useCrmStore();
  const { can } = useCrmAuth();
  const [params] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(params.get('status') || 'all');
  const [typeFilter, setTypeFilter] = useState('all');

  const canViewAny = can(['orders.view', 'orders.view_retail', 'orders.view_food']);
  if (!canViewAny) return <AccessDeniedCard moduleName="Orders" />;

  const scopedType = can('orders.view') ? null : can('orders.view_retail') ? 'retail' : 'food';

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (scopedType && o.order_type !== scopedType) return false;
      const cust = data.customers.find((c) => c.id === o.customer_id);
      const shop = data.profiles.find((p) => p.id === o.shop_id);
      if (q && !`${o.id} ${cust?.name || ''} ${shop?.shop_name || ''}`.toLowerCase().includes(q)) return false;
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (typeFilter !== 'all' && o.order_type !== typeFilter) return false;
      return true;
    });
  }, [data.orders, data.customers, data.profiles, scopedType, search, statusFilter, typeFilter]);

  const columns = [
    {
      key: 'id',
      label: 'Order ID',
      sortable: true,
      render: (o) => <Link to={`/crm/orders/${o.id}`} className="crm-link crm-num">{o.id}</Link>,
    },
    {
      key: 'customer',
      label: 'Customer',
      render: (o) => data.customers.find((c) => c.id === o.customer_id)?.name || o.customer_name || 'Marketplace Customer',
    },
    {
      key: 'shop',
      label: 'Seller / Restaurant',
      render: (o) => data.profiles.find((p) => p.id === o.shop_id)?.shop_name || o.shop_name || '—',
    },
    { key: 'order_type', label: 'Type', render: (o) => <StatusBadge status={o.order_type} dot={false} /> },
    {
      key: 'total_amount',
      label: 'Total',
      sortable: true,
      align: 'right',
      render: (o) => <strong className="crm-num">{formatINR(o.total_amount)}</strong>,
    },
    { key: 'payment_status', label: 'Payment', render: (o) => <StatusBadge status={o.payment_status} /> },
    { key: 'status', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    { key: 'created_at', label: 'Date', sortable: true, render: (o) => <span style={{ whiteSpace: 'nowrap', fontSize: 12.5 }}>{formatDateTime(o.created_at)}</span> },
  ];

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Orders</h1>
          <p className="crm-page-subtitle">
            End-to-end order lifecycle, tracking timelines, cancellations, and rider assignments.
            {scopedType && ` (Scoped to ${scopedType} orders)`}
          </p>
        </div>
        <div className="crm-header-actions">
          <ExportMenu
            filename="kuiky-orders"
            title="Marketplace Orders"
            headers={['Order ID', 'Type', 'Total', 'Payment Method', 'Payment Status', 'Status', 'Created']}
            rows={rows.map((o) => [o.id, o.order_type, o.total_amount, o.payment_method, o.payment_status, o.status, o.created_at])}
          />
        </div>
      </div>

      {liveStatus.endpointHealth?.orders && !liveStatus.endpointHealth.orders.ok && (
        <div className="crm-api-banner warn">
          <span>
            <strong>Live Orders API issue:</strong> <code>GET /kukiy/get_all_order_items/</code> returned{' '}
            <strong>{liveStatus.endpointHealth.orders.error}</strong>. Fix the Django queryset bug on the server
            (<code>Cannot use QuerySet for &quot;Order&quot;</code>) to display live orders automatically.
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
              placeholder="Search Order #, customer, vendor…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {!scopedType && (
            <select className="crm-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="all">Retail & Food</option>
              <option value="retail">Retail only</option>
              <option value="food">Food only</option>
            </select>
          )}
          <select className="crm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {ORDER_STATUS_FLOW.map((s) => (
              <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>
            ))}
            <option value="cancelled">cancelled</option>
          </select>
        </div>
        <DataTable columns={columns} rows={rows} />
      </div>
    </div>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const { data, updateOrderStatus, cancelOrder, assignDeliveryPartner } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();

  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [createRefund, setCreateRefund] = useState(true);
  const [riderId, setRiderId] = useState('');

  if (!can(['orders.view', 'orders.view_retail', 'orders.view_food'])) {
    return <AccessDeniedCard moduleName="Order Detail" />;
  }

  const order = data.orders.find((o) => o.id === id);
  if (!order) {
    return <div className="crm-card"><div className="crm-empty">Order {id} not found. <Link to="/crm/orders" className="crm-link">Back</Link></div></div>;
  }

  const customer = data.customers.find((c) => c.id === order.customer_id);
  const shop = data.profiles.find((p) => p.id === order.shop_id);
  const rider = data.deliveryPartners.find((d) => d.id === order.delivery_partner_id);
  const canUpdate = can(['orders.update', order.order_type === 'food' ? 'orders.update_food' : 'orders.update_retail']);

  return (
    <div>
      <div className="crm-breadcrumb">
        <Link to="/crm/orders">Orders</Link> / <span>{order.id}</span>
      </div>

      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title crm-num">
            {order.id}
            <StatusBadge status={order.status} />
            <StatusBadge status={order.payment_status} />
          </h1>
          <p className="crm-page-subtitle">
            Placed {formatDateTime(order.created_at)} · {order.order_type.toUpperCase()} · {order.payment_method}
          </p>
        </div>
        <div className="crm-header-actions">
          <Link to="/crm/orders" className="crm-btn crm-btn-secondary"><ArrowLeft size={15} /> Back</Link>
          <PermissionGate allow="orders.cancel">
            {order.status !== 'cancelled' && order.status !== 'delivered' && (
              <button className="crm-btn crm-btn-danger" onClick={() => setCancelOpen(true)}>
                <XCircle size={15} /> Cancel Order
              </button>
            )}
          </PermissionGate>
        </div>
      </div>

      {order.cancellation_reason && (
        <div style={{ background: '#fee2e2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 18, fontSize: 13 }}>
          <strong>Cancelled:</strong> {order.cancellation_reason}
        </div>
      )}

      <div className="crm-grid-main-side">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="crm-card">
            <div className="crm-card-header"><h2 className="crm-card-title">Line Items & Vendor Commission</h2></div>
            <div className="crm-table-wrap">
              <table className="crm-table">
                <thead><tr><th>Item</th><th>Qty</th><th style={{ textAlign: 'right' }}>Unit Price</th><th style={{ textAlign: 'right' }}>Comm. %</th><th style={{ textAlign: 'right' }}>Line Total</th></tr></thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{item.name}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{item.variant}</div>
                      </td>
                      <td className="crm-num">{item.qty}</td>
                      <td className="crm-num" style={{ textAlign: 'right' }}>{formatINR(item.unit_price)}</td>
                      <td className="crm-num" style={{ textAlign: 'right' }}>{item.commission_rate}%</td>
                      <td className="crm-num" style={{ textAlign: 'right', fontWeight: 600 }}>{formatINR(item.unit_price * item.qty)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="crm-order-summary">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span className="crm-num">{formatINR(order.subtotal_amount)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669' }}>
                <span>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</span>
                <span className="crm-num">−{formatINR(order.discount_amount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}><span>Platform Commission</span><span className="crm-num">{formatINR(order.commission_amount)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15, borderTop: '1px solid #cbd5e1', paddingTop: 6 }}>
                <span>Grand Total</span><span className="crm-num">{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>

          <div className="crm-card">
            <div className="crm-card-header"><h2 className="crm-card-title">Order Tracking Timeline</h2></div>
            <div className="crm-card-body">
              <div className="crm-timeline">
                {order.tracking.map((step, i) => (
                  <div className="crm-timeline-item" key={i}>
                    <span className="crm-timeline-dot" />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <StatusBadge status={step.status} />
                      <span style={{ fontSize: 11.5, color: '#94a3b8' }}>{formatDateTime(step.timestamp)}</span>
                    </div>
                    <div style={{ fontSize: 13, color: '#475569', marginTop: 3 }}>{step.note}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="crm-card">
            <div className="crm-card-header"><h2 className="crm-card-title">Parties & Delivery Address</h2></div>
            <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 13 }}>
              <div>
                <div style={{ fontSize: 11.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Customer</div>
                {customer ? <Link to={`/crm/customers/${customer.id}`} className="crm-link">{customer.name}</Link> : '—'}
                <div style={{ color: '#64748b' }}>{customer?.phone}</div>
              </div>
              <div>
                <div style={{ fontSize: 11.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Vendor</div>
                {shop ? (
                  <Link to={order.order_type === 'food' ? `/crm/restaurants/${shop.id}` : `/crm/sellers/${shop.id}`} className="crm-link">
                    {shop.shop_name}
                  </Link>
                ) : '—'}
                <div style={{ color: '#64748b' }}>{shop?.address}</div>
              </div>
              <div>
                <div style={{ fontSize: 11.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Shipping Snapshot</div>
                <div style={{ color: '#334155' }}>{order.delivery_address_snapshot}</div>
              </div>
              <div>
                <div style={{ fontSize: 11.5, color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Assigned Rider</div>
                {rider ? (
                  <div><strong>{rider.name}</strong> · <span className="crm-num">{rider.vehicle_number}</span></div>
                ) : (
                  <span style={{ color: '#94a3b8' }}>Not assigned yet</span>
                )}
              </div>
            </div>
          </div>

          {canUpdate && order.status !== 'cancelled' && (
            <div className="crm-card">
              <div className="crm-card-header"><h2 className="crm-card-title">Update Fulfillment Status</h2></div>
              <div className="crm-card-body">
                <div className="crm-field">
                  <label>Next Status</label>
                  <select className="crm-select" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                    <option value="">Choose status…</option>
                    {ORDER_STATUS_FLOW.map((s) => <option key={s} value={s}>{s.replaceAll('_', ' ')}</option>)}
                  </select>
                </div>
                <div className="crm-field">
                  <label>Tracking Note</label>
                  <input className="crm-input" value={statusNote} onChange={(e) => setStatusNote(e.target.value)} placeholder="Optional customer note…" />
                </div>
                <button
                  className="crm-btn crm-btn-primary"
                  style={{ width: '100%' }}
                  disabled={!nextStatus}
                  onClick={async () => {
                    const res = await updateOrderStatus(order.id, nextStatus, statusNote);
                    if (res?.ok) {
                      setNextStatus('');
                      setStatusNote('');
                      showToast(`Order ${order.id} updated to ${nextStatus} on backend.`, 'success');
                    } else {
                      showToast(`Backend rejected update: ${res?.error || 'Error'}`, 'danger');
                    }
                  }}
                >
                  Apply Status Update
                </button>
              </div>
            </div>
          )}

          <PermissionGate allow="delivery.write">
            {order.status !== 'cancelled' && (
              <div className="crm-card">
                <div className="crm-card-header"><h2 className="crm-card-title">Assign Delivery Partner</h2></div>
                <div className="crm-card-body">
                  <div style={{ display: 'flex', gap: 8 }}>
                    <select className="crm-select" style={{ flex: 1 }} value={riderId} onChange={(e) => setRiderId(e.target.value)}>
                      <option value="">Select rider…</option>
                      {data.deliveryPartners.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.zone}){d.is_available ? ' ✓' : ' — Busy'}
                        </option>
                      ))}
                    </select>
                    <button
                      className="crm-btn crm-btn-gold"
                      disabled={!riderId}
                      onClick={() => {
                        assignDeliveryPartner(order.id, riderId);
                        setRiderId('');
                        showToast('Delivery partner assigned.', 'success');
                      }}
                    >
                      <Truck size={15} /> Assign
                    </button>
                  </div>
                </div>
              </div>
            )}
          </PermissionGate>
        </div>
      </div>

      <ConfirmModal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title={`Cancel ${order.id}?`}
        description="Cancelling stops fulfillment and appends an immutable tracking + audit entry."
        confirmLabel="Cancel Order"
        requireReason
        extraFields={
          order.payment_status === 'paid' && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, marginBottom: 14, cursor: 'pointer' }}>
              <input type="checkbox" checked={createRefund} onChange={(e) => setCreateRefund(e.target.checked)} />
              Automatically queue refund request for <strong>{formatINR(order.total_amount)}</strong>
            </label>
          )
        }
        onConfirm={async (reason) => {
          const res = await cancelOrder(order.id, reason, createRefund);
          if (res?.ok) {
            showToast(`Order ${order.id} cancelled on backend.`, 'danger');
          } else {
            showToast(`Backend rejected cancel: ${res?.error || 'Error'}`, 'danger');
          }
        }}
      />
    </div>
  );
}

export function DeliveryPartnersPage() {
  const { data, saveDeliveryPartner } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', vehicle_number: '', zone: '', is_available: true });

  if (!can('delivery.view')) return <AccessDeniedCard moduleName="Delivery Fleet" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Delivery Partners</h1>
          <p className="crm-page-subtitle">Manage local riders, availability toggles, zones, and active load.</p>
        </div>
        <PermissionGate allow="delivery.write">
          <button className="crm-btn crm-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Add Rider
          </button>
        </PermissionGate>
      </div>

      <div className="crm-card">
        <DataTable
          rows={data.deliveryPartners}
          columns={[
            { key: 'name', label: 'Rider', sortable: true, render: (d) => <div><strong>{d.name}</strong><div style={{ fontSize: 12, color: '#64748b' }} className="crm-num">{d.phone}</div></div> },
            { key: 'vehicle_number', label: 'Vehicle', render: (d) => <span className="crm-num">{d.vehicle_number}</span> },
            { key: 'zone', label: 'Zone', sortable: true },
            { key: 'active_orders', label: 'Active', align: 'right', render: (d) => <span className="crm-num">{d.active_orders}</span> },
            { key: 'completed_deliveries', label: 'Completed', sortable: true, align: 'right', render: (d) => <span className="crm-num">{d.completed_deliveries}</span> },
            { key: 'rating', label: 'Rating', render: (d) => <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#d97706', fontWeight: 600 }}><Star size={13} fill="#fbbf24" color="#d97706" /> {d.rating}</span> },
            {
              key: 'is_available',
              label: 'Available',
              render: (d) => (
                <button
                  className={`crm-switch ${d.is_available ? 'on' : ''}`}
                  disabled={!can('delivery.write')}
                  onClick={() => {
                    saveDeliveryPartner({ ...d, is_available: !d.is_available });
                    showToast(`${d.name} marked ${!d.is_available ? 'available' : 'offline'}.`, 'success');
                  }}
                >
                  <span className="crm-switch-knob" />
                </button>
              ),
            },
          ]}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Delivery Partner"
        footer={
          <>
            <button className="crm-btn crm-btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button
              className="crm-btn crm-btn-primary"
              onClick={() => {
                if (!form.name.trim()) return;
                saveDeliveryPartner(form);
                setForm({ name: '', phone: '', vehicle_number: '', zone: '', is_available: true });
                setModalOpen(false);
                showToast('Delivery partner added.', 'success');
              }}
            >
              Add Rider
            </button>
          </>
        }
      >
        <div className="crm-field"><label>Full Name</label><input className="crm-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="crm-field-grid">
          <div className="crm-field"><label>Phone</label><input className="crm-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 ..." /></div>
          <div className="crm-field"><label>Vehicle Number</label><input className="crm-input" value={form.vehicle_number} onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })} placeholder="TN-09-..." /></div>
        </div>
        <div className="crm-field"><label>Primary Zone</label><input className="crm-input" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} placeholder="e.g., South Chennai" /></div>
      </Modal>
    </div>
  );
}
