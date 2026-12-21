import React, { useState, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Search, AlertTriangle, ArrowLeft, Plus, CheckCircle2, XCircle, Save } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import ExportMenu from '../components/ExportMenu';
import ConfirmModal, { Modal } from '../components/ConfirmModal';
import PermissionGate, { AccessDeniedCard } from '../components/PermissionGate';
import NgrokImage, { openProtectedMedia } from '../components/NgrokImage';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { isFoodCategory, fetchProductImagesApi, fetchProductReviewsApi } from '../services/kuikyApi';
import { formatINR } from '../utils/format';

export function CatalogListPage({ mode = 'product', lowStockOnly = false }) {
  const { data, updateProduct } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const isFood = mode === 'food';

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [shopFilter, setShopFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  if (!can(isFood ? 'food.view' : 'products.view')) {
    return <AccessDeniedCard moduleName={isFood ? 'Food Menu' : 'Products'} />;
  }

  const basePath = isFood ? '/crm/food' : '/crm/products';
  const relevantShops = data.profiles.filter((p) => (isFood ? isFoodCategory(p.category_id, p.category_name) : !isFoodCategory(p.category_id, p.category_name)));
  const retailCategories = data.categories.filter((c) => !isFoodCategory(c.id, c.name) && c.is_active);
  const foodSubcats = data.subcategories.filter((s) => isFoodCategory(s.category_id, s.category_name));

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.products
      .filter((pr) => (isFood ? isFoodCategory(pr.category_id, pr.category_name) : !isFoodCategory(pr.category_id, pr.category_name)))
      .filter((pr) => {
        if (lowStockOnly && !pr.variations.some((v) => v.stock <= pr.low_stock_threshold)) return false;
        if (q && !`${pr.name} ${pr.sku_prefix} ${pr.shop_name || ''}`.toLowerCase().includes(q)) return false;
        if (shopFilter !== 'all' && String(pr.shop_id) !== shopFilter) return false;
        if (statusFilter !== 'all' && pr.approval_status !== statusFilter) return false;
        if (!isFood && catFilter !== 'all' && String(pr.category_id) !== catFilter) return false;
        if (isFood && catFilter !== 'all' && String(pr.subcategory_id) !== catFilter) return false;
        return true;
      })
      .map((pr) => {
        const minStock = Math.min(...pr.variations.map((v) => v.stock));
        const minPrice = Math.min(...pr.variations.map((v) => v.offer_price || v.price));
        return { ...pr, min_stock: minStock, min_price: minPrice };
      });
  }, [data.products, isFood, lowStockOnly, search, catFilter, shopFilter, statusFilter]);

  const columns = [
    {
      key: 'name',
      label: isFood ? 'Dish' : 'Product',
      sortable: true,
      render: (pr) => {
        const shop = data.profiles.find((p) => p.id === pr.shop_id);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <NgrokImage src={pr.image_url} alt={pr.name} className="crm-thumb" fallbackText={pr.name} />
            <div>
              <Link to={`${basePath}/${pr.id}`} className="crm-link">{pr.name}</Link>
              <div style={{ fontSize: 12, color: '#64748b' }}>{shop?.shop_name || pr.shop_name || '—'} · {pr.sku_prefix}</div>
            </div>
          </div>
        );
      },
    },
    {
      key: 'category',
      label: isFood ? 'Menu Section' : 'Subcategory',
      render: (pr) =>
        pr.subcategory_name ||
        data.subcategories.find((s) => s.id === pr.subcategory_id)?.name ||
        pr.category_name ||
        data.categories.find((c) => c.id === pr.category_id)?.name ||
        '—',
    },
    {
      key: 'min_price',
      label: 'From Price',
      sortable: true,
      align: 'right',
      render: (pr) => <strong className="crm-num">{formatINR(pr.min_price)}</strong>,
    },
    {
      key: 'min_stock',
      label: 'Lowest Stock',
      sortable: true,
      align: 'right',
      render: (pr) => {
        const isLow = pr.min_stock <= pr.low_stock_threshold;
        return (
          <span className={`crm-badge ${isLow ? 'crm-badge-danger' : 'crm-badge-success'} crm-num`}>
            {isLow && <AlertTriangle size={11} />}
            {pr.min_stock} units
          </span>
        );
      },
    },
    { key: 'units_sold', label: 'Sold', sortable: true, align: 'right', render: (pr) => <span className="crm-num">{pr.units_sold}</span> },
    { key: 'approval_status', label: 'Moderation', render: (pr) => <StatusBadge status={pr.approval_status} /> },
    {
      key: 'is_active',
      label: isFood ? 'Available' : 'Active',
      render: (pr) => (
        <button
          className={`crm-switch ${pr.is_active ? 'on' : ''}`}
          disabled={!can(isFood ? 'food.write' : 'products.write')}
          onClick={async () => {
            const res = await updateProduct(pr.id, { is_active: !pr.is_active }, isFood ? 'food.toggle_availability' : 'product.toggle_active');
            if (res?.ok) {
              showToast(`${pr.name} updated on backend.`, 'success');
            } else {
              showToast(`Backend rejected update: ${res?.error || 'Error'}`, 'danger');
            }
          }}
        >
          <span className="crm-switch-knob" />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">
            {isFood ? 'Food Menu Management' : lowStockOnly ? 'Low-Stock Alerts' : 'Retail Products'}
          </h1>
          <p className="crm-page-subtitle">
            {isFood
              ? 'Control dish availability, variation prices, and approval status across all restaurants.'
              : 'Moderate Fashion & Electronics listings, manage stock thresholds, and review SKU sales.'}
          </p>
        </div>
        <div className="crm-header-actions">
          {!isFood && (
            <>
              <Link to="/crm/products/categories" className="crm-btn crm-btn-secondary">Categories</Link>
              <Link to={lowStockOnly ? '/crm/products' : '/crm/products/low-stock'} className="crm-btn crm-btn-secondary">
                {lowStockOnly ? 'All Products' : 'Low Stock'}
              </Link>
            </>
          )}
          <ExportMenu
            filename={isFood ? 'kuiky-food-menu' : 'kuiky-products'}
            title={isFood ? 'Food Menu' : 'Products Catalog'}
            headers={['ID', 'Name', 'SKU', 'From Price', 'Min Stock', 'Sold', 'Status']}
            rows={rows.map((pr) => [pr.id, pr.name, pr.sku_prefix, pr.min_price, pr.min_stock, pr.units_sold, pr.approval_status])}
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
              placeholder="Search name or SKU…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="crm-select" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">{isFood ? 'All menu sections' : 'All categories'}</option>
            {(isFood ? foodSubcats : retailCategories).map((c) => (
              <option key={c.id} value={String(c.id)}>{c.name}</option>
            ))}
          </select>
          <select className="crm-select" value={shopFilter} onChange={(e) => setShopFilter(e.target.value)}>
            <option value="all">{isFood ? 'All restaurants' : 'All sellers'}</option>
            {relevantShops.map((s) => (
              <option key={s.id} value={String(s.id)}>{s.shop_name}</option>
            ))}
          </select>
          <select className="crm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All moderation</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        <DataTable columns={columns} rows={rows} />
      </div>
    </div>
  );
}

