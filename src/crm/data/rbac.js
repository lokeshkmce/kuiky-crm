// Super Admin role configuration
export const CRM_ROLES = [
  {
    code: 'super_admin',
    short: 'SA',
    name: 'Super Admin',
    description: 'Full unrestricted access across marketplace operations, finance, staff, and audit logs.',
    permissions: ['*'],
  },
];

export const ROLE_MAP = Object.fromEntries(CRM_ROLES.map((r) => [r.code, r]));

export function hasPermission(roleCode, permission) {
  const role = ROLE_MAP[roleCode];
  if (!role) return false;
  if (role.permissions.includes('*')) return true;
  if (Array.isArray(permission)) {
    return permission.some((p) => role.permissions.includes(p));
  }
  return role.permissions.includes(permission);
}

export const PERMISSION_MATRIX_ROWS = [
  { label: 'Dashboard & KPIs', perms: { super_admin: 'Full' } },
  { label: 'Customers (view / block)', perms: { super_admin: 'Full' } },
  { label: 'Sellers (view / approve / comm)', perms: { super_admin: 'Full' } },
  { label: 'Restaurants (view / approve / toggle)', perms: { super_admin: 'Full' } },
  { label: 'Products & Categories', perms: { super_admin: 'Full' } },
  { label: 'Food Menu & Availability', perms: { super_admin: 'Full' } },
  { label: 'Orders (view / update / cancel)', perms: { super_admin: 'Full' } },
  { label: 'Payments & Reconciliation', perms: { super_admin: 'Full' } },
  { label: 'Refunds & Payouts', perms: { super_admin: 'Full' } },
  { label: 'Support Tickets', perms: { super_admin: 'Full' } },
  { label: 'Reports & Exports', perms: { super_admin: 'Full' } },
  { label: 'Notifications & Templates', perms: { super_admin: 'Full' } },
  { label: 'Staff, Roles & Platform Settings', perms: { super_admin: 'Full' } },
  { label: 'Audit Logs', perms: { super_admin: 'Full' } },
];
