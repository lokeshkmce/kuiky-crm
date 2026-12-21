import React, { useState, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, CheckCircle2, XCircle, Ban, ArrowLeft, Star, Percent } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import ExportMenu from '../components/ExportMenu';
import ConfirmModal from '../components/ConfirmModal';
import PermissionGate, { AccessDeniedCard } from '../components/PermissionGate';
import NgrokImage, { openProtectedMedia } from '../components/NgrokImage';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { isFoodCategory } from '../services/kuikyApi';
import { formatINR, formatDate } from '../utils/format';

/**
 * Unified Vendors module matching the shared Profile model in kuiky_crm_roadmap.md:
 * - mode="seller" (category_id !== 21)
 * - mode="restaurant" (category_id === 21)
 */
export function VendorsListPage({ mode = 'seller', approvalsOnly = false }) {
  const { data } = useCrmStore();
  const { can } = useCrmAuth();
  const isFood = mode === 'restaurant';
  const permView = isFood ? 'restaurants.view' : 'sellers.view';

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(approvalsOnly ? 'pending' : 'all');
  const [catFilter, setCatFilter] = useState('all');

  if (!can(permView)) {
    return <AccessDeniedCard moduleName={isFood ? 'Restaurants' : 'Sellers'} />;
  }

  const basePath = isFood ? '/crm/restaurants' : '/crm/sellers';
  const retailCategories = data.categories.filter((c) => !isFoodCategory(c.id, c.name) && c.is_active);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.profiles
      .filter((p) => (isFood ? isFoodCategory(p.category_id, p.category_name) : !isFoodCategory(p.category_id, p.category_name)))
      .filter((p) => {
        if (q && !`${p.shop_name} ${p.owner_name} ${p.email} ${p.city} ${p.gst_number}`.toLowerCase().includes(q)) return false;
        if (statusFilter !== 'all' && p.approval_status !== statusFilter) return false;
        if (!isFood && catFilter !== 'all' && String(p.category_id) !== catFilter) return false;
        return true;
      })
      .map((p) => {
        const itemCount = data.products.filter((pr) => pr.shop_id === p.id || pr.shop_name === p.shop_name).length;
        const sales = data.orders
          .filter((o) => o.shop_id === p.id && o.status !== 'cancelled')
          .reduce((s, o) => s + Number(o.total_amount), 0);
        return { ...p, item_count: itemCount, sales_total: sales };
      });
  }, [data.profiles, data.products, data.orders, isFood, search, statusFilter, catFilter]);

  const columns = [
    {
      key: 'shop_name',
      label: isFood ? 'Restaurant' : 'Seller Store',
      sortable: true,
      render: (p) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {p.shop_image ? (
            <NgrokImage src={p.shop_image} alt={p.shop_name} className="crm-thumb" fallbackText={p.shop_name} />
          ) : (
            <span className="crm-avatar">{(p.shop_name || 'K')[0].toUpperCase()}</span>
          )}
          <div>
            <Link to={`${basePath}/${p.id}`} className="crm-link">{p.shop_name}</Link>
            <div style={{ fontSize: 12, color: '#64748b' }}>{p.email} · {p.phone}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Category',
      render: (p) => data.categories.find((c) => c.id === p.category_id)?.name || '—',
    },
    { key: 'item_count', label: isFood ? 'Dishes' : 'Products', sortable: true, align: 'right', render: (p) => <span className="crm-num">{p.item_count}</span> },
    { key: 'commission_rate', label: 'Comm.', sortable: true, align: 'right', render: (p) => <span className="crm-num">{p.commission_rate}%</span> },
    { key: 'sales_total', label: 'Sales', sortable: true, align: 'right', render: (p) => <strong className="crm-num">{formatINR(p.sales_total)}</strong> },
    { key: 'approval_status', label: 'Approval', sortable: true, render: (p) => <StatusBadge status={p.approval_status} /> },
    {
      key: 'verified',
      label: isFood ? 'Delivery' : 'Active',
      render: (p) =>
        isFood ? (
          <StatusBadge status={p.delivers_orders ? 'active' : 'inactive'} label={p.delivers_orders ? 'Delivering' : 'Paused'} />
        ) : (
          <StatusBadge status={p.is_active ? 'active' : 'inactive'} />
        ),
    },
    {
      key: 'action',
      label: 'Action',
      align: 'right',
      render: (p) => (
        <Link to={`${basePath}/${p.id}`} className="crm-btn crm-btn-secondary crm-btn-sm">
          {p.approval_status === 'pending' ? 'Review' : 'Manage'}
        </Link>
      ),
    },
  ];

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">
            {isFood ? 'Restaurants' : 'Sellers'}
            {approvalsOnly && <span className="crm-badge crm-badge-warning">Approval Queue</span>}
          </h1>
          <p className="crm-page-subtitle">
            {isFood
              ? 'Verify food partners, manage delivery toggles, inspect menus, and track restaurant sales.'
              : 'Onboard retail sellers, approve KYC profiles, set commission percentages, and monitor GMV.'}
          </p>
        </div>
        <div className="crm-header-actions">
          <Link to={approvalsOnly ? basePath : `${basePath}/approvals`} className="crm-btn crm-btn-secondary">
            {approvalsOnly ? `All ${isFood ? 'Restaurants' : 'Sellers'}` : 'Approval Queue'}
          </Link>
          <ExportMenu
            filename={isFood ? 'kuiky-restaurants' : 'kuiky-sellers'}
            title={isFood ? 'Restaurants Directory' : 'Sellers Directory'}
            headers={['ID', 'Name', 'Owner', 'City', 'Commission %', 'Sales', 'Approval']}
            rows={rows.map((p) => [p.id, p.shop_name, p.owner_name, p.city, p.commission_rate, p.sales_total, p.approval_status])}
          />
        </div>
      </div>

      <div className="crm-card">
        <div className="crm-filter-bar">
          <div className="crm-filter-search">
            <Search size={15} style={{ position: 'absolute', left: 11, top: 12, color: '#94a3b8' }} />
            <input
              className="crm-input"
              style={{ width: '100%', paddingLeft: 34 }}
              placeholder="Search store, owner, city, GST…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="crm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All approval states</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="suspended">Suspended</option>
          </select>
          {!isFood && (
            <select className="crm-select" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="all">All retail categories</option>
              {retailCategories.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.name}</option>
              ))}
            </select>
          )}
        </div>
        <DataTable columns={columns} rows={rows} emptyText={`No ${isFood ? 'restaurants' : 'sellers'} match the filters.`} />
      </div>
    </div>
  );
}

