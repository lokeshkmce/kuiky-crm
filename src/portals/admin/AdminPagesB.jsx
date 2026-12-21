import React, { useState, useMemo } from 'react';
import { Search, RotateCcw, Save } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line,
} from 'recharts';
import DataTable from '../../crm/components/DataTable';
import StatusBadge from '../../crm/components/StatusBadge';
import ExportMenu from '../../crm/components/ExportMenu';
import { Modal } from '../../crm/components/ConfirmModal';
import NgrokImage from '../../crm/components/NgrokImage';
import { usePortalStore } from '../context/PortalStoreContext';
import { useToast } from '../../crm/context/ToastContext';
import { formatINR } from '../../crm/utils/format';

export function AdminProducts() {
  const { state, updateProduct } = usePortalStore();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');

  const rows = state.products.filter((p) => {
    if (p.category !== 'Products') return false;
    const q = search.trim().toLowerCase();
    if (q && !`${p.name} ${p.sku} ${p.subcategory}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Product Overview</h1>
          <p className="crm-page-subtitle">Monitor retail products across all sellers.</p>
        </div>
        <ExportMenu
          filename="kuiky-admin-products"
          title="Products Overview"
          headers={['SKU', 'Name', 'Subcategory', 'Price', 'Stock', 'Sold', 'Status']}
          rows={rows.map((p) => [p.sku, p.name, p.subcategory, p.price, p.stock, p.sold, p.status])}
        />
      </div>
      <div className="crm-card">
        <div className="crm-filter-bar">
          <div className="crm-filter-search">
            <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#94a3b8' }} />
            <input className="crm-input" style={{ width: '100%', paddingLeft: 34 }} placeholder="Search product or SKU…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <DataTable
          rows={rows}
          columns={[
            {
              key: 'name', label: 'Product', sortable: true,
              render: (p) => {
                const seller = state.sellers.find((s) => s.id === p.sellerId);
                return (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <NgrokImage src={p.imageUrl} alt={p.name} className="crm-thumb" fallbackText={p.name} />
                    <div><strong>{p.name}</strong><div style={{ fontSize: 12, color: '#64748b' }}>{seller?.shopName || '—'} · {p.sku}</div></div>
                  </div>
                );
              },
            },
            { key: 'subcategory', label: 'Subcategory', render: (p) => <StatusBadge status="retail" label={p.subcategory} dot={false} /> },
            { key: 'price', label: 'Price', sortable: true, align: 'right', render: (p) => <strong className="crm-num">{formatINR(p.price)}</strong> },
            {
              key: 'stock', label: 'Stock', sortable: true, align: 'right',
              render: (p) => <span className={`crm-badge ${p.stock <= 8 ? 'crm-badge-danger' : 'crm-badge-success'} crm-num`}>{p.stock}</span>,
            },
            { key: 'sold', label: 'Sold', sortable: true, align: 'right', render: (p) => <span className="crm-num">{p.sold}</span> },
            {
              key: 'status', label: 'Active',
              render: (p) => (
                <button
                  className={`crm-switch ${p.status === 'active' ? 'on' : ''}`}
                  onClick={async () => {
                    const next = p.status === 'active' ? 'inactive' : 'active';
                    const res = await updateProduct(p.id, { status: next });
                    if (res?.ok) showToast(`${p.name} marked ${next} on backend.`, 'success');
                    else showToast(`Backend rejected update: ${res?.error || 'Error'}`, 'danger');
                  }}
                >
                  <span className="crm-switch-knob" />
                </button>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}

export function AdminOrders() {
  const { state, updateOrderStatus } = usePortalStore();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const rows = state.orders.filter((o) => {
    const q = search.trim().toLowerCase();
    if (q && !`${o.id} ${o.customerName} ${o.item}`.toLowerCase().includes(q)) return false;
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Order Monitoring</h1>
          <p className="crm-page-subtitle">Track marketplace orders and update fulfillment statuses.</p>
        </div>
        <ExportMenu
          filename="kuiky-admin-orders"
          title="Order Monitoring"
          headers={['Order ID', 'Customer', 'Item', 'Qty', 'Total', 'Payment', 'Status', 'Date']}
          rows={rows.map((o) => [o.id, o.customerName, o.item, o.qty, o.total, o.payment, o.status, o.date])}
        />
      </div>
      <div className="crm-card">
        <div className="crm-filter-bar">
          <div className="crm-filter-search">
            <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#94a3b8' }} />
            <input className="crm-input" style={{ width: '100%', paddingLeft: 34 }} placeholder="Search order ID, customer, item…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="crm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <DataTable
          rows={rows}
          columns={[
            { key: 'id', label: 'Order', render: (o) => <strong className="crm-num">{o.id}</strong> },
            {
              key: 'seller', label: 'Seller',
              render: (o) => state.sellers.find((s) => s.id === o.sellerId)?.shopName || '—',
            },
            { key: 'customerName', label: 'Customer' },
            { key: 'item', label: 'Item', render: (o) => <span>{o.item} <span style={{ color: '#64748b' }}>×{o.qty}</span></span> },
            { key: 'total', label: 'Total', sortable: true, align: 'right', render: (o) => <strong className="crm-num">{formatINR(o.total)}</strong> },
            { key: 'payment', label: 'Pay', render: (o) => <StatusBadge status={o.payment.toLowerCase()} label={o.payment} /> },
            { key: 'status', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
            {
              key: 'action', label: 'Action', align: 'right',
              render: (o) => <button className="crm-btn crm-btn-secondary crm-btn-sm" onClick={() => setSelected(o)}>Manage</button>,
            },
          ]}
        />
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Order ${selected?.id || ''}`}>
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="crm-kv">
              <span className="crm-kv-label">Customer</span><span className="crm-kv-val">{selected.customerName}</span>
              <span className="crm-kv-label">Item</span><span className="crm-kv-val">{selected.item} × {selected.qty}</span>
              <span className="crm-kv-label">Total</span><span className="crm-kv-val crm-num"><strong>{formatINR(selected.total)}</strong></span>
              <span className="crm-kv-label">Address</span><span className="crm-kv-val">{selected.address}</span>
            </div>
            <div className="crm-field" style={{ marginBottom: 0 }}>
              <label>Update Status</label>
              <select
                className="crm-select"
                value={selected.status}
                onChange={async (e) => {
                  const val = e.target.value;
                  const res = await updateOrderStatus(selected.id, val);
                  if (res?.ok) {
                    setSelected({ ...selected, status: val });
                    showToast(`${selected.id} updated to ${val} on backend.`, 'success');
                  } else {
                    showToast(`Backend rejected update: ${res?.error || 'Error'}`, 'danger');
                  }
                }}
              >
                {['pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function AdminAnalytics() {
  const { state } = usePortalStore();
  const topSellers = useMemo(() => (
    state.sellers.map((s) => ({
      ...s,
      revenue: state.orders.filter((o) => o.sellerId === s.id && o.status !== 'cancelled').reduce((sum, o) => sum + o.total, 0),
    })).sort((a, b) => b.revenue - a.revenue)
  ), [state.sellers, state.orders]);

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Sales Analytics</h1>
          <p className="crm-page-subtitle">Monthly revenue, order velocity, and top seller performance.</p>
        </div>
      </div>

      <div className="crm-grid-2">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Monthly Revenue Breakdown</h2></div>
          <div className="crm-card-body" style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={state.salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Legend />
                <Bar dataKey="products" name="Products" fill="#0f172a" radius={[5, 5, 0, 0]} />
                <Bar dataKey="restaurant" name="Restaurant" fill="#2563eb" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Monthly Orders Volume</h2></div>
          <div className="crm-card-body" style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={state.salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="orders" name="Orders" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="crm-card">
        <div className="crm-card-header"><h2 className="crm-card-title">Top Performing Sellers</h2></div>
        <div className="crm-table-wrap">
          <table className="crm-table">
            <thead><tr><th>Seller</th><th>Category</th><th>Status</th><th style={{ textAlign: 'right' }}>Orders GMV</th></tr></thead>
            <tbody>
              {topSellers.map((s) => (
                <tr key={s.id}>
                  <td><strong>{s.shopName}</strong><div style={{ fontSize: 12, color: '#64748b' }}>{s.city}</div></td>
                  <td>{s.category}</td>
                  <td><StatusBadge status={s.approvalStatus} /></td>
                  <td className="crm-num" style={{ textAlign: 'right', fontWeight: 700 }}>{formatINR(s.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminReports() {
  const { state } = usePortalStore();
  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Reports &amp; Exports</h1>
          <p className="crm-page-subtitle">Download static demo reports in CSV, Excel, or PDF format.</p>
        </div>
      </div>

      <div className="crm-grid-3">
        <div className="crm-card">
          <div className="crm-card-body">
            <h3 className="crm-card-title" style={{ marginBottom: 6 }}>Sales Summary Report</h3>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 14px' }}>6-month Products &amp; Restaurant GMV and order count.</p>
            <ExportMenu
              filename="kuiky-sales-summary"
              title="Sales Summary"
              headers={['Month', 'Products GMV', 'Restaurant GMV', 'Orders']}
              rows={state.salesTrend.map((r) => [r.month, r.products, r.restaurant, r.orders])}
            />
          </div>
        </div>
        <div className="crm-card">
          <div className="crm-card-body">
            <h3 className="crm-card-title" style={{ marginBottom: 6 }}>Sellers Directory Report</h3>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 14px' }}>All onboarded sellers, commission rates, and statuses.</p>
            <ExportMenu
              filename="kuiky-sellers-report"
              title="Sellers Report"
              headers={['ID', 'Shop', 'Owner', 'Category', 'City', 'Comm %', 'Status']}
              rows={state.sellers.map((s) => [s.id, s.shopName, s.ownerName, s.category, s.city, s.commission, s.approvalStatus])}
            />
          </div>
        </div>
        <div className="crm-card">
          <div className="crm-card-body">
            <h3 className="crm-card-title" style={{ marginBottom: 6 }}>Orders Ledger Report</h3>
            <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 14px' }}>Order line totals, payment mode, and fulfillment states.</p>
            <ExportMenu
              filename="kuiky-orders-report"
              title="Orders Report"
              headers={['Order ID', 'Customer', 'Item', 'Qty', 'Total', 'Payment', 'Status', 'Date']}
              rows={state.orders.map((o) => [o.id, o.customerName, o.item, o.qty, o.total, o.payment, o.status, o.date])}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminSettings() {
  const { state, updateSettings, resetPortalData } = usePortalStore();
  const { showToast } = useToast();
  const [form, setForm] = useState(state.settings.admin);

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Admin Settings</h1>
          <p className="crm-page-subtitle">Platform defaults and demo workspace controls.</p>
        </div>
        <button className="crm-btn crm-btn-secondary" onClick={() => { resetPortalData(); showToast('Demo data reset to defaults.', 'info'); }}>
          <RotateCcw size={15} /> Reset Demo Data
        </button>
      </div>
      <div className="crm-card" style={{ maxWidth: 640 }}>
        <div className="crm-card-body">
          <div className="crm-field"><label>Platform Name</label><input className="crm-input" value={form.platformName} onChange={(e) => setForm({ ...form, platformName: e.target.value })} /></div>
          <div className="crm-field-grid">
            <div className="crm-field"><label>Retail Commission (%)</label><input type="number" className="crm-input" value={form.defaultCommission} onChange={(e) => setForm({ ...form, defaultCommission: Number(e.target.value) })} /></div>
            <div className="crm-field"><label>Restaurant Commission (%)</label><input type="number" className="crm-input" value={form.restaurantCommission} onChange={(e) => setForm({ ...form, restaurantCommission: Number(e.target.value) })} /></div>
          </div>
          <div className="crm-field"><label>Support Email</label><input className="crm-input" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} /></div>
          <button className="crm-btn crm-btn-primary" onClick={() => { updateSettings('admin', form); showToast('Admin settings saved locally.', 'success'); }}>
            <Save size={15} /> Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
