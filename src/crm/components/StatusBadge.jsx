import React from 'react';

const STATUS_STYLE_MAP = {
  approved: 'success',
  active: 'success',
  delivered: 'success',
  paid: 'success',
  success: 'success',
  completed: 'success',
  resolved: 'success',
  sent: 'success',
  verified: 'success',
  available: 'success',
  pending: 'warning',
  preparing: 'warning',
  requested: 'warning',
  scheduled: 'warning',
  waiting: 'warning',
  in_progress: 'info',
  confirmed: 'info',
  shipped: 'info',
  out_for_delivery: 'purple',
  refund_pending: 'warning',
  open: 'danger',
  rejected: 'danger',
  suspended: 'danger',
  cancelled: 'danger',
  failed: 'danger',
  blocked: 'danger',
  urgent: 'danger',
  high: 'warning',
  medium: 'info',
  low: 'neutral',
  inactive: 'neutral',
  draft: 'neutral',
  closed: 'neutral',
  refunded: 'purple',
  'high-value': 'gold',
  repeat: 'info',
  new: 'success',
  retail: 'info',
  food: 'warning',
  utility: 'neutral',
};

export default function StatusBadge({ status, label, dot = true }) {
  const key = String(status || '').toLowerCase();
  const variant = STATUS_STYLE_MAP[key] || 'neutral';
  const text = label || String(status || '—').replaceAll('_', ' ');
  return (
    <span className={`crm-badge crm-badge-${variant}`} style={{ textTransform: 'capitalize' }}>
      {dot && <span className="crm-badge-dot" />}
      {text}
    </span>
  );
}
