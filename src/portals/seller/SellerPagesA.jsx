import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee, Package, ShoppingBag, MessageSquare, AlertTriangle,
  Plus, Search, Edit2, Trash2, Save,
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
} from 'recharts';
import KpiCard from '../../crm/components/KpiCard';
import DataTable from '../../crm/components/DataTable';
import StatusBadge from '../../crm/components/StatusBadge';
import { Modal } from '../../crm/components/ConfirmModal';
import NgrokImage from '../../crm/components/NgrokImage';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePortalStore } from '../context/PortalStoreContext';
import { useToast } from '../../crm/context/ToastContext';
import { formatINR } from '../../crm/utils/format';
import { isElectronicProduct, resolveSellerProfile } from './sellerHelpers';

export function SellerDashboard() {
  const { sellerUser } = usePortalAuth();
  const { state } = usePortalStore();
  const activeSeller = resolveSellerProfile(sellerUser, state.sellers);
  const myId = activeSeller?.id || sellerUser?.sellerId || 1;
  const myProducts = state.products.filter((p) => p.sellerId === myId && isElectronicProduct(p));
  const myProductNames = new Set(myProducts.map((p) => p.name.toLowerCase()));
  const myOrders = state.orders.filter(
    (o) => o.sellerId === myId && myProductNames.has(String(o.item || '').toLowerCase())
  );
  const myEnquiries = state.enquiries.filter((e) => e.sellerId === myId);
  const lowStock = myProducts.filter((p) => p.stock <= state.settings.seller.lowStockThreshold);
  const totalSales = state.salesTrend.reduce((sum, r) => sum + r.sellerSales, 0);

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Seller Dashboard</h1>
          <p className="crm-page-subtitle">Welcome back, {sellerUser?.name}. Here&apos;s how {sellerUser?.storeName} is performing.</p>
        </div>
        <div className="crm-header-actions">
          <Link to="/seller/products" className="crm-btn crm-btn-primary"><Plus size={15} /> Add Product</Link>
        </div>
      </div>

      <div className="crm-kpi-grid">
        <KpiCard label="Total Sales" value={formatINR(totalSales)} icon={IndianRupee} iconBg="#dbeafe" iconColor="#1d4ed8" delta="+19.6%" actionLabel="Orders" to="/seller/orders" />
        <KpiCard label="My Products" value={myProducts.length} icon={Package} iconBg="#d1fae5" iconColor="#047857" footer={`${lowStock.length} low stock`} actionLabel="Manage" to="/seller/products" />
        <KpiCard label="Orders to Fulfill" value={myOrders.filter((o) => o.status === 'pending' || o.status === 'confirmed').length} icon={ShoppingBag} iconBg="#fef3c7" iconColor="#b45309" footer={`${myOrders.length} total orders`} actionLabel="Orders" to="/seller/orders" />
        <KpiCard label="Open Enquiries" value={myEnquiries.filter((e) => e.status === 'open').length} icon={MessageSquare} iconBg="#ede9fe" iconColor="#6d28d9" footer={`${myEnquiries.length} total enquiries`} actionLabel="Reply" to="/seller/enquiries" />
      </div>

      <div className="crm-grid-main-side">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Store Sales Trend</h2></div>
          <div className="crm-card-body" style={{ height: 270 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={state.salesTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
                <Tooltip formatter={(v) => formatINR(v)} />
                <Area type="monotone" dataKey="sellerSales" name="Sales" stroke="#2563eb" strokeWidth={2.4} fill="#2563eb" fillOpacity={0.16} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header">
            <h2 className="crm-card-title">Low Stock Items</h2>
            <span className="crm-badge crm-badge-danger"><AlertTriangle size={11} /> {lowStock.length}</span>
          </div>
          <div className="crm-card-body" style={{ padding: 0 }}>
            {lowStock.length === 0 ? (
              <div className="crm-empty">All products well stocked.</div>
            ) : lowStock.map((p) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 18px', borderBottom: '1px solid #f1f5f9' }}>
                <div>
                  <strong style={{ fontSize: 13 }}>{p.name}</strong>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{p.sku}</div>
                </div>
                <span className="crm-badge crm-badge-danger crm-num">{p.stock} left</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="crm-grid-2">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Recent Orders</h2><Link to="/seller/orders" className="crm-link" style={{ fontSize: 12.5 }}>View all</Link></div>
          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead><tr><th>Order</th><th>Customer</th><th style={{ textAlign: 'right' }}>Total</th><th>Status</th></tr></thead>
              <tbody>
                {myOrders.slice(0, 5).map((o) => (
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

        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Latest Enquiries</h2><Link to="/seller/enquiries" className="crm-link" style={{ fontSize: 12.5 }}>Open inbox</Link></div>
          <div className="crm-card-body" style={{ padding: 0 }}>
            {myEnquiries.map((e) => (
              <div key={e.id} style={{ padding: '12px 18px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <strong style={{ fontSize: 13 }}>{e.subject}</strong>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{e.customerName} · {e.productName}</div>
                </div>
                <StatusBadge status={e.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SellerProfile() {
  const { sellerUser } = usePortalAuth();
  const { state, updateSeller } = usePortalStore();
  const { showToast } = useToast();
  const seller = resolveSellerProfile(sellerUser, state.sellers);
  const [form, setForm] = useState(seller || null);

  React.useEffect(() => {
    if (seller) setForm(seller);
  }, [seller]);

  if (!seller || !form) {
    return <div className="crm-card"><div className="crm-empty">Loading live store profile from /kukiy/…</div></div>;
  }

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Seller Profile <StatusBadge status={seller.approvalStatus} /></h1>
          <p className="crm-page-subtitle">Manage your store details, operating hours, and delivery preferences.</p>
        </div>
      </div>
      <div className="crm-grid-main-side">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Store Information</h2></div>
          <div className="crm-card-body">
            <div className="crm-field-grid">
              <div className="crm-field"><label>Store Name</label><input className="crm-input" value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} /></div>
              <div className="crm-field"><label>Owner Name</label><input className="crm-input" value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} /></div>
              <div className="crm-field"><label>Email</label><input className="crm-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="crm-field"><label>Phone</label><input className="crm-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="crm-field"><label>Business Hours</label><input className="crm-input" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></div>
              <div className="crm-field"><label>City</label><input className="crm-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
              <div className="crm-field"><label>GST Number</label><input className="crm-input" value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value })} /></div>
              <div className="crm-field"><label>Min Order (₹)</label><input type="number" className="crm-input" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: Number(e.target.value) })} /></div>
            </div>
            <div className="crm-field"><label>Store Address</label><textarea className="crm-textarea" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <button className="crm-btn crm-btn-primary" onClick={() => { updateSeller(seller.id, form); showToast('Store profile saved.', 'success'); }}>
              <Save size={15} /> Save Profile
            </button>
          </div>
        </div>
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Store Availability</h2></div>
          <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div><strong style={{ fontSize: 13.5 }}>Store Open</strong><div style={{ fontSize: 12, color: '#64748b' }}>Visible to shoppers</div></div>
              <button className={`crm-switch ${form.isOpen ? 'on' : ''}`} onClick={() => { const next = !form.isOpen; setForm({ ...form, isOpen: next }); updateSeller(seller.id, { isOpen: next }); showToast(`Store ${next ? 'opened' : 'closed'}.`, 'info'); }}>
                <span className="crm-switch-knob" />
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
              <div><strong style={{ fontSize: 13.5 }}>Accept Deliveries</strong><div style={{ fontSize: 12, color: '#64748b' }}>Allow online delivery orders</div></div>
              <button className={`crm-switch ${form.deliversOrders ? 'on' : ''}`} onClick={() => { const next = !form.deliversOrders; setForm({ ...form, deliversOrders: next }); updateSeller(seller.id, { deliversOrders: next }); showToast(`Deliveries ${next ? 'enabled' : 'paused'}.`, 'info'); }}>
                <span className="crm-switch-knob" />
              </button>
            </div>
            <div className="crm-kv" style={{ paddingTop: 10, borderTop: '1px solid #f1f5f9' }}>
              <span className="crm-kv-label">Category</span><span className="crm-kv-val">{seller.category}</span>
              <span className="crm-kv-label">ID Proof</span><span className="crm-kv-val">{seller.idProofType} (Verified)</span>
              <span className="crm-kv-label">Commission</span><span className="crm-kv-val">{seller.commission}%</span>
              <span className="crm-kv-label">Joined</span><span className="crm-kv-val">{seller.joinedAt}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const EMPTY_PROD = { name: '', subcategory: 'Electronics', sku: '', price: 0, mrp: 0, stock: 10, status: 'active', description: '' };

export function SellerProducts() {
  const { sellerUser } = usePortalAuth();
  const { state, addProduct, updateProduct, deleteProduct } = usePortalStore();
  const { showToast } = useToast();
  const activeSeller = resolveSellerProfile(sellerUser, state.sellers);
  const myId = activeSeller?.id || sellerUser?.sellerId || 1;
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_PROD);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.products.filter(
      (p) =>
        p.sellerId === myId &&
        isElectronicProduct(p) &&
        (!q || `${p.name} ${p.sku} ${p.subcategory}`.toLowerCase().includes(q))
    );
  }, [state.products, myId, search]);

  const openAdd = () => { setEditing(null); setForm(EMPTY_PROD); setOpen(true); };
  const openEdit = (p) => { setEditing(p); setForm({ ...p }); setOpen(true); };

  const save = async () => {
    if (!form.name.trim()) { showToast('Product name is required.', 'danger'); return; }
    const payload = { ...form, sku: form.sku.trim() || `AUTO-${Date.now().toString().slice(-4)}`, sellerId: myId, category: 'Products', subcategory: form.subcategory || 'Electronics', price: Number(form.price), mrp: Number(form.mrp), stock: Number(form.stock) };
    const res = editing ? await updateProduct(editing.id, payload) : await addProduct(payload);
    if (res?.ok) {
      showToast(
        editing
          ? `Updated "${form.name}" in database.`
          : `Saved "${form.name}" to database (ID #${res.id})!`,
        'success'
      );
      setOpen(false);
    } else {
      showToast(`Backend rejected save: ${res?.error || 'Error'}`, 'danger');
    }
  };

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Product Management</h1>
          <p className="crm-page-subtitle">
            {activeSeller ? `${activeSeller.shopName} (Shop #${myId})` : `Shop #${myId}`} — live Electronics products synced directly with database.
          </p>
        </div>
        <button className="crm-btn crm-btn-primary" onClick={openAdd}><Plus size={15} /> Add Product</button>
      </div>
      <div className="crm-card">
        <div className="crm-filter-bar">
          <div className="crm-filter-search">
            <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#94a3b8' }} />
            <input className="crm-input" style={{ width: '100%', paddingLeft: 34 }} placeholder="Search product or code…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>
        <DataTable
          rows={rows}
          columns={[
            {
              key: 'name', label: 'Product', sortable: true,
              render: (p) => (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <NgrokImage src={p.imageUrl} alt={p.name} className="crm-thumb" fallbackText={p.name} />
                  <div><strong>{p.name}</strong><div style={{ fontSize: 12, color: '#64748b' }}>{p.subcategory} · {p.sku}</div></div>
                </div>
              ),
            },
            { key: 'price', label: 'Price', sortable: true, align: 'right', render: (p) => <div><strong className="crm-num">{formatINR(p.price)}</strong><div style={{ fontSize: 11, color: '#94a3b8', textDecoration: 'line-through' }}>{formatINR(p.mrp)}</div></div> },
            { key: 'stock', label: 'Stock', sortable: true, align: 'right', render: (p) => <span className={`crm-badge ${p.stock <= 8 ? 'crm-badge-danger' : 'crm-badge-success'} crm-num`}>{p.stock}</span> },
            { key: 'sold', label: 'Sold', sortable: true, align: 'right', render: (p) => <span className="crm-num">{p.sold}</span> },
            {
              key: 'status', label: 'Active',
              render: (p) => (
                <button className={`crm-switch ${p.status === 'active' ? 'on' : ''}`} onClick={async () => {
                  const res = await updateProduct(p.id, { status: p.status === 'active' ? 'inactive' : 'active' });
                  if (res?.ok) showToast(`${p.name} updated on backend.`, 'success');
                  else showToast(`Backend rejected toggle: ${res?.error || 'Error'}`, 'danger');
                }}>
                  <span className="crm-switch-knob" />
                </button>
              ),
            },
            {
              key: 'actions', label: 'Action', align: 'right',
              render: (p) => (
                <div style={{ display: 'inline-flex', gap: 4, whiteSpace: 'nowrap' }}>
                  <button className="crm-btn crm-btn-secondary crm-btn-sm" onClick={() => openEdit(p)}><Edit2 size={13} /> Edit</button>
                  <button className="crm-btn crm-btn-ghost crm-btn-sm" style={{ color: '#dc2626', padding: '0 6px' }} onClick={async () => {
                    const res = await deleteProduct(p.id);
                    if (res?.ok) showToast(`${p.name} deleted from backend.`, 'success');
                    else showToast(`Backend rejected delete: ${res?.error || 'Error'}`, 'danger');
                  }}><Trash2 size={14} /></button>
                </div>
              ),
            },
          ]}
        />
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? `Edit ${editing.name}` : 'Add New Product'} footer={
        <>
          <button className="crm-btn crm-btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
          <button className="crm-btn crm-btn-primary" onClick={save}>{editing ? 'Save Changes' : 'Add Product'}</button>
        </>
      }>
        <div className="crm-field"><label>Product Name *</label><input className="crm-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="crm-field-grid">
          <div className="crm-field"><label>Product Code (Optional)</label><input className="crm-input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="e.g., HDPH-01 (auto-generated)" /></div>
          <div className="crm-field"><label>Subcategory</label><input className="crm-input" value={form.subcategory} onChange={(e) => setForm({ ...form, subcategory: e.target.value })} /></div>
          <div className="crm-field"><label>Selling Price (₹)</label><input type="number" className="crm-input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
          <div className="crm-field"><label>Original Price / MRP (₹)</label><input type="number" className="crm-input" value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} /></div>
          <div className="crm-field"><label>Stock Qty</label><input type="number" className="crm-input" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
          <div className="crm-field"><label>Status</label>
            <select className="crm-select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
        <div className="crm-field" style={{ marginBottom: 0 }}><label>Description</label><textarea className="crm-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      </Modal>
    </div>
  );
}
