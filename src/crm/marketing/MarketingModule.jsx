import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Send, Trash2 } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import { Modal } from '../components/ConfirmModal';
import PermissionGate, { AccessDeniedCard } from '../components/PermissionGate';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/format';

function MarketingTabs({ active }) {
  const tabs = [
    { key: 'coupons', label: 'Coupons', to: '/crm/marketing/coupons' },
    { key: 'campaigns', label: 'Campaigns', to: '/crm/marketing/campaigns' },
    { key: 'banners', label: 'Homepage Banners', to: '/crm/marketing/banners' },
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

export function CouponsPage() {
  const { data, saveCoupon, toggleCoupon } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ code: '', discount_type: 'flat', discount_value: 100, min_order_amount: 500, max_discount_amount: 100, usage_limit: 500, category_id: '', starts_at: '2026-12-20', ends_at: '2027-01-31', is_active: true });

  if (!can('marketing.view')) return <AccessDeniedCard moduleName="Marketing" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Coupons & Promo Codes</h1>
          <p className="crm-page-subtitle">Manage flat and percentage offers with min-order thresholds, caps, and usage tracking.</p>
        </div>
        <PermissionGate allow="marketing.write">
          <button className="crm-btn crm-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> Create Coupon</button>
        </PermissionGate>
      </div>
      <MarketingTabs active="coupons" />
      <div className="crm-card">
        <DataTable
          rows={data.coupons}
          columns={[
            { key: 'code', label: 'Code', render: (c) => <code style={{ fontWeight: 700, background: '#fef3c7', color: '#92400e', padding: '3px 8px', borderRadius: 6 }}>{c.code}</code> },
            { key: 'discount', label: 'Discount', render: (c) => <strong className="crm-num">{c.discount_type === 'percent' ? `${c.discount_value}%` : formatINR(c.discount_value)}</strong> },
            { key: 'min_order_amount', label: 'Min Order', align: 'right', render: (c) => <span className="crm-num">{formatINR(c.min_order_amount)}</span> },
            { key: 'usage', label: 'Redemptions', render: (c) => <span className="crm-num">{c.used_count} / {c.usage_limit}</span> },
            { key: 'dates', label: 'Validity', render: (c) => <span style={{ fontSize: 12 }}>{c.starts_at} → {c.ends_at}</span> },
            {
              key: 'is_active',
              label: 'Active',
              render: (c) => (
                <button className={`crm-switch ${c.is_active ? 'on' : ''}`} disabled={!can('marketing.write')} onClick={() => { toggleCoupon(c.id); showToast(`${c.code} toggled.`, 'success'); }}>
                  <span className="crm-switch-knob" />
                </button>
              ),
            },
          ]}
        />
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Coupon" footer={
        <>
          <button className="crm-btn crm-btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
          <button className="crm-btn crm-btn-primary" onClick={() => {
            if (!form.code.trim()) return;
            saveCoupon({ ...form, code: form.code.toUpperCase(), category_id: form.category_id ? Number(form.category_id) : null });
            setOpen(false);
            showToast('Coupon created.', 'success');
          }}>Save Coupon</button>
        </>
      }>
        <div className="crm-field-grid">
          <div className="crm-field"><label>Promo Code</label><input className="crm-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="NEWYEAR150" /></div>
          <div className="crm-field"><label>Discount Type</label>
            <select className="crm-select" value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
              <option value="flat">Flat ₹</option>
              <option value="percent">Percent %</option>
            </select>
          </div>
          <div className="crm-field"><label>Value</label><input type="number" className="crm-input" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })} /></div>
          <div className="crm-field"><label>Min Order ₹</label><input type="number" className="crm-input" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: Number(e.target.value) })} /></div>
          <div className="crm-field"><label>Starts At</label><input type="date" className="crm-input" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} /></div>
          <div className="crm-field"><label>Ends At</label><input type="date" className="crm-input" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}