export function VendorDetailPage({ mode = 'seller' }) {
  const { id } = useParams();
  const { data, updateVendorApproval, updateVendorCommission, updateVendorFlags } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const isFood = mode === 'restaurant';

  const [actionModal, setActionModal] = useState(null);
  const [commInput, setCommInput] = useState('');

  if (!can(isFood ? 'restaurants.view' : 'sellers.view')) {
    return <AccessDeniedCard moduleName={isFood ? 'Restaurant Detail' : 'Seller Detail'} />;
  }

  const vendor = data.profiles.find((p) => String(p.id) === String(id));
  const basePath = isFood ? '/crm/restaurants' : '/crm/sellers';

  if (!vendor) {
    return (
      <div className="crm-card">
        <div className="crm-empty">
          Profile #{id} not found. <Link to={basePath} className="crm-link">Go back</Link>
        </div>
      </div>
    );
  }

  const category = data.categories.find((c) => c.id === vendor.category_id);
  const items = data.products.filter((pr) => pr.shop_id === vendor.id);
  const orders = data.orders.filter((o) => o.shop_id === vendor.id);
  const sales = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + Number(o.total_amount), 0);

  return (
    <div>
      <div className="crm-breadcrumb">
        <Link to={basePath}>{isFood ? 'Restaurants' : 'Sellers'}</Link> / <span>{vendor.shop_name}</span>
      </div>

      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">
            {vendor.shop_name}
            <StatusBadge status={vendor.approval_status} />
          </h1>
          <p className="crm-page-subtitle">
            {category?.name} · {vendor.city} · Owner: {vendor.owner_name} ·{' '}
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: '#d97706', fontWeight: 600 }}>
              <Star size={13} fill="#fbbf24" color="#d97706" /> {vendor.rating}
            </span>
          </p>
        </div>
        <div className="crm-header-actions">
          <Link to={basePath} className="crm-btn crm-btn-secondary">
            <ArrowLeft size={15} /> Back
          </Link>
          <PermissionGate allow={isFood ? 'restaurants.approve' : 'sellers.approve'}>
            {vendor.approval_status !== 'approved' && (
              <button className="crm-btn crm-btn-success" onClick={() => setActionModal('approve')}>
                <CheckCircle2 size={15} /> Approve
              </button>
            )}
            {vendor.approval_status === 'pending' && (
              <button className="crm-btn crm-btn-danger" onClick={() => setActionModal('reject')}>
                <XCircle size={15} /> Reject
              </button>
            )}
            {vendor.approval_status === 'approved' && (
              <button className="crm-btn crm-btn-danger" onClick={() => setActionModal('suspend')}>
                <Ban size={15} /> Suspend
              </button>
            )}
          </PermissionGate>
        </div>
      </div>

      {vendor.rejection_reason && (
        <div style={{ background: '#fee2e2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: 10, padding: '12px 16px', marginBottom: 18, fontSize: 13 }}>
          <strong>Rejection / suspension note:</strong> {vendor.rejection_reason}
        </div>
      )}

      <div className="crm-grid-2">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">KYC & Business Profile</h2></div>
          <div className="crm-card-body">
            <div className="crm-kv">
              <span className="crm-kv-label">Profile ID</span><span className="crm-kv-val crm-num">#{vendor.id}</span>
              <span className="crm-kv-label">Owner</span><span className="crm-kv-val">{vendor.owner_name}</span>
              <span className="crm-kv-label">Phone</span><span className="crm-kv-val crm-num">{vendor.phone}</span>
              <span className="crm-kv-label">Email</span><span className="crm-kv-val">{vendor.email}</span>
              <span className="crm-kv-label">Address</span><span className="crm-kv-val">{vendor.address}</span>
              <span className="crm-kv-label">ID Proof</span>
              <span className="crm-kv-val">
                {vendor.id_proof_url ? (
                  <button
                    type="button"
                    className="crm-btn crm-btn-ghost crm-btn-sm"
                    style={{ padding: 0, height: 'auto', color: '#2563eb' }}
                    onClick={() => openProtectedMedia(vendor.id_proof_url)}
                  >
                    View {vendor.id_proof_type || 'Document'}
                  </button>
                ) : (
                  vendor.gst_number
                )}
              </span>
              {isFood && <><span className="crm-kv-label">Prep Time</span><span className="crm-kv-val">{vendor.prep_time_minutes ? `${vendor.prep_time_minutes} mins` : '—'}</span></>}
              <span className="crm-kv-label">Operating Hours</span><span className="crm-kv-val">{vendor.open_hours}</span>
              <span className="crm-kv-label">Joined</span><span className="crm-kv-val">{formatDate(vendor.created_at)}</span>
            </div>
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Operations & Commission</h2></div>
          <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="crm-mini-stats">
              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10 }}>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>Total Sales</div>
                <div className="crm-num" style={{ fontSize: 18, fontWeight: 700 }}>{formatINR(sales)}</div>
              </div>
              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10 }}>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>Orders</div>
                <div className="crm-num" style={{ fontSize: 18, fontWeight: 700 }}>{orders.length}</div>
              </div>
              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10 }}>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>{isFood ? 'Dishes' : 'SKUs'}</div>
                <div className="crm-num" style={{ fontSize: 18, fontWeight: 700 }}>{items.length}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderTop: '1px solid #f1f5f9' }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>Storefront Active</div>
                <div style={{ fontSize: 12, color: '#64748b' }}>Controls visibility on kuiky Web & Food</div>
              </div>
              <button
                className={`crm-switch ${vendor.is_active ? 'on' : ''}`}
                disabled={!can(isFood ? 'restaurants.write' : 'sellers.write')}
                onClick={async () => {
                  const res = await updateVendorFlags(vendor.id, { is_active: !vendor.is_active });
                  if (res?.ok) {
                    showToast(`${vendor.shop_name} ${!vendor.is_active ? 'activated' : 'deactivated'} on backend.`, 'success');
                  } else {
                    showToast(`Update rejected by backend: ${res?.error || 'Error'}`, 'danger');
                  }
                }}
              >
                <span className="crm-switch-knob" />
              </button>
            </div>

            {isFood && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 0', borderTop: '1px solid #f1f5f9' }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>Accepting Delivery Orders</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Live kitchen availability switch</div>
                </div>
                <button
                  className={`crm-switch ${vendor.delivers_orders ? 'on' : ''}`}
                  disabled={!can('restaurants.write')}
                  onClick={async () => {
                    const res = await updateVendorFlags(vendor.id, { delivers_orders: !vendor.delivers_orders });
                    if (res?.ok) {
                      showToast(`Delivery toggled ${!vendor.delivers_orders ? 'ON' : 'OFF'} on backend.`, 'success');
                    } else {
                      showToast(`Update rejected by backend: ${res?.error || 'Error'}`, 'danger');
                    }
                  }}
                >
                  <span className="crm-switch-knob" />
                </button>
              </div>
            )}

            <PermissionGate allow="sellers.commission">
              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 12 }}>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                  Platform Commission Rate (%)
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      className="crm-input crm-num"
                      style={{ width: '100%' }}
                      placeholder={String(vendor.commission_rate)}
                      value={commInput}
                      onChange={(e) => setCommInput(e.target.value)}
                    />
                    <Percent size={14} style={{ position: 'absolute', right: 10, top: 11, color: '#94a3b8' }} />
                  </div>
                  <button
                    className="crm-btn crm-btn-primary"
                    onClick={() => {
                      if (!commInput) return;
                      updateVendorCommission(vendor.id, Number(commInput));
                      setCommInput('');
                      showToast(`Commission set to ${commInput}% (local only — no backend commission API yet).`, 'info');
                    }}
                  >
                    Update
                  </button>
                </div>
                <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
                  Current rate: <strong>{vendor.commission_rate}%</strong> · <em>Local only until backend adds commission field</em>
                </div>
              </div>
            </PermissionGate>
          </div>
        </div>
      </div>

      {/* Catalog / Menu Table */}
      <div className="crm-card" style={{ marginBottom: 20 }}>
        <div className="crm-card-header">
          <h2 className="crm-card-title">{isFood ? 'Menu Items' : 'Listed Products'} ({items.length})</h2>
        </div>
        <div className="crm-table-wrap">
          <table className="crm-table">
            <thead><tr><th>Item</th><th>SKU</th><th>Variants</th><th>Units Sold</th><th>Approval</th><th>Active</th></tr></thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={6} className="crm-empty">No catalog items listed yet.</td></tr>
              ) : items.map((pr) => (
                <tr key={pr.id}>
                  <td>
                    <Link to={isFood ? `/crm/food/${pr.id}` : `/crm/products/${pr.id}`} className="crm-link">
                      {pr.name}
                    </Link>
                  </td>
                  <td className="crm-num">{pr.sku_prefix}</td>
                  <td className="crm-num">{pr.variations.length}</td>
                  <td className="crm-num">{pr.units_sold}</td>
                  <td><StatusBadge status={pr.approval_status} /></td>
                  <td><StatusBadge status={pr.is_active ? 'active' : 'inactive'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(actionModal)}
        onClose={() => setActionModal(null)}
        title={`${actionModal?.toUpperCase()} — ${vendor.shop_name}`}
        description={
          actionModal === 'approve'
            ? 'Approving sets is_verified=true and publishes this vendor on the live kuiky storefront.'
            : 'Please provide a clear reason for the vendor and audit log.'
        }
        confirmLabel={actionModal === 'approve' ? 'Approve Vendor' : actionModal === 'suspend' ? 'Suspend' : 'Reject'}
        confirmVariant={actionModal === 'approve' ? 'success' : 'danger'}
        requireReason={actionModal !== 'approve'}
        onConfirm={async (reason) => {
          const res = await updateVendorApproval(vendor.id, actionModal, reason);
          if (res?.ok) {
            showToast(`${vendor.shop_name} marked as ${actionModal} on backend.`, actionModal === 'approve' ? 'success' : 'danger');
          } else {
            showToast(`Action rejected by backend: ${res?.error || 'Error'}`, 'danger');
          }
        }}
      />
    </div>
  );
}
