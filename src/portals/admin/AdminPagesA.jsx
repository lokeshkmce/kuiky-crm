import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Store, Package, ShoppingBag, IndianRupee, Clock,
  Plus, Search, Edit2, Trash2, CheckCircle2, XCircle, Ban, ShieldBan, ShieldCheck,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell,
} from 'recharts';
import KpiCard from '../../crm/components/KpiCard';
import DataTable from '../../crm/components/DataTable';
import StatusBadge from '../../crm/components/StatusBadge';
import { Modal } from '../../crm/components/ConfirmModal';
import ExportMenu from '../../crm/components/ExportMenu';
import NgrokImage from '../../crm/components/NgrokImage';
import { usePortalStore } from '../context/PortalStoreContext';
import { useToast } from '../../crm/context/ToastContext';
import { formatINR } from '../../crm/utils/format';

export function AdminDashboard() {
  const { state } = usePortalStore();
  const pendingSellers = state.sellers.filter((s) => s.approvalStatus === 'pending');
  const liveSellers = state.sellers.filter((s) => s.approvalStatus === 'approved').length;
  const totalRevenue = state.salesTrend.reduce((sum, r) => sum + r.products + r.restaurant, 0);
  const prodRev = state.salesTrend.reduce((sum, r) => sum + r.products, 0);
  const restRev = state.salesTrend.reduce((sum, r) => sum + r.restaurant, 0);
  const split = [
    { name: 'Products', value: prodRev, color: '#0f172a' },
    { name: 'Restaurant', value: restRev, color: '#2563eb' },
  ];

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Admin Dashboard</h1>
          <p className="crm-page-subtitle">Platform overview across sellers, restaurants, orders, and customers.</p>
        </div>
        <div className="crm-header-actions">
          <Link to="/admin/sellers" className="crm-btn crm-btn-secondary">Manage Sellers</Link>
          <Link to="/admin/reports" className="crm-btn crm-btn-primary">Reports</Link>
        </div>
      </div>

      <div className="crm-kpi-grid">
        <KpiCard label="Total Sales" value={formatINR(totalRevenue)} icon={IndianRupee} iconBg="#dbeafe" iconColor="#1d4ed8" delta="+16.4%" actionLabel="Analytics" to="/admin/analytics" />
        <KpiCard label="Active Sellers" value={liveSellers} icon={Store} iconBg="#ede9fe" iconColor="#6d28d9" footer={`${state.sellers.length} total · ${pendingSellers.length} pending`} actionLabel="Sellers" to="/admin/sellers" />
        <KpiCard label="Products" value={state.products.filter((p) => p.category === 'Products').length} icon={Package} iconBg="#d1fae5" iconColor="#047857" footer={`${state.products.filter((p) => p.category === 'Products' && p.stock <= 8).length} low stock`} actionLabel="Catalog" to="/admin/products" />
        <KpiCard label="Customers" value={state.customers.length} icon={Users} iconBg="#fef3c7" iconColor="#b45309" footer={`${state.customers.filter((c) => c.status === 'active').length} active`} actionLabel="View" to="/admin/customers" />
      </div>

      <div className="crm-grid-main-side">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Sales Trend — Products vs Restaurant</h2></div>
          <div className="crm-card-body" style={{ height: 280 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={state.salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Area type="monotone" dataKey="products" name="Products" stroke="#0f172a" strokeWidth={2.2} fill="#0f172a" fillOpacity={0.1} />
                <Area type="monotone" dataKey="restaurant" name="Restaurant" stroke="#2563eb" strokeWidth={2.2} fill="#2563eb" fillOpacity={0.16} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Category Split</h2></div>
          <div className="crm-card-body">
            <div style={{ width: '100%', height: 185 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={split} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={3}>
                    {split.map((s) => <Cell key={s.name} fill={s.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatINR(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              {split.map((s) => (
                <div key={s.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: s.color }} /> {s.name}
                  </span>
                  <strong className="crm-num">{formatINR(s.value)}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="crm-grid-2">
        <div className="crm-card">
          <div className="crm-card-header">
            <h2 className="crm-card-title">Pending Seller Approvals</h2>
            <span className="crm-badge crm-badge-warning"><Clock size={11} /> {pendingSellers.length}</span>
          </div>
          <div className="crm-card-body" style={{ padding: 0 }}>
            {pendingSellers.length === 0 ? (
              <div className="crm-empty">All sellers reviewed.</div>
            ) : pendingSellers.map((s) => (
              <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '12px 18px', borderBottom: '1px solid #f1f5f9' }}>
                <div>
                  <strong style={{ fontSize: 13.5 }}>{s.shopName}</strong>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{s.category} · {s.city} · {s.ownerName}</div>
                </div>
                <Link to="/admin/sellers" className="crm-btn crm-btn-secondary crm-btn-sm">Review</Link>
              </div>
            ))}
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header">
            <h2 className="crm-card-title">Recent Orders</h2>
            <Link to="/admin/orders" className="crm-link" style={{ fontSize: 12.5 }}>View all</Link>
          </div>
          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead><tr><th>Order</th><th>Customer</th><th style={{ textAlign: 'right' }}>Total</th><th>Status</th></tr></thead>
              <tbody>
                {state.orders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td className="crm-num"><strong>{o.id}</strong></td>
                    <td>{o.customerName}</td>
                    <td className="crm-num" style={{ textAlign: 'right', fontWeight: 600 }}>{formatINR(o.total)}</td>
                    <td><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

const EMPTY_SELLER = {
  shopName: '', ownerName: '', email: '', phone: '', category: 'Products', subcategory: '',
  city: '', address: '', hours: '09:00 AM – 09:00 PM', gstNumber: '', idProofType: 'Voter ID',
  commission: 12, approvalStatus: 'pending',
};

export function AdminSellers() {
  const { state, addSeller, updateSeller, deleteSeller } = usePortalStore();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_SELLER);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.sellers.filter((s) => {
      if (q && !`${s.shopName} ${s.ownerName} ${s.email} ${s.city}`.toLowerCase().includes(q)) return false;
      if (catFilter !== 'all' && s.category !== catFilter) return false;
      if (statusFilter !== 'all' && s.approvalStatus !== statusFilter) return false;
      return true;
    });
  }, [state.sellers, search, catFilter, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_SELLER);
    setModalOpen(true);
  };

  const openEdit = (seller) => {
    setEditing(seller);
    setForm({ ...seller });
    setModalOpen(true);
  };

  const saveForm = async () => {
    if (!form.shopName.trim() || !form.ownerName.trim() || !form.email.trim()) {
      showToast('Shop name, owner name, and email are required.', 'danger');
      return;
    }
    const res = editing
      ? await updateSeller(editing.id, { ...form, commission: Number(form.commission) })
      : await addSeller({ ...form, commission: Number(form.commission) });
    if (res?.ok) {
      showToast(`${form.shopName} ${editing ? 'updated' : 'saved'} in database.`, 'success');
      setModalOpen(false);
    } else {
      showToast(`Backend rejected save: ${res?.error || 'Error'}`, 'danger');
    }
  };

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Seller Management</h1>
          <p className="crm-page-subtitle">Add, edit, approve, and manage retail &amp; restaurant sellers.</p>
        </div>
        <div className="crm-header-actions">
          <ExportMenu
            filename="kuiky-admin-sellers"
            title="Sellers Directory"
            headers={['Shop', 'Owner', 'Category', 'City', 'Email', 'Commission %', 'Status']}
            rows={rows.map((s) => [s.shopName, s.ownerName, s.category, s.city, s.email, s.commission, s.approvalStatus])}
          />
          <button className="crm-btn crm-btn-primary" onClick={openAdd}>
            <Plus size={15} /> Add Seller
          </button>
        </div>
      </div>

      <div className="crm-card">
        <div className="crm-filter-bar">
          <div className="crm-filter-search">
            <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#94a3b8' }} />
            <input className="crm-input" style={{ width: '100%', paddingLeft: 34 }} placeholder="Search seller, owner, city…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="crm-select" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">All categories</option>
            <option value="Products">Products</option>
            <option value="Restaurant">Restaurant</option>
          </select>
          <select className="crm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <DataTable
          rows={rows}
          columns={[
            {
              key: 'shopName', label: 'Seller', sortable: true,
              render: (s) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {s.shopImage ? (
                    <NgrokImage src={s.shopImage} alt={s.shopName} className="crm-thumb" fallbackText={s.shopName} />
                  ) : (
                    <span className="crm-avatar">{(s.shopName || 'K')[0].toUpperCase()}</span>
                  )}
                  <div>
                    <strong>{s.shopName}</strong>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{s.ownerName} · {s.city}</div>
                  </div>
                </div>
              ),
            },
            { key: 'category', label: 'Type', render: (s) => <StatusBadge status={s.category === 'Restaurant' ? 'food' : 'retail'} label={s.category} dot={false} /> },
            { key: 'email', label: 'Contact', render: (s) => <div style={{ fontSize: 12.5 }}><div>{s.phone}</div><div style={{ color: '#64748b' }}>{s.email}</div></div> },
            { key: 'commission', label: 'Comm.', align: 'right', render: (s) => <span className="crm-num">{s.commission}%</span> },
            { key: 'approvalStatus', label: 'Status', render: (s) => <StatusBadge status={s.approvalStatus} /> },
            {
              key: 'actions', label: 'Action', align: 'right',
              render: (s) => (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                  {s.approvalStatus === 'pending' && (
                    <>
                      <button className="crm-btn crm-btn-success crm-btn-sm" title="Approve" onClick={() => { updateSeller(s.id, { approvalStatus: 'approved', isOpen: true }); showToast(`${s.shopName} approved.`, 'success'); }}>
                        <CheckCircle2 size={13} />
                      </button>
                      <button className="crm-btn crm-btn-danger crm-btn-sm" title="Suspend" onClick={() => { updateSeller(s.id, { approvalStatus: 'suspended', isOpen: false }); showToast(`${s.shopName} rejected.`, 'danger'); }}>
                        <XCircle size={13} />
                      </button>
                    </>
                  )}
                  {s.approvalStatus === 'approved' && (
                    <button className="crm-btn crm-btn-ghost crm-btn-sm" title="Suspend" style={{ color: '#d97706' }} onClick={() => { updateSeller(s.id, { approvalStatus: 'suspended', isOpen: false }); showToast(`${s.shopName} suspended.`, 'danger'); }}>
                      <Ban size={13} />
                    </button>
                  )}
                  <button className="crm-btn crm-btn-secondary crm-btn-sm" onClick={() => openEdit(s)}>
                    <Edit2 size={13} /> Edit
                  </button>
                  <button className="crm-btn crm-btn-ghost crm-btn-sm" style={{ color: '#dc2626', padding: '0 6px' }} title="Delete" onClick={async () => {
                    const res = await deleteSeller(s.id);
                    if (res?.ok) showToast(`${s.shopName} deleted from database.`, 'success');
                    else showToast(`Backend rejected delete: ${res?.error || 'Error'}`, 'danger');
                  }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Seller — ${editing.shopName}` : 'Add New Seller'}
        wide
        footer={
          <>
            <button className="crm-btn crm-btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="crm-btn crm-btn-primary" onClick={saveForm}>{editing ? 'Save Changes' : 'Add Seller'}</button>
          </>
        }
      >
        <div className="crm-field-grid">
          <div className="crm-field"><label>Shop / Store Name *</label><input className="crm-input" value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} /></div>
          <div className="crm-field"><label>Owner Name *</label><input className="crm-input" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} /></div>
          <div className="crm-field"><label>Email *</label><input type="email" className="crm-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div className="crm-field"><label>Phone</label><input className="crm-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div className="crm-field"><label>Category</label>
            <select className="crm-select" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="Products">Products (Retail)</option>
              <option value="Restaurant">Restaurant (Food)</option>
            </select>
          </div>
          <div className="crm-field"><label>City</label><input className="crm-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div className="crm-field"><label>GST / Tax Number</label><input className="crm-input" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} /></div>
          <div className="crm-field"><label>Commission (%)</label><input type="number" min="0" max="50" className="crm-input" value={form.commission} onChange={(e) => setForm({ ...form, commission: e.target.value })} /></div>
          <div className="crm-field"><label>Business Hours</label><input className="crm-input" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></div>
          <div className="crm-field"><label>Approval Status</label>
            <select className="crm-select" value={form.approvalStatus} onChange={(e) => setForm({ ...form, approvalStatus: e.target.value })}>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>
        <div className="crm-field" style={{ marginBottom: 0 }}>
          <label>Store Address</label>
          <textarea className="crm-textarea" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
      </Modal>
    </div>
  );
}

export function AdminCustomers() {
  const { state, toggleCustomerStatus } = usePortalStore();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const rows = state.customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (q && !`${c.name} ${c.email} ${c.phone} ${c.city}`.toLowerCase().includes(q)) return false;
    if (statusFilter !== 'all' && c.status !== statusFilter) return false;
    return true;
  });

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Customer Overview</h1>
          <p className="crm-page-subtitle">View registered shoppers, spending totals, and access status.</p>
        </div>
      </div>
      <div className="crm-card">
        <div className="crm-filter-bar">
          <div className="crm-filter-search">
            <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#94a3b8' }} />
            <input className="crm-input" style={{ width: '100%', paddingLeft: 34 }} placeholder="Search customer, phone, email…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="crm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>
        <DataTable
          rows={rows}
          columns={[
            { key: 'name', label: 'Customer', sortable: true, render: (c) => <div><strong>{c.name}</strong><div style={{ fontSize: 12, color: '#64748b' }}>{c.city}</div></div> },
            { key: 'contact', label: 'Contact', render: (c) => <div style={{ fontSize: 12.5 }}><div>{c.phone}</div><div style={{ color: '#64748b' }}>{c.email}</div></div> },
            { key: 'totalOrders', label: 'Orders', sortable: true, align: 'right', render: (c) => <span className="crm-num">{c.totalOrders}</span> },
            { key: 'totalSpent', label: 'Total Spent', sortable: true, align: 'right', render: (c) => <strong className="crm-num">{formatINR(c.totalSpent)}</strong> },
            { key: 'lastOrder', label: 'Last Order' },
            { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
            {
              key: 'action', label: 'Action', align: 'right',
              render: (c) => (
                <button
                  className={`crm-btn crm-btn-sm ${c.status === 'active' ? 'crm-btn-ghost' : 'crm-btn-success'}`}
                  style={c.status === 'active' ? { color: '#dc2626' } : undefined}
                  onClick={() => { toggleCustomerStatus(c.id); showToast(`${c.name} ${c.status === 'active' ? 'blocked' : 'unblocked'}.`, 'info'); }}
                >
                  {c.status === 'active' ? <><ShieldBan size={13} /> Block</> : <><ShieldCheck size={13} /> Unblock</>}
                </button>
              ),
            },
          ]}
        />
      </div>
    </div>
  );
}
