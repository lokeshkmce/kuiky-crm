import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Plus, CheckCircle2, Banknote } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import DataTable from '../components/DataTable';
import ExportMenu from '../components/ExportMenu';
import { Modal } from '../components/ConfirmModal';
import PermissionGate, { AccessDeniedCard } from '../components/PermissionGate';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { useToast } from '../context/ToastContext';
import { formatINR, formatDate, formatDateTime } from '../utils/format';

function FinanceTabs({ active }) {
  const tabs = [
    { key: 'payments', label: 'Transactions', to: '/crm/payments' },
    { key: 'refunds', label: 'Refunds', to: '/crm/finance/refunds' },
    { key: 'payouts', label: 'Vendor Payouts', to: '/crm/finance/payouts' },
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

export function TransactionsPage() {
  const { data, reconcilePayment } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');

  if (!can(['payments.view', 'payments.view_masked', 'refunds.request'])) {
    return <AccessDeniedCard moduleName="Payments & Finance" />;
  }

  const rows = data.payments.filter((p) => {
    if (filter === 'unreconciled') return !p.reconciled;
    if (filter !== 'all') return p.status === filter;
    return true;
  });

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Payments & Finance</h1>
          <p className="crm-page-subtitle">PayGlocal transaction ledger, reconciliation status, refunds, and vendor settlements.</p>
        </div>
        <ExportMenu
          filename="kuiky-payments"
          title="Transactions Ledger"
          headers={['Payment ID', 'Order ID', 'Method', 'Amount', 'Status', 'Reconciled', 'Gateway GID']}
          rows={rows.map((p) => [p.id, p.order_id, p.method, p.amount, p.status, p.reconciled ? 'Yes' : 'No', p.gateway_gid || 'COD'])}
        />
      </div>
      <FinanceTabs active="payments" />

      <div className="crm-card">
        <div className="crm-filter-bar">
          <select className="crm-select" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All transactions</option>
            <option value="success">Success</option>
            <option value="pending">Pending (COD)</option>
            <option value="refunded">Refunded</option>
            <option value="unreconciled">Unreconciled</option>
          </select>
        </div>
        <DataTable
          rows={rows}
          columns={[
            { key: 'id', label: 'Payment ID', render: (p) => <strong className="crm-num">{p.id}</strong> },
            { key: 'order_id', label: 'Order', render: (p) => <Link to={`/crm/orders/${p.order_id}`} className="crm-link crm-num">{p.order_id}</Link> },
            { key: 'method', label: 'Method' },
            { key: 'gateway_gid', label: 'PayGlocal GID', render: (p) => <code style={{ fontSize: 11.5 }}>{p.gateway_gid || '—'}</code> },
            { key: 'amount', label: 'Amount', sortable: true, align: 'right', render: (p) => <strong className="crm-num">{formatINR(p.amount)}</strong> },
            { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
            {
              key: 'reconciled',
              label: 'Reconciled',
              render: (p) =>
                p.reconciled ? (
                  <span className="crm-badge crm-badge-success"><CheckCircle2 size={11} /> Synced</span>
                ) : (
                  <PermissionGate allow="payments.reconcile" fallback={<span className="crm-badge crm-badge-warning">Pending</span>}>
                    <button
                      className="crm-btn crm-btn-secondary crm-btn-sm"
                      onClick={() => {
                        reconcilePayment(p.id);
                        showToast(`${p.id} reconciled with PayGlocal status.`, 'success');
                      }}
                    >
                      <RefreshCw size={12} /> Sync
                    </button>
                  </PermissionGate>
                ),
            },
            { key: 'created_at', label: 'Timestamp', render: (p) => formatDateTime(p.created_at) },
          ]}
        />
      </div>
    </div>
  );
}

export function RefundsPage() {
  const { data, createRefund, processRefund } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ order_id: data.orders[0]?.id || '', amount: '', reason: '' });

  if (!can(['refunds.view', 'refunds.request'])) return <AccessDeniedCard moduleName="Refunds" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Refund Management</h1>
          <p className="crm-page-subtitle">Track requested, approved, and gateway-completed refunds linked to orders.</p>
        </div>
        <PermissionGate allow={['refunds.write', 'refunds.request']}>
          <button className="crm-btn crm-btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Create Refund Request
          </button>
        </PermissionGate>
      </div>
      <FinanceTabs active="refunds" />

      <div className="crm-card">
        <DataTable
          rows={data.refunds}
          columns={[
            { key: 'id', label: 'Refund ID', render: (r) => <strong className="crm-num">{r.id}</strong> },
            { key: 'order_id', label: 'Order', render: (r) => <Link to={`/crm/orders/${r.order_id}`} className="crm-link crm-num">{r.order_id}</Link> },
            { key: 'amount', label: 'Amount', align: 'right', render: (r) => <strong className="crm-num">{formatINR(r.amount)}</strong> },
            { key: 'reason', label: 'Reason' },
            { key: 'gateway_refund_id', label: 'Gateway Ref', render: (r) => <code style={{ fontSize: 11.5 }}>{r.gateway_refund_id || '—'}</code> },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} /> },
            {
              key: 'actions',
              label: 'Actions',
              align: 'right',
              render: (r) => (
                <PermissionGate allow="refunds.write">
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    {r.status === 'requested' && (
                      <>
                        <button className="crm-btn crm-btn-success crm-btn-sm" onClick={() => { processRefund(r.id, 'approve'); showToast(`${r.id} approved.`, 'success'); }}>Approve</button>
                        <button className="crm-btn crm-btn-danger crm-btn-sm" onClick={() => { processRefund(r.id, 'reject'); showToast(`${r.id} rejected.`, 'danger'); }}>Reject</button>
                      </>
                    )}
                    {r.status === 'approved' && (
                      <button className="crm-btn crm-btn-primary crm-btn-sm" onClick={() => { processRefund(r.id, 'complete'); showToast(`${r.id} completed via gateway.`, 'success'); }}>Complete</button>
                    )}
                  </div>
                </PermissionGate>
              ),
            },
          ]}
        />
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Refund Request"
        footer={
          <>
            <button className="crm-btn crm-btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
            <button
              className="crm-btn crm-btn-primary"
              onClick={() => {
                if (!form.order_id || !form.amount || !form.reason.trim()) return;
                const pay = data.payments.find((p) => p.order_id === form.order_id);
                createRefund({ ...form, payment_id: pay?.id || null });
                setForm({ order_id: data.orders[0]?.id || '', amount: '', reason: '' });
                setModalOpen(false);
                showToast('Refund request queued.', 'success');
              }}
            >
              Submit Request
            </button>
          </>
        }
      >
        <div className="crm-field"><label>Order ID</label>
          <select className="crm-select" value={form.order_id} onChange={(e) => setForm({ ...form, order_id: e.target.value })}>
            {data.orders.map((o) => <option key={o.id} value={o.id}>{o.id} ({formatINR(o.total_amount)})</option>)}
          </select>
        </div>
        <div className="crm-field"><label>Refund Amount (₹)</label><input type="number" className="crm-input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="e.g., 249" /></div>
        <div className="crm-field"><label>Reason</label><textarea className="crm-textarea" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Explain refund justification…" /></div>
      </Modal>
    </div>
  );
}

