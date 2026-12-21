import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import ExportMenu from '../components/ExportMenu';
import { AccessDeniedCard } from '../components/PermissionGate';
import { useCrmStore } from '../context/CrmStoreContext';
import { useCrmAuth } from '../context/CrmAuthContext';
import { isFoodCategory } from '../services/kuikyApi';
import { formatINR } from '../utils/format';

export default function ReportsPage() {
  const { data } = useCrmStore();
  const { can } = useCrmAuth();

  if (!can('reports.view')) return <AccessDeniedCard moduleName="Reports & Analytics" />;

  const stats = useMemo(() => {
    const totalRetail = data.salesTrend.reduce((s, d) => s + d.retail, 0);
    const totalFood = data.salesTrend.reduce((s, d) => s + d.food, 0);
    const totalOrders = data.salesTrend.reduce((s, d) => s + d.orders, 0);
    const estCommission = Math.round(totalRetail * 0.1 + totalFood * 0.15);
    const topVendors = data.profiles
      .map((p) => {
        const rev = data.orders
          .filter((o) => o.shop_id === p.id && o.status !== 'cancelled')
          .reduce((s, o) => s + Number(o.total_amount), 0);
        return { ...p, rev, type: isFoodCategory(p.category_id, p.category_name) ? 'Restaurant' : 'Seller' };
      })
      .sort((a, b) => b.rev - a.rev);

    const topItems = [...data.products].sort((a, b) => b.units_sold - a.units_sold).slice(0, 6);
    return { totalRetail, totalFood, totalOrders, estCommission, topVendors, topItems };
  }, [data]);

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Reports & Analytics</h1>
          <p className="crm-page-subtitle">Sales, commission, vendor leaderboards, and instant CSV / Excel / PDF exports.</p>
        </div>
        <ExportMenu
          filename="kuiky-sales-report"
          title="Marketplace Sales Report"
          headers={['Date', 'Retail GMV (INR)', 'Food GMV (INR)', 'Total GMV (INR)', 'Orders']}
          rows={data.salesTrend.map((d) => [d.label, d.retail, d.food, d.retail + d.food, d.orders])}
        />
      </div>

      <div className="crm-kpi-grid">
        <div className="crm-kpi-card"><span className="crm-kpi-label">Retail GMV (12d)</span><div className="crm-kpi-value crm-num">{formatINR(stats.totalRetail)}</div></div>
        <div className="crm-kpi-card"><span className="crm-kpi-label">Food GMV (12d)</span><div className="crm-kpi-value crm-num">{formatINR(stats.totalFood)}</div></div>
        <div className="crm-kpi-card"><span className="crm-kpi-label">Est. Commission Earned</span><div className="crm-kpi-value crm-num" style={{ color: '#059669' }}>{formatINR(stats.estCommission)}</div></div>
        <div className="crm-kpi-card"><span className="crm-kpi-label">Total Orders (12d)</span><div className="crm-kpi-value crm-num">{stats.totalOrders}</div></div>
      </div>

      <div className="crm-card" style={{ marginBottom: 20 }}>
        <div className="crm-card-header"><h2 className="crm-card-title">Daily Retail vs Food Sales</h2></div>
        <div className="crm-card-body" style={{ height: 320 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.salesTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v / 1000}k`} />
              <Tooltip formatter={(val) => formatINR(val)} />
              <Legend />
              <Bar dataKey="retail" name="Retail GMV" fill="#0f172a" radius={[6, 6, 0, 0]} />
              <Bar dataKey="food" name="Food GMV" fill="#2563eb" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="crm-grid-2">
        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Seller & Restaurant Leaderboard</h2></div>
          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead><tr><th>Vendor</th><th>Type</th><th style={{ textAlign: 'right' }}>Live Orders GMV</th></tr></thead>
              <tbody>
                {stats.topVendors.slice(0, 6).map((v) => (
                  <tr key={v.id}>
                    <td><strong>{v.shop_name}</strong><div style={{ fontSize: 12, color: '#64748b' }}>{v.city}</div></td>
                    <td>{v.type}</td>
                    <td className="crm-num" style={{ textAlign: 'right', fontWeight: 700 }}>{formatINR(v.rev)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="crm-card">
          <div className="crm-card-header"><h2 className="crm-card-title">Best-Selling Products & Dishes</h2></div>
          <div className="crm-table-wrap">
            <table className="crm-table">
              <thead><tr><th>Item</th><th>SKU</th><th style={{ textAlign: 'right' }}>Units Sold</th></tr></thead>
              <tbody>
                {stats.topItems.map((it) => (
                  <tr key={it.id}>
                    <td><strong>{it.name}</strong></td>
                    <td className="crm-num">{it.sku_prefix}</td>
                    <td className="crm-num" style={{ textAlign: 'right', fontWeight: 700 }}>{it.units_sold}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
