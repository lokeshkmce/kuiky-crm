# kuiky CRM — Static Frontend Console

A complete, responsive, interactive **static React 19 + Vite 7** back-office CRM frontend built from [`kuiky_crm_roadmap.md`](../../kuiky_crm_roadmap.md).

## What's Included

All 13 CRM modules from Section 4 & Section 9 of the roadmap are implemented under an isolated `src/crm/` module mounted at `/crm/*`:

1. **Dashboard** (`/crm/dashboard`) — Clickable KPI cards, Retail vs Food revenue area chart, Category split donut chart, Pending approvals queue, Recent audit activity, Live orders snapshot.
2. **Customers** (`/crm/customers`, `/crm/customers/:id`) — Search, segment filters (`High-Value`, `Repeat`, `New`, `Inactive`), block/unblock modal with mandatory audit reason, 360° tabbed profile (Overview, Orders, Addresses, Tickets, Reviews), PII masking for Finance role.
3. **Sellers** (`/crm/sellers`, `/crm/sellers/approvals`, `/crm/sellers/:id`) — Retail vendors, KYC/GST view, approve/reject/suspend workflow, commission % override, active toggle.
4. **Restaurants** (`/crm/restaurants`, `/crm/restaurants/approvals`, `/crm/restaurants/:id`) — Food vendors (`category_id: 21`), FSSAI/GST view, approve/reject/suspend workflow, live delivery toggle, menu viewer.
5. **Products & Categories** (`/crm/products`, `/crm/products/:id`, `/crm/products/low-stock`, `/crm/products/categories`) — Retail moderation, low-stock alerts, inline variation MRP/offer/stock editor, all 11 marketplace categories from `/kukiy/categories/`.
6. **Food Menu** (`/crm/food`, `/crm/food/:id`) — Cross-restaurant dish list, section filter, instant availability toggle, variation pricing editor.
7. **Orders & Delivery Fleet** (`/crm/orders`, `/crm/orders/:id`, `/crm/delivery-partners`) — Retail/Food scoping, status workflow + live `OrderTracking` timeline, cancel + optional auto-refund request, rider assignment & fleet CRUD.
8. **Payments & Finance** (`/crm/payments`, `/crm/finance/refunds`, `/crm/finance/payouts`) — PayGlocal transaction ledger + sync/reconcile toggle, refunds workflow, vendor payout batch generator (`net = gross − commission − refunds`) with UTR settlement.
9. **Support Helpdesk** (`/crm/support`, `/crm/support/:id`) — Ticket queue with priority/SLA indicators, threaded replies & private staff-only internal notes.
10. **Marketing** (`/crm/marketing/coupons`, `/crm/marketing/campaigns`, `/crm/marketing/banners`) — Coupons CRUD, segment campaigns with instant dispatch, live homepage banner previews & CRUD.
11. **Reports & Exports** (`/crm/reports`) — Daily Retail vs Food bar chart, vendor & product leaderboards, live **CSV / Excel (`.xlsx`) / PDF** downloads (`xlsx`, `jspdf`, `jspdf-autotable`).
12. **Notifications** (`/crm/notifications`, `/crm/notifications/templates`) — Unread alert inbox & editable SMS/Email/WhatsApp/in-app templates.
13. **Settings, RBAC & Audit Logs** (`/crm/settings/staff`, `/crm/settings/roles`, `/crm/settings/audit-logs`, `/crm/settings/platform`) — Staff accounts CRUD, 7-role RBAC permission matrix viewer, immutable audit trail with expandable before/after JSON diffs, platform defaults & **Reset Demo Data** button.

## Static Persistence & Role Preview

- All mutations persist automatically in browser `localStorage` under `kuiky_crm_static_store_v1` and append immutable entries to the Audit Log.
- Staff session is stored separately under `sessionStorage` (`crm_staff_session_v1`) — isolated from storefront customer tokens.
- Use the **top-right profile menu** (or `/crm/login`) to switch between all **7 RBAC roles** (`Super Admin`, `Admin`, `Ops Manager`, `Customer Support`, `Finance Manager`, `Seller Manager`, `Restaurant Manager`) and inspect live permission gating & PII masking.
- `src/crm/services/crmClient.js` is pre-configured for `/kukiy/crm/` so you can swap from `CrmStoreContext` to the live Django REST backend later.

## Running Locally

```bash
npm install
npm run dev      # Starts dev server at http://localhost:5173/#/crm/dashboard
npm run build    # Produces static production bundle in dist/
npm run preview  # Previews production dist/ build
```

## Integrating Into Existing `Kuiky-web`

Copy `src/crm/` into your existing `Kuiky-web/src/crm/` and mount a lazy route in `src/App.jsx`:

```jsx
const CrmRoutes = lazy(() => import('./crm/CrmRoutes.jsx'));
// inside <Routes>:
<Route path="/crm/*" element={<CrmRoutes />} />
```