export function CatalogDetailPage({ mode = 'product' }) {
  const { id } = useParams();
  const { data, updateProduct, updateVariation } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const isFood = mode === 'food';

  const product = data.products.find((p) => String(p.id) === String(id));
  const [rejectOpen, setRejectOpen] = useState(false);
  const [edits, setEdits] = useState({});
  const [gallery, setGallery] = useState([]);
  const [reviews, setReviews] = useState([]);
  const basePath = isFood ? '/crm/food' : '/crm/products';

  React.useEffect(() => {
    if (!id) return;
    fetchProductImagesApi(id).then(setGallery).catch(() => setGallery([]));
    fetchProductReviewsApi(id).then(setReviews).catch(() => setReviews([]));
  }, [id]);

  if (!can(isFood ? 'food.view' : 'products.view')) {
    return <AccessDeniedCard moduleName="Catalog Detail" />;
  }
  if (!product) {
    return (
      <div className="crm-card"><div className="crm-empty">Item #{id} not found. <Link to={basePath} className="crm-link">Back</Link></div></div>
    );
  }

  const shop = data.profiles.find((p) => p.id === product.shop_id);
  const category = data.categories.find((c) => c.id === product.category_id);
  const canWrite = can(isFood ? 'food.write' : 'products.write');

  const getDraft = (v) => edits[v.id] || { price: v.price, offer_price: v.offer_price, stock: v.stock };
  const setDraftField = (v, field, val) =>
    setEdits((prev) => ({ ...prev, [v.id]: { ...getDraft(v), [field]: Number(val) } }));

  return (
    <div>
      <div className="crm-breadcrumb">
        <Link to={basePath}>{isFood ? 'Food Menu' : 'Products'}</Link> / <span>{product.sku_prefix}</span>
      </div>

      <div className="crm-page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {product.image_url && <NgrokImage src={product.image_url} alt={product.name} className="crm-thumb-lg" fallbackText={product.name} />}
          <div>
            <h1 className="crm-page-title">
              {product.name}
              <StatusBadge status={product.approval_status} />
            </h1>
            <p className="crm-page-subtitle">
              {category?.name || product.category_name} · {shop?.shop_name || product.shop_name} · SKU: {product.sku_prefix} · Low-stock threshold: {product.low_stock_threshold}
            </p>
          </div>
        </div>
        <div className="crm-header-actions">
          <Link to={basePath} className="crm-btn crm-btn-secondary"><ArrowLeft size={15} /> Back</Link>
          <PermissionGate allow={isFood ? 'food.write' : 'products.write'}>
            {product.approval_status !== 'approved' && (
              <button
                className="crm-btn crm-btn-success"
                onClick={async () => {
                  const res = await updateProduct(product.id, { approval_status: 'approved', is_active: true, rejection_reason: null }, 'product.approve');
                  if (res?.ok) showToast(`${product.name} approved on backend.`, 'success');
                  else showToast(`Backend rejected approval: ${res?.error || 'Error'}`, 'danger');
                }}
              >
                <CheckCircle2 size={15} /> Approve
              </button>
            )}
            {product.approval_status !== 'rejected' && (
              <button className="crm-btn crm-btn-danger" onClick={() => setRejectOpen(true)}>
                <XCircle size={15} /> Reject
              </button>
            )}
          </PermissionGate>
        </div>
      </div>

      <div className="crm-card">
        <div className="crm-card-header">
          <h2 className="crm-card-title">Variations, Pricing & Stock Editor</h2>
          <span style={{ fontSize: 12, color: '#64748b' }}>Edits persist immediately and record an audit diff</span>
        </div>
        <div className="crm-table-wrap">
          <table className="crm-table">
            <thead>
              <tr>
                <th>Variation</th>
                <th>MRP (₹)</th>
                <th>Offer Price (₹)</th>
                <th>Stock Units</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {product.variations.map((v) => {
                const draft = getDraft(v);
                const isLow = v.stock <= product.low_stock_threshold;
                return (
                  <tr key={v.id}>
                    <td style={{ fontWeight: 600 }}>{v.label}</td>
                    <td>
                      <input
                        type="number"
                        disabled={!canWrite}
                        className="crm-input crm-num"
                        style={{ width: 100 }}
                        value={draft.price}
                        onChange={(e) => setDraftField(v, 'price', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        disabled={!canWrite}
                        className="crm-input crm-num"
                        style={{ width: 100 }}
                        value={draft.offer_price}
                        onChange={(e) => setDraftField(v, 'offer_price', e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        disabled={!canWrite}
                        className="crm-input crm-num"
                        style={{ width: 90 }}
                        value={draft.stock}
                        onChange={(e) => setDraftField(v, 'stock', e.target.value)}
                      />
                    </td>
                    <td>
                      <span className={`crm-badge ${isLow ? 'crm-badge-danger' : 'crm-badge-success'}`}>
                        {isLow ? 'Low Stock' : 'In Stock'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        disabled={!canWrite || !edits[v.id]}
                        className="crm-btn crm-btn-primary crm-btn-sm"
                        onClick={async () => {
                          const res = await updateVariation(product.id, v.id, draft);
                          if (res?.ok) {
                            setEdits((prev) => {
                              const copy = { ...prev };
                              delete copy[v.id];
                              return copy;
                            });
                            showToast(`Saved ${v.label} on backend.`, 'success');
                          } else {
                            showToast(`Save failed on backend: ${res?.error || 'Error'}`, 'danger');
                          }
                        }}
                      >
                        <Save size={13} /> Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {(gallery.length > 0 || product.description) && (
        <div className="crm-card" style={{ marginTop: 18 }}>
          <div className="crm-card-header"><h2 className="crm-card-title">Gallery, Description &amp; Reviews ({reviews.length})</h2></div>
          <div className="crm-card-body">
            {product.description && <p style={{ margin: '0 0 14px', fontSize: 13.5, color: '#334155' }}>{product.description}</p>}
            {gallery.length > 0 && (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: reviews.length ? 14 : 0 }}>
                {gallery.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => openProtectedMedia(img.url)}
                    style={{ border: 'none', padding: 0, background: 'transparent', cursor: 'pointer' }}
                  >
                    <NgrokImage src={img.url} alt="" style={{ width: 88, height: 88, objectFit: 'cover', borderRadius: 10, border: '1px solid #e2e8f0' }} />
                  </button>
                ))}
              </div>
            )}
            {reviews.length === 0 ? (
              <div style={{ fontSize: 13, color: '#64748b' }}>No customer reviews yet for this item.</div>
            ) : (
              reviews.map((r, i) => (
                <div key={r.id || i} style={{ padding: '8px 0', borderTop: '1px solid #f1f5f9', fontSize: 13 }}>
                  <strong>{r.rating}/5</strong> — {r.comment}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title={`Reject ${product.name}?`}
        description="Rejected items are hidden from the storefront until the vendor updates and resubmits."
        confirmLabel="Reject Item"
        requireReason
        onConfirm={async (reason) => {
          const res = await updateProduct(product.id, { approval_status: 'rejected', is_active: false, rejection_reason: reason }, 'product.reject');
          if (res?.ok) showToast(`${product.name} rejected on backend.`, 'danger');
          else showToast(`Backend rejected update: ${res?.error || 'Error'}`, 'danger');
        }}
      />
    </div>
  );
}

export function CategoriesPage() {
  const { data, addCategory, toggleCategory, addSubcategory } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();

  const [catOpen, setCatOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', type: 'retail', commission_default: 10 });
  const [subForm, setSubForm] = useState({ name: '', category_id: 19 });

  if (!can('products.view')) return <AccessDeniedCard moduleName="Categories" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Categories & Subcategories</h1>
          <p className="crm-page-subtitle">
            Live taxonomy mirroring the 11 marketplace categories from <code>/kukiy/categories/</code>.
          </p>
        </div>
        <div className="crm-header-actions">
          <PermissionGate allow="categories.write">
            <button className="crm-btn crm-btn-secondary" onClick={() => setSubOpen(true)}>
              <Plus size={15} /> Add Subcategory
            </button>
            <button className="crm-btn crm-btn-primary" onClick={() => setCatOpen(true)}>
              <Plus size={15} /> Add Category
            </button>
          </PermissionGate>
        </div>
      </div>

      <div className="crm-grid-main-side">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Marketplace Categories ({data.categories.length})</h2></div>
          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead><tr><th>ID</th><th>Category</th><th>Type</th><th>Default Comm.</th><th>Status</th></tr></thead>
              <tbody>
                {data.categories.map((c) => (
                  <tr key={c.id}>
                    <td className="crm-num">#{c.id}</td>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td><StatusBadge status={c.type} dot={false} /></td>
                    <td className="crm-num">{c.commission_default}%</td>
                    <td>
                      <button
                        className={`crm-switch ${c.is_active ? 'on' : ''}`}
                        disabled={!can('categories.write')}
                        onClick={async () => {
                          const res = await toggleCategory(c.id);
                          if (res?.ok) showToast(`${c.name} updated on backend.`, 'success');
                          else showToast(`Backend rejected toggle: ${res?.error || 'Error'}`, 'danger');
                        }}
                      >
                        <span className="crm-switch-knob" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Subcategories ({data.subcategories.length})</h2></div>
          <div className="crm-card-body" style={{ padding: 0 }}>
            {data.subcategories.map((s) => {
              const parent = data.categories.find((c) => c.id === s.category_id);
              return (
                <div key={s.id} style={{ padding: '11px 18px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{s.name}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>{parent?.name}</div>
                  </div>
                  <StatusBadge status={s.is_active ? 'active' : 'inactive'} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <Modal
        open={catOpen}
        onClose={() => setCatOpen(false)}
        title="Add Marketplace Category"
        footer={
          <>
            <button className="crm-btn crm-btn-secondary" onClick={() => setCatOpen(false)}>Cancel</button>
            <button
              className="crm-btn crm-btn-primary"
              onClick={async () => {
                if (!catForm.name.trim()) return;
                const res = await addCategory(catForm);
                if (res?.ok) {
                  setCatForm({ name: '', type: 'retail', commission_default: 10 });
                  setCatOpen(false);
                  showToast('Category created on backend.', 'success');
                } else {
                  showToast(`Backend rejected category: ${res?.error || 'Error'}`, 'danger');
                }
              }}
            >
              Create
            </button>
          </>
        }
      >
        <div className="crm-field"><label>Category Name</label><input className="crm-input" value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="e.g., Home & Living" /></div>
        <div className="crm-field-grid">
          <div className="crm-field"><label>Type</label>
            <select className="crm-select" value={catForm.type} onChange={(e) => setCatForm({ ...catForm, type: e.target.value })}>
              <option value="retail">Retail</option>
              <option value="food">Food</option>
              <option value="utility">Utility</option>
            </select>
          </div>
          <div className="crm-field"><label>Default Commission %</label><input type="number" className="crm-input" value={catForm.commission_default} onChange={(e) => setCatForm({ ...catForm, commission_default: Number(e.target.value) })} /></div>
        </div>
      </Modal>

      <Modal
        open={subOpen}
        onClose={() => setSubOpen(false)}
        title="Add Subcategory"
        footer={
          <>
            <button className="crm-btn crm-btn-secondary" onClick={() => setSubOpen(false)}>Cancel</button>
            <button
              className="crm-btn crm-btn-primary"
              onClick={async () => {
                if (!subForm.name.trim()) return;
                const res = await addSubcategory({ ...subForm, category_id: Number(subForm.category_id) });
                if (res?.ok) {
                  setSubForm({ name: '', category_id: data.categories[0]?.id || 1 });
                  setSubOpen(false);
                  showToast('Subcategory created on backend.', 'success');
                } else {
                  showToast(`Backend rejected subcategory: ${res?.error || 'Error'}`, 'danger');
                }
              }}
            >
              Create
            </button>
          </>
        }
      >
        <div className="crm-field"><label>Parent Category</label>
          <select className="crm-select" value={subForm.category_id} onChange={(e) => setSubForm({ ...subForm, category_id: e.target.value })}>
            {data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="crm-field"><label>Subcategory Name</label><input className="crm-input" value={subForm.name} onChange={(e) => setSubForm({ ...subForm, name: e.target.value })} placeholder="e.g., Kids Wear" /></div>
      </Modal>
    </div>
  );
}
