import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Store,
  UtensilsCrossed,
  ShoppingBag,
  IndianRupee,
  Clock,
  AlertTriangle,
  Headphones,
  ArrowRight,
  PackageCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import KpiCard from '../components/KpiCard';
import StatusBadge from '../components/StatusBadge';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { isFoodCategory } from '../services/kuikyApi';
import { formatINR, formatDateTime } from '../utils/format';

export default function DashboardPage() {
  const { data, counts, liveStatus, refreshLiveData } = useCrmStore();
  const { isRealJwt } = useCrmAuth();
  const [range, setRange] = useState('12d');

  const kpis = useMemo(() => {
    const activeCustomers = data.customers.filter((c) => c.is_active).length;
    const blockedCustomers = data.customers.length - activeCustomers;
    const allSellers = data.profiles.filter((p) => !isFoodCategory(p.category_id, p.category_name));
    const liveSellers = allSellers.filter((p) => p.approval_status === 'approved' && p.is_active).length;
    const allRestaurants = data.profiles.filter((p) => isFoodCategory(p.category_id, p.category_name));
    const liveRestaurants = allRestaurants.filter((p) => p.approval_status === 'approved' && p.is_active).length;
    const retailProducts = data.products.filter((p) => !isFoodCategory(p.category_id, p.category_name));
    const foodDishes = data.products.filter((p) => isFoodCategory(p.category_id, p.category_name));
    const retailRevenue = data.orders
      .filter((o) => o.order_type === 'retail' && o.status !== 'cancelled')
      .reduce((s, o) => s + Number(o.total_amount), 0);
    const foodRevenue = data.orders
      .filter((o) => o.order_type === 'food' && o.status !== 'cancelled')
      .reduce((s, o) => s + Number(o.total_amount), 0);
    const commissionTotal = data.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + Number(o.commission_amount || 0), 0);

    const trendSlice = range === '7d' ? data.salesTrend.slice(-7) : data.salesTrend;
    const totalTrendRetail = trendSlice.reduce((s, t) => s + t.retail, 0);
    const totalTrendFood = trendSlice.reduce((s, t) => s + t.food, 0);
    const pendingTotal = counts.pendingSellerApprovals + counts.pendingRestaurantApprovals;

    const totalCatalogRetail = retailProducts.reduce((s, p) => s + Number(p.variations?.[0]?.offer_price || p.variations?.[0]?.price || 0), 0);
    const totalCatalogFood = foodDishes.reduce((s, p) => s + Number(p.variations?.[0]?.offer_price || p.variations?.[0]?.price || 0), 0);
    const displayRetail = retailRevenue || totalTrendRetail;
    const displayFood = foodRevenue || totalTrendFood;

    return {
      totalCustomers: data.customers.length,
      activeCustomers,
      blockedCustomers,
      totalSellers: allSellers.length,
      liveSellers,
      totalRestaurants: allRestaurants.length,
      liveRestaurants,
      retailCount: retailProducts.length,
      foodCount: foodDishes.length,
      pendingTotal,
      totalRevenue: displayRetail + displayFood,
      commissionTotal,
      split: [
        { name: 'Retail (Products)', value: displayRetail || totalCatalogRetail || 1, color: '#0f172a', raw: retailProducts.length },
        { name: 'Food (Restaurants)', value: displayFood || totalCatalogFood || 1, color: '#2563eb', raw: foodDishes.length },
      ],
      hasSalesSeries: trendSlice.length > 0,
      trendSlice,
    };
  }, [data, range, counts.pendingSellerApprovals, counts.pendingRestaurantApprovals]);

  const pendingVendors = useMemo(
    () => data.profiles.filter((p) => p.approval_status === 'pending'),
    [data.profiles]
  );

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Marketplace Overview</h1>
          <p className="crm-page-subtitle">
            Real-time snapshot across kuiky retail sellers, restaurants, orders, and support operations.
          </p>
        </div>
        <div className="crm-header-actions">
          <div style={{ display: 'inline-flex', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 9, padding: 3 }}>
            {['7d', '12d'].map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className="crm-btn crm-btn-sm"
                style={{
                  background: range === r ? '#2563eb' : 'transparent',
                  color: range === r ? '#ffffff' : '#475569',
                }}
              >
                {r === '7d' ? 'Last 7 days' : 'Last 12 days'}
              </button>
            ))}
          </div>
          <Link to="/crm/reports" className="crm-btn crm-btn-gold">
            View Full Reports <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {/* Live API Status Strip */}
      <div className={`crm-api-banner ${liveStatus.state === 'error' ? 'error' : ''}`}>
        <div>
          <strong>
            {liveStatus.state === 'syncing'
              ? 'Connecting to Kuiky live backend…'
              : liveStatus.state === 'live'
              ? 'Connected to Live Kuiky API'
              : 'Live API Error'}
          </strong>{' '}
          <span style={{ opacity: 0.85 }}>
            <code>{liveStatus.baseUrl}</code>
            {liveStatus.syncedAt && ` · Synced ${formatDateTime(liveStatus.syncedAt)}`}
            {liveStatus.endpointHealth?.orders && !liveStatus.endpointHealth.orders.ok && (
              <> · Orders endpoint: {liveStatus.endpointHealth.orders.error}</>
            )}
            {liveStatus.endpointHealth?.customers && !liveStatus.endpointHealth.customers.ok && (
              <> · Customers endpoint: {liveStatus.endpointHealth.customers.error}</>
            )}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {!isRealJwt && (
            <Link to="/crm/login" className="crm-btn crm-btn-primary crm-btn-sm">
              Sign in for JWT
            </Link>
          )}
          <button className="crm-btn crm-btn-secondary crm-btn-sm" onClick={refreshLiveData}>
            Refresh Live Data
          </button>
        </div>
      </div>

      {/* Row 1 KPIs: Business Overview */}
      <div className="crm-section-label">Business Overview</div>
      <div className="crm-kpi-grid">
        <KpiCard
          label="Total Sales"
          value={formatINR(kpis.totalRevenue)}
          icon={IndianRupee}
          iconBg="#dbeafe"
          iconColor="#1d4ed8"
          footer={
            liveStatus.endpointHealth?.orders && !liveStatus.endpointHealth.orders.ok
              ? `Orders API: ${liveStatus.endpointHealth.orders.error}`
              : `${data.orders.length} live orders`
          }
          actionLabel="Orders"
          to="/crm/orders"
        />
        <KpiCard
          label="Customers"
          value={kpis.totalCustomers}
          icon={Users}
          iconBg="#dbeafe"
          iconColor="#1d4ed8"
          footer={
            liveStatus.endpointHealth?.customers && !liveStatus.endpointHealth.customers.ok
              ? 'Requires JWT auth (401)'
              : `${kpis.activeCustomers} active · ${kpis.blockedCustomers} blocked`
          }
          actionLabel="Manage"
          to="/crm/customers"
        />
        <KpiCard
          label="Retail Sellers"
          value={kpis.liveSellers}
          icon={Store}
          iconBg="#ede9fe"
          iconColor="#6d28d9"
          footer={`${kpis.totalSellers} total · ${counts.pendingSellerApprovals} waiting`}
          actionLabel="View all"
          to="/crm/sellers"
        />
        <KpiCard
          label="Restaurants"
          value={kpis.liveRestaurants}
          icon={UtensilsCrossed}
          iconBg="#d1fae5"
          iconColor="#047857"
          footer={`${kpis.totalRestaurants} total · ${counts.pendingRestaurantApprovals} waiting`}
          actionLabel="View all"
          to="/crm/restaurants"
        />
      </div>

      {/* Row 2 KPIs: Needs Your Attention */}
      <div className="crm-section-label">Needs Your Attention</div>
      <div className="crm-kpi-grid">
        <KpiCard
          label="Orders to Confirm"
          value={counts.pendingOrders}
          icon={ShoppingBag}
          iconBg="#fef3c7"
          iconColor="#d97706"
          footer={`${data.orders.length} total orders`}
          actionLabel="Open orders"
          to="/crm/orders?status=pending"
        />
        <KpiCard
          label="Waiting for Approval"
          value={kpis.pendingTotal}
          icon={Clock}
          iconBg="#fee2e2"
          iconColor="#dc2626"
          delta={
            kpis.pendingTotal > 0
              ? `${counts.pendingSellerApprovals} seller · ${counts.pendingRestaurantApprovals} food`
              : 'All caught up'
          }
          deltaType={kpis.pendingTotal > 0 ? 'warning' : 'up'}
          showTrendIcon={false}
          actionLabel="Review"
          to="/crm/sellers/approvals"
        />
        <KpiCard
          label="Low Stock Products"
          value={counts.lowStockCount}
          icon={AlertTriangle}
          iconBg="#ffedd5"
          iconColor="#c2410c"
          footer="Below minimum stock"
          actionLabel="Restock"
          to="/crm/products/low-stock"
        />
        <KpiCard
          label="Open Help Tickets"
          value={counts.openTickets}
          icon={Headphones}
          iconBg="#dbeafe"
          iconColor="#2563eb"
          footer="Reply within 4 hours"
          actionLabel="Reply"
          to="/crm/support"
        />
      </div>

      {/* Charts */}
      <div className="crm-grid-main-side">
        <div className="crm-card">
          <div className="crm-card-header">
            <div>
              <h2 className="crm-card-title">Revenue Trend — Retail vs Food</h2>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                Combined GMV across Fashion, Electronics & Restaurants
              </span>
            </div>
            <div style={{ display: 'flex', gap: 14, fontSize: 12, color: '#475569' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 9, height: 9, borderRadius: 99, background: '#0f172a' }} /> Retail
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <span style={{ width: 9, height: 9, borderRadius: 99, background: '#2563eb' }} /> Food
              </span>
            </div>
          </div>
          <div className="crm-card-body" style={{ height: 290 }}>
            {!kpis.hasSalesSeries ? (
              <div className="crm-empty" style={{ paddingTop: 72 }}>
                <div style={{ fontWeight: 600, color: '#0f172a', marginBottom: 4 }}>No order sales data yet</div>
                <div style={{ fontSize: 13 }}>
                  Live catalog synced: <strong>{data.profiles.length}</strong> vendors,{' '}
                  <strong>{data.products.length}</strong> products &amp; dishes,{' '}
                  <strong>{data.subcategories.length}</strong> subcategories.
                  <br />
                  Sales charts populate automatically once <code>/kukiy/get_all_order_items/</code> returns orders.
                </div>
              </div>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={kpis.trendSlice} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gRetail" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f172a" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#0f172a" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gFood" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip formatter={(val) => formatINR(val)} contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0' }} />
                <Area type="monotone" dataKey="retail" name="Retail GMV" stroke="#0f172a" strokeWidth={2.2} fill="url(#gRetail)" />
                <Area type="monotone" dataKey="food" name="Food GMV" stroke="#2563eb" strokeWidth={2.2} fill="url(#gFood)" />
              </AreaChart>
            </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header">
            <h2 className="crm-card-title">
              {kpis.hasSalesSeries ? 'Category Revenue Split' : 'Live Catalog Split'}
            </h2>
          </div>
          <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ width: '100%', height: 195 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={kpis.split} dataKey="value" nameKey="name" innerRadius={56} outerRadius={84} paddingAngle={3}>
                    {kpis.split.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, _name, item) =>
                      kpis.hasSalesSeries ? formatINR(val) : `${item?.payload?.raw ?? 0} live items`
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
              {kpis.split.map((entry) => {
                const denom = kpis.hasSalesSeries
                  ? kpis.totalRevenue || 1
                  : kpis.split.reduce((s, x) => s + (x.value || 0), 0) || 1;
                const pct = ((entry.value / denom) * 100).toFixed(1);
                return (
                  <div key={entry.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: entry.color }} />
                      {entry.name}
                    </span>
                    <strong className="crm-num">
                      {kpis.hasSalesSeries ? formatINR(entry.value) : `${entry.raw} items`}{' '}
                      <span style={{ color: '#64748b', fontWeight: 500 }}>({pct}%)</span>
                    </strong>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Action Queue & Recent Activity */}
      <div className="crm-grid-2">
        <div className="crm-card">
          <div className="crm-card-header">
            <h2 className="crm-card-title">Pending Vendor Approvals</h2>
            <span className="crm-badge crm-badge-warning">{pendingVendors.length} pending</span>
          </div>
          <div className="crm-card-body" style={{ padding: 0 }}>
            {pendingVendors.length === 0 ? (
              <div className="crm-empty">
                <PackageCheck size={28} color="#059669" style={{ marginBottom: 6 }} />
                <div>All seller and restaurant onboarding requests are reviewed!</div>
              </div>
            ) : (
              pendingVendors.map((v) => {
                const isFood = isFoodCategory(v.category_id, v.category_name);
                const cat = data.categories.find((c) => c.id === v.category_id);
                return (
                  <div
                    key={v.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '13px 20px',
                      borderBottom: '1px solid #f1f5f9',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13.5, color: '#0f172a' }}>{v.shop_name}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>
                        {cat?.name} · {v.city} · Owner: {v.owner_name}
                      </div>
                    </div>
                    <Link
                      to={isFood ? `/crm/restaurants/${v.id}` : `/crm/sellers/${v.id}`}
                      className="crm-btn crm-btn-secondary crm-btn-sm"
                    >
                      Review
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header">
            <h2 className="crm-card-title">Recent Audit Activity</h2>
            <Link to="/crm/settings/audit-logs" className="crm-link" style={{ fontSize: 12.5 }}>
              View all logs
            </Link>
          </div>
          <div className="crm-card-body">
            <div className="crm-timeline">
              {data.auditLogs.slice(0, 5).map((log) => (
                <div className="crm-timeline-item" key={log.id}>
                  <span className="crm-timeline-dot" />
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>
                      {log.actor_name}{' '}
                      <span style={{ fontWeight: 400, color: '#64748b' }}>performed</span>{' '}
                      <code style={{ fontSize: 11.5, background: '#f1f5f9', padding: '1px 6px', borderRadius: 5 }}>
                        {log.action}
                      </code>
                    </span>
                    <StatusBadge status={log.entity_type} dot={false} />
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                    {log.entity_type} #{log.entity_id} · {formatDateTime(log.created_at)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Orders Snapshot */}
      <div className="crm-card">
        <div className="crm-card-header">
          <h2 className="crm-card-title">Recent Marketplace Orders</h2>
          <Link to="/crm/orders" className="crm-link" style={{ fontSize: 12.5 }}>
            Manage all orders →
          </Link>
        </div>
        <div className="crm-table-wrap">
          <table className="crm-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Type</th>
                <th>Vendor</th>
                <th>Amount</th>
                <th>Payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.slice(0, 5).map((o) => {
                const cust = data.customers.find((c) => c.id === o.customer_id);
                const shop = data.profiles.find((p) => p.id === o.shop_id);
                return (
                  <tr key={o.id}>
                    <td>
                      <Link to={`/crm/orders/${o.id}`} className="crm-link crm-num">
                        {o.id}
                      </Link>
                    </td>
                    <td>{cust?.name || o.customer_name || 'Marketplace Customer'}</td>
                    <td><StatusBadge status={o.order_type} dot={false} /></td>
                    <td>{shop?.shop_name || o.shop_name || '—'}</td>
                    <td className="crm-num" style={{ fontWeight: 600 }}>{formatINR(o.total_amount)}</td>
                    <td><StatusBadge status={o.payment_status} /></td>
                    <td><StatusBadge status={o.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
