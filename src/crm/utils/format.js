export function formatINR(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function maskPhone(phone, shouldMask = false) {
  if (!phone) return '—';
  if (!shouldMask) return phone;
  const clean = String(phone);
  return clean.slice(0, 4) + '****' + clean.slice(-2);
}

export function maskEmail(email, shouldMask = false) {
  if (!email) return '—';
  if (!shouldMask) return email;
  const [name, domain] = String(email).split('@');
  if (!domain) return '***';
  return `${name.slice(0, 2)}***@${domain}`;
}

export function initials(name) {
  if (!name) return 'K';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function getCustomerSegment(customer, orders) {
  const custOrders = orders.filter((o) => o.customer_id === customer.id && o.status !== 'cancelled');
  const count = custOrders.length;
  const spend = custOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  if (spend >= 10000) return 'High-Value';
  if (count >= 2) return 'Repeat';
  if (count === 1) return 'New';
  return 'Inactive';
}

export function nowIso() {
  return new Date().toISOString();
}
