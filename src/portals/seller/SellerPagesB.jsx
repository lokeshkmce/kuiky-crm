import React, { useState } from 'react';
import { Search, Send, CheckCircle2, CheckCheck, Save, RotateCcw } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import DataTable from '../../crm/components/DataTable';
import StatusBadge from '../../crm/components/StatusBadge';
import ExportMenu from '../../crm/components/ExportMenu';
import { Modal } from '../../crm/components/ConfirmModal';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePortalStore } from '../context/PortalStoreContext';
import { useToast } from '../../crm/context/ToastContext';
import { formatINR } from '../../crm/utils/format';
import { isElectronicProduct, resolveSellerProfile } from './sellerHelpers';

export function SellerOrders() {
  const { sellerUser } = usePortalAuth();
  const { state, updateOrderStatus } = usePortalStore();
  const { showToast } = useToast();
  const activeSeller = resolveSellerProfile(sellerUser, state.sellers);
  const myId = activeSeller?.id || sellerUser?.sellerId || 1;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const electronicNames = new Set(
    state.products.filter((p) => p.sellerId === myId && isElectronicProduct(p)).map((p) => p.name.toLowerCase())
  );

  const rows = state.orders.filter((o) => {
    if (o.sellerId !== myId) return false;
    if (!electronicNames.has(String(o.item || '').toLowerCase())) return false;
    const q = search.trim().toLowerCase();
    if (q && !`${o.id} ${o.customerName} ${o.item}`.toLowerCase().includes(q)) return false;
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Order Management</h1>
          <p className="crm-page-subtitle">Accept, pack, ship, and track orders for your store.</p>
        </div>
        <ExportMenu
          filename="kuiky-seller-orders"
          title="Seller Orders"
          headers={['Order ID', 'Customer', 'Item', 'Qty', 'Total', 'Payment', 'Status', 'Date']}
          rows={rows.map((o) => [o.id, o.customerName, o.item, o.qty, o.total, o.payment, o.status, o.date])}
        />
      </div>
      <div className="crm-card">
        <div className="crm-filter-bar">
          <div className="crm-filter-search">
            <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#94a3b8' }} />
            <input className="crm-input" style={{ width: '100%', paddingLeft: 34 }} placeholder="Search order, customer, item…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="crm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <DataTable
          rows={rows}
          columns={[
            { key: 'id', label: 'Order ID', render: (o) => <strong className="crm-num">{o.id}</strong> },
            { key: 'customerName', label: 'Customer' },
            { key: 'item', label: 'Item', render: (o) => <span>{o.item} <span style={{ color: '#64748b' }}>×{o.qty}</span></span> },
            { key: 'total', label: 'Total', align: 'right', render: (o) => <strong className="crm-num">{formatINR(o.total)}</strong> },
            { key: 'payment', label: 'Payment', render: (o) => <StatusBadge status={o.payment.toLowerCase()} label={o.payment} /> },
            { key: 'status', label: 'Status', render: (o) => <StatusBadge status={o.status} /> },
            { key: 'date', label: 'Date' },
            { key: 'action', label: 'Action', align: 'right', render: (o) => <button className="crm-btn crm-btn-secondary crm-btn-sm" onClick={() => setSelected(o)}>Manage</button> },
          ]}
        />
      </div>

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Order ${selected?.id || ''}`}>
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="crm-kv">
              <span className="crm-kv-label">Customer</span><span className="crm-kv-val">{selected.customerName}</span>
              <span className="crm-kv-label">Product</span><span className="crm-kv-val">{selected.item} × {selected.qty}</span>
              <span className="crm-kv-label">Amount</span><span className="crm-kv-val crm-num"><strong>{formatINR(selected.total)}</strong></span>
              <span className="crm-kv-label">Delivery To</span><span className="crm-kv-val">{selected.address}</span>
            </div>
            <div className="crm-field" style={{ marginBottom: 0 }}>
              <label>Update Fulfillment Status</label>
              <select className="crm-select" value={selected.status} onChange={(e) => { updateOrderStatus(selected.id, e.target.value); setSelected({ ...selected, status: e.target.value }); showToast(`${selected.id} moved to ${e.target.value}.`, 'success'); }}>
                {['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function SellerCustomers() {
  const { sellerUser } = usePortalAuth();
  const { state } = usePortalStore();
  const myId = sellerUser?.sellerId || 1;
  const [search, setSearch] = useState('');
  const rows = state.customers.filter((c) => {
    if (!c.sellerIds.includes(myId)) return false;
    const q = search.trim().toLowerCase();
    return !q || `${c.name} ${c.email} ${c.city}`.toLowerCase().includes(q);
  });

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Customers</h1>
          <p className="crm-page-subtitle">Shoppers who have ordered from your store.</p>
        </div>
      </div>
      <div className="crm-card">
        <div className="crm-filter-bar">
          <div className="crm-filter-search">
            <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#94a3b8' }} />
            <input className="crm-input" style={{ width: '100%', paddingLeft: 34 }} placeholder="Search customer, city…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <DataTable
          rows={rows}
          columns={[
            { key: 'name', label: 'Customer', sortable: true, render: (c) => <div><strong>{c.name}</strong><div style={{ fontSize: 12, color: '#64748b' }}>{c.city}</div></div> },
            { key: 'contact', label: 'Contact', render: (c) => <div style={{ fontSize: 12.5 }}><div>{c.phone}</div><div style={{ color: '#64748b' }}>{c.email}</div></div> },
            { key: 'totalOrders', label: 'Orders', align: 'right', render: (c) => <span className="crm-num">{c.totalOrders}</span> },
            { key: 'totalSpent', label: 'Total Spent', align: 'right', render: (c) => <strong className="crm-num">{formatINR(c.totalSpent)}</strong> },
            { key: 'lastOrder', label: 'Last Order' },
          ]}
        />
      </div>
    </div>
  );
}

export function SellerEnquiries() {
  const { sellerUser } = usePortalAuth();
  const { state, replyEnquiry, resolveEnquiry } = usePortalStore();
  const { showToast } = useToast();
  const myId = sellerUser?.sellerId || 1;
  const list = state.enquiries.filter((e) => e.sellerId === myId);
  const [activeId, setActiveId] = useState(list[0]?.id || null);
  const [reply, setReply] = useState('');
  const active = list.find((e) => e.id === activeId) || list[0];

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Customer Enquiries</h1>
          <p className="crm-page-subtitle">Answer product questions, bulk requests, and warranty queries.</p>
        </div>
      </div>

      <div className="crm-grid-main-side">
        <div className="crm-card">
          <div className="crm-card-header">
            <div>
              <h2 className="crm-card-title">{active?.subject || 'Select an enquiry'}</h2>
              {active && <div style={{ fontSize: 12, color: '#64748b' }}>{active.customerName} · {active.productName}</div>}
            </div>
            {active && active.status !== 'resolved' && (
              <button className="crm-btn crm-btn-success crm-btn-sm" onClick={() => { resolveEnquiry(active.id); showToast('Marked resolved.', 'success'); }}>
                <CheckCircle2 size={13} /> Resolve
              </button>
            )}
          </div>
          <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {active?.messages.map((m, idx) => (
              <div key={idx} style={{ padding: '11px 14px', borderRadius: 10, background: m.sender === 'seller' ? '#eff6ff' : '#f8fafc', border: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#64748b', marginBottom: 4 }}>
                  <strong style={{ color: '#0f172a', textTransform: 'capitalize' }}>{m.sender}</strong>
                  <span>{m.time}</span>
                </div>
                <div style={{ fontSize: 13.5, color: '#1e293b' }}>{m.text}</div>
              </div>
            ))}
            {active && (
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input className="crm-input" style={{ flex: 1 }} placeholder="Write your reply…" value={reply} onChange={(e) => setReply(e.target.value)} />
                <button className="crm-btn crm-btn-primary" disabled={!reply.trim()} onClick={() => { replyEnquiry(active.id, reply.trim()); setReply(''); showToast('Reply sent.', 'success'); }}>
                  <Send size={14} /> Send
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Inbox ({list.length})</h2></div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {list.map((e) => (
              <button
                key={e.id}
                onClick={() => setActiveId(e.id)}
                style={{
                  textAlign: 'left', padding: '13px 16px', border: 'none', borderBottom: '1px solid #f1f5f9',
                  background: e.id === active?.id ? '#eff6ff' : '#fff', cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 3 }}>
                  <strong style={{ fontSize: 13, color: '#0f172a' }}>{e.id}</strong>
                  <StatusBadge status={e.status} />
                </div>
                <div style={{ fontSize: 13, fontWeight: 500, color: '#1e293b' }}>{e.subject}</div>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>{e.customerName} · {e.date}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SellerSales() {
  const { sellerUser } = usePortalAuth();
  const { state } = usePortalStore();
  const activeSeller = resolveSellerProfile(sellerUser, state.sellers);
  const myId = activeSeller?.id || sellerUser?.sellerId || 1;
  const topProducts = state.products
    .filter((p) => p.sellerId === myId && isElectronicProduct(p))
    .sort((a, b) => b.sold - a.sold);
  const totalSales = state.salesTrend.reduce((s, r) => s + r.sellerSales, 0);

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Sales Overview</h1>
          <p className="crm-page-subtitle">Monthly revenue performance and top-selling items.</p>
        </div>
        <ExportMenu
          filename="kuiky-seller-sales"
          title="Seller Sales"
          headers={['Month', 'Sales (INR)', 'Orders']}
          rows={state.salesTrend.map((r) => [r.month, r.sellerSales, r.orders])}
        />
      </div>
      <div className="crm-kpi-grid">
        <div className="crm-kpi-card"><span className="crm-kpi-label">6-Month Revenue</span><div className="crm-kpi-value crm-num">{formatINR(totalSales)}</div></div>
        <div className="crm-kpi-card"><span className="crm-kpi-label">Latest Day Sales</span><div className="crm-kpi-value crm-num">{formatINR(state.salesTrend[state.salesTrend.length - 1]?.sellerSales || 0)}</div></div>
        <div className="crm-kpi-card"><span className="crm-kpi-label">Active Products</span><div className="crm-kpi-value crm-num">{topProducts.filter((p) => p.status === 'active').length}</div></div>
        <div className="crm-kpi-card"><span className="crm-kpi-label">Total Units Sold</span><div className="crm-kpi-value crm-num">{topProducts.reduce((s, p) => s + p.sold, 0)}</div></div>
      </div>
      <div className="crm-grid-main-side">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Monthly Revenue</h2></div>
          <div className="crm-card-body" style={{ height: 290 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={state.salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Bar dataKey="sellerSales" name="Sales" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Best-Selling Products</h2></div>
          <div className="crm-card-body" style={{ padding: 0 }}>
            {topProducts.map((p) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 18px', borderBottom: '1px solid #f1f5f9', fontSize: 13 }}>
                <div><strong>{p.name}</strong><div style={{ fontSize: 12, color: '#64748b' }}>{formatINR(p.price)}</div></div>
                <strong className="crm-num">{p.sold} sold</strong>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SellerNotifications() {
  const { state, markNotifRead, markAllNotifsRead } = usePortalStore();
  const { showToast } = useToast();
  const items = state.notifications.filter((n) => n.scope === 'seller');

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Notifications</h1>
          <p className="crm-page-subtitle">Order updates, stock alerts, and customer enquiry notifications.</p>
        </div>
        <button className="crm-btn crm-btn-secondary" onClick={() => { markAllNotifsRead('seller'); showToast('All marked read.', 'success'); }}>
          <CheckCheck size={15} /> Mark All Read
        </button>
      </div>
      <div className="crm-card">
        {items.map((n) => (
          <div key={n.id} style={{ padding: '14px 20px', borderBottom: '1px solid #f1f5f9', background: n.read ? '#fff' : '#eff6ff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <strong style={{ fontSize: 14 }}>{n.title}</strong>
              <div style={{ fontSize: 13, color: '#475569' }}>{n.body}</div>
              <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{n.time}</div>
            </div>
            {!n.read && <button className="crm-btn crm-btn-ghost crm-btn-sm" onClick={() => markNotifRead(n.id)}>Mark read</button>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SellerSettings() {
  const { state, updateSettings, resetPortalData } = usePortalStore();
  const { showToast } = useToast();
  const [form, setForm] = useState(state.settings.seller);

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Seller Settings</h1>
          <p className="crm-page-subtitle">Alert preferences, low-stock threshold, and payout details (static demo).</p>
        </div>
        <button className="crm-btn crm-btn-secondary" onClick={() => { resetPortalData(); showToast('Demo data reset.', 'info'); }}>
          <RotateCcw size={15} /> Reset Demo Data
        </button>
      </div>
      <div className="crm-card" style={{ maxWidth: 640 }}>
        <div className="crm-card-body">
          <div className="crm-field-grid">
            <div className="crm-field"><label>Bank Account (Demo)</label><input className="crm-input" value={form.bankAccount} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} /></div>
            <div className="crm-field"><label>IFSC Code</label><input className="crm-input" value={form.ifsc} onChange={(e) => setForm({ ...form, ifsc: e.target.value })} /></div>
            <div className="crm-field"><label>Payout Cycle</label><input className="crm-input" value={form.payoutCycle} readOnly /></div>
            <div className="crm-field"><label>Low-Stock Threshold</label><input type="number" className="crm-input" value={form.lowStockThreshold} onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })} /></div>
          </div>
          {['notifyNewOrders', 'notifyEnquiries', 'notifyLowStock'].map((k) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid #f1f5f9' }}>
              <span style={{ fontSize: 13.5, fontWeight: 500 }}>
                {k === 'notifyNewOrders' ? 'New order alerts' : k === 'notifyEnquiries' ? 'Customer enquiry alerts' : 'Low-stock alerts'}
              </span>
              <button className={`crm-switch ${form[k] ? 'on' : ''}`} onClick={() => setForm({ ...form, [k]: !form[k] })}>
                <span className="crm-switch-knob" />
              </button>
            </div>
          ))}
          <button className="crm-btn crm-btn-primary" style={{ marginTop: 14 }} onClick={() => { updateSettings('seller', form); showToast('Seller settings saved.', 'success'); }}>
            <Save size={15} /> Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