export function CampaignsPage() {
  const { data, saveCampaign, dispatchCampaign } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', channel: 'whatsapp', segment: 'Repeat', coupon_code: 'FEAST100', status: 'draft', template_body: '' });

  if (!can('marketing.view')) return <AccessDeniedCard moduleName="Campaigns" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Marketing Campaigns</h1>
          <p className="crm-page-subtitle">Segment-targeted in-app, SMS, Email, and WhatsApp promotional broadcasts.</p>
        </div>
        <PermissionGate allow="marketing.write">
          <button className="crm-btn crm-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> New Campaign</button>
        </PermissionGate>
      </div>
      <MarketingTabs active="campaigns" />
      <div className="crm-card">
        <DataTable
          rows={data.campaigns}
          columns={[
            { key: 'name', label: 'Campaign', render: (c) => <div><strong>{c.name}</strong><div style={{ fontSize: 12, color: '#64748b' }}>{c.template_body}</div></div> },
            { key: 'channel', label: 'Channel', render: (c) => <StatusBadge status={c.channel} dot={false} /> },
            { key: 'segment', label: 'Segment' },
            { key: 'coupon_code', label: 'Coupon', render: (c) => c.coupon_code ? <code>{c.coupon_code}</code> : '—' },
            { key: 'sent_count', label: 'Delivered', align: 'right', render: (c) => <span className="crm-num">{c.sent_count}</span> },
            { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
            {
              key: 'action',
              label: '',
              align: 'right',
              render: (c) => c.status !== 'sent' && (
                <PermissionGate allow="marketing.write">
                  <button className="crm-btn crm-btn-gold crm-btn-sm" onClick={() => { dispatchCampaign(c.id); showToast(`Campaign "${c.name}" dispatched!`, 'success'); }}>
                    <Send size={12} /> Send Now
                  </button>
                </PermissionGate>
              ),
            },
          ]}
        />
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Campaign" footer={
        <>
          <button className="crm-btn crm-btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
          <button className="crm-btn crm-btn-primary" onClick={() => {
            if (!form.name.trim()) return;
            saveCampaign(form);
            setOpen(false);
            showToast('Campaign draft saved.', 'success');
          }}>Save Draft</button>
        </>
      }>
        <div className="crm-field"><label>Campaign Name</label><input className="crm-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="crm-field-grid">
          <div className="crm-field"><label>Channel</label>
            <select className="crm-select" value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
              <option value="whatsapp">WhatsApp</option>
              <option value="sms">SMS</option>
              <option value="email">Email</option>
              <option value="in_app">In-App</option>
            </select>
          </div>
          <div className="crm-field"><label>Target Segment</label>
            <select className="crm-select" value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value })}>
              <option value="All Active">All Active</option>
              <option value="High-Value">High-Value</option>
              <option value="Repeat">Repeat</option>
              <option value="New">New</option>
            </select>
          </div>
        </div>
        <div className="crm-field"><label>Message Body</label><textarea className="crm-textarea" value={form.template_body} onChange={(e) => setForm({ ...form, template_body: e.target.value })} /></div>
      </Modal>
    </div>
  );
}

export function BannersPage() {
  const { data, saveBanner, deleteBanner } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', prize_offer: '', description: '', shop_id: 201, start_date: '2026-12-20', end_date: '2027-01-20', is_active: true, accent: '#0f172a' });

  if (!can('marketing.view')) return <AccessDeniedCard moduleName="Banners" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Homepage Banners</h1>
          <p className="crm-page-subtitle">Syncs directly with the live storefront slider table (<code>/kukiy/Banners/</code>).</p>
        </div>
        <PermissionGate allow="marketing.write">
          <button className="crm-btn crm-btn-primary" onClick={() => setOpen(true)}><Plus size={15} /> Add Banner</button>
        </PermissionGate>
      </div>
      <MarketingTabs active="banners" />

      <div className="crm-grid-3">
        {data.banners.map((b) => {
          const shop = data.profiles.find((p) => p.id === b.shop_id);
          return (
            <div className="crm-card" key={b.id}>
              <div style={{ padding: 20, background: b.accent || '#0f172a', color: '#fff', minHeight: 132, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <span className="crm-badge crm-badge-gold" style={{ width: 'fit-content' }}>{b.prize_offer}</span>
                <div>
                  <h3 style={{ margin: '10px 0 4px', fontSize: 17 }}>{b.title}</h3>
                  <p style={{ margin: 0, fontSize: 12.5, opacity: 0.85 }}>{b.description}</p>
                </div>
              </div>
              <div className="crm-card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px' }}>
                <div style={{ fontSize: 12, color: '#64748b' }}>
                  <div><strong>{shop?.shop_name || 'Marketplace'}</strong></div>
                  <div>{b.start_date} → {b.end_date}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <StatusBadge status={b.is_active ? 'active' : 'inactive'} />
                  <PermissionGate allow="marketing.write">
                    <button className="crm-btn crm-btn-ghost crm-btn-sm" style={{ color: '#dc2626' }} onClick={() => { deleteBanner(b.id); showToast('Banner deleted.', 'danger'); }}>
                      <Trash2 size={14} />
                    </button>
                  </PermissionGate>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add Promotional Banner" footer={
        <>
          <button className="crm-btn crm-btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
          <button className="crm-btn crm-btn-primary" onClick={() => {
            if (!form.title.trim()) return;
            saveBanner({ ...form, shop_id: Number(form.shop_id) });
            setOpen(false);
            showToast('Banner published.', 'success');
          }}>Publish</button>
        </>
      }>
        <div className="crm-field"><label>Title</label><input className="crm-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
        <div className="crm-field-grid">
          <div className="crm-field"><label>Offer Badge</label><input className="crm-input" value={form.prize_offer} onChange={(e) => setForm({ ...form, prize_offer: e.target.value })} placeholder="Flat 20% OFF" /></div>
          <div className="crm-field"><label>Linked Store</label>
            <select className="crm-select" value={form.shop_id} onChange={(e) => setForm({ ...form, shop_id: e.target.value })}>
              {data.profiles.map((p) => <option key={p.id} value={p.id}>{p.shop_name}</option>)}
            </select>
          </div>
        </div>
        <div className="crm-field"><label>Description</label><textarea className="crm-textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      </Modal>
    </div>
  );
}