export function PayoutsPage() {
  const { data, generatePayout, markPayoutPaid } = useCrmStore();
  const { can } = useCrmAuth();
  const { showToast } = useToast();
  const [genOpen, setGenOpen] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [utr, setUtr] = useState('');
  const [form, setForm] = useState({ shop_id: data.profiles[0]?.id || 201, period_start: '2026-12-16', period_end: '2026-12-31' });

  if (!can('payouts.view')) return <AccessDeniedCard moduleName="Vendor Payouts" />;

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Vendor Payouts</h1>
          <p className="crm-page-subtitle">Automated net calculation: <code>net = gross − commission − refund deductions</code>.</p>
        </div>
        <div className="crm-header-actions">
          <ExportMenu
            filename="kuiky-payouts"
            title="Vendor Payouts"
            headers={['Payout ID', 'Period', 'Gross', 'Commission', 'Refund Ded.', 'Net', 'Status', 'UTR']}
            rows={data.payouts.map((p) => [p.id, `${p.period_start}..${p.period_end}`, p.gross_amount, p.commission_amount, p.refund_deduction, p.net_amount, p.status, p.utr_reference || ''])}
          />
          <PermissionGate allow="payouts.write">
            <button className="crm-btn crm-btn-gold" onClick={() => setGenOpen(true)}>
              <Plus size={15} /> Generate Payout Batch
            </button>
          </PermissionGate>
        </div>
      </div>
      <FinanceTabs active="payouts" />

      <div className="crm-card">
        <DataTable
          rows={data.payouts}
          columns={[
            { key: 'id', label: 'Payout ID', render: (p) => <strong className="crm-num">{p.id}</strong> },
            { key: 'shop', label: 'Seller / Restaurant', render: (p) => data.profiles.find((s) => s.id === p.shop_id)?.shop_name || '—' },
            { key: 'period', label: 'Period', render: (p) => <span style={{ fontSize: 12.5 }}>{formatDate(p.period_start)} – {formatDate(p.period_end)}</span> },
            { key: 'gross_amount', label: 'Gross', align: 'right', render: (p) => <span className="crm-num">{formatINR(p.gross_amount)}</span> },
            { key: 'commission_amount', label: 'Commission', align: 'right', render: (p) => <span className="crm-num" style={{ color: '#dc2626' }}>−{formatINR(p.commission_amount)}</span> },
            { key: 'refund_deduction', label: 'Refunds', align: 'right', render: (p) => <span className="crm-num" style={{ color: '#d97706' }}>−{formatINR(p.refund_deduction)}</span> },
            { key: 'net_amount', label: 'Net Pay', align: 'right', render: (p) => <strong className="crm-num" style={{ color: '#059669', whiteSpace: 'nowrap' }}>{formatINR(p.net_amount)}</strong> },
            { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} /> },
            {
              key: 'actions',
              label: 'Action',
              align: 'right',
              render: (p) =>
                p.status === 'paid' ? (
                  <code style={{ fontSize: 11 }}>{p.utr_reference}</code>
                ) : (
                  <PermissionGate allow="payouts.write">
                    <button className="crm-btn crm-btn-success crm-btn-sm" onClick={() => { setPayModal(p); setUtr(''); }}>
                      <Banknote size={13} /> Mark Paid
                    </button>
                  </PermissionGate>
                ),
            },
          ]}
        />
      </div>

      <Modal
        open={genOpen}
        onClose={() => setGenOpen(false)}
        title="Generate Vendor Payout"
        footer={
          <>
            <button className="crm-btn crm-btn-secondary" onClick={() => setGenOpen(false)}>Cancel</button>
            <button className="crm-btn crm-btn-primary" onClick={() => { generatePayout(form); setGenOpen(false); showToast('Payout batch computed & queued.', 'success'); }}>
              Compute & Create
            </button>
          </>
        }
      >
        <div className="crm-field"><label>Vendor Profile</label>
          <select className="crm-select" value={form.shop_id} onChange={(e) => setForm({ ...form, shop_id: e.target.value })}>
            {data.profiles.map((s) => <option key={s.id} value={s.id}>{s.shop_name} ({s.commission_rate}% comm.)</option>)}
          </select>
        </div>
        <div className="crm-field-grid">
          <div className="crm-field"><label>Period Start</label><input type="date" className="crm-input" value={form.period_start} onChange={(e) => setForm({ ...form, period_start: e.target.value })} /></div>
          <div className="crm-field"><label>Period End</label><input type="date" className="crm-input" value={form.period_end} onChange={(e) => setForm({ ...form, period_end: e.target.value })} /></div>
        </div>
      </Modal>

      <Modal
        open={Boolean(payModal)}
        onClose={() => setPayModal(null)}
        title={`Settle ${payModal?.id} (${formatINR(payModal?.net_amount)})`}
        footer={
          <>
            <button className="crm-btn crm-btn-secondary" onClick={() => setPayModal(null)}>Cancel</button>
            <button
              className="crm-btn crm-btn-success"
              disabled={!utr.trim()}
              onClick={() => {
                markPayoutPaid(payModal.id, utr.trim());
                setPayModal(null);
                showToast(`Payout ${payModal.id} marked paid.`, 'success');
              }}
            >
              Confirm Settlement
            </button>
          </>
        }
      >
        <div className="crm-field">
          <label>Bank UTR / Reference Number</label>
          <input className="crm-input crm-num" value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="e.g., UTR43519900214" autoFocus />
        </div>
      </Modal>
    </div>
  );
}
