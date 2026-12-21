import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { createInitialPortalData } from '../data/mockPortalData';
import { CRM_API_BASE, extractApiError } from '../../crm/services/crmClient';
import {
  fetchAllKuikyLiveData,
  patchProfileApi,
  createProfileApi,
  deleteProfileApi,
  patchProductApi,
  patchVariationApi,
  createProductApi,
  createVariationApi,
  deleteProductApi,
  updateOrderStatusApi,
} from '../../crm/services/kuikyApi';

const SETTINGS_KEY = 'kuiky_portals_settings_v1';
const PortalStoreContext = createContext(null);

function loadSettings(seed) {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return seed.settings;
}

/**
 * Live-connected store powering both /admin/* and /seller/* portals.
 * Maps real /kukiy/ backend entities (profiles, products, variations, orders, salesTrend)
 * with honest API error reporting (zero silent swallows).
 */
export function PortalStoreProvider({ children }) {
  const [state, setState] = useState(() => {
    const seed = createInitialPortalData();
    return {
      sellers: [],
      products: [],
      customers: [], // backend /find/ requires JWT auth
      orders: [],
      enquiries: seed.enquiries, // no backend enquiries API yet
      notifications: [],
      salesTrend: [],
      settings: loadSettings(seed),
    };
  });

  const [liveStatus, setLiveStatus] = useState({
    state: 'syncing', // 'syncing' | 'live' | 'error'
    baseUrl: CRM_API_BASE,
    syncedAt: null,
    error: null,
  });

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
    } catch {
      // ignore storage errors
    }
  }, [state.settings]);

  const refreshLiveData = useCallback(async () => {
    setLiveStatus((prev) => ({ ...prev, state: 'syncing', error: null }));
    try {
      const res = await fetchAllKuikyLiveData();
      if (!res.ok) {
        setLiveStatus({
          state: 'error',
          baseUrl: CRM_API_BASE,
          syncedAt: res.syncedAt,
          error: 'Could not reach live Kuiky API.',
        });
        return;
      }

      const sellers = res.profiles.map((p) => ({
        id: p.id,
        shopOwner: p.shop_owner,
        shopName: p.shop_name,
        ownerName: p.owner_name,
        email: p.email,
        phone: p.phone,
        category: p.is_food ? 'Restaurant' : 'Products',
        subcategory: p.category_name,
        city: p.city,
        address: p.address,
        hours: p.open_hours,
        idProofType: p.id_proof_type || 'Not provided',
        idProofUrl: p.id_proof_url,
        shopImage: p.shop_image,
        gstNumber: p.id_proof_type || '—',
        commission: p.commission_rate,
        rating: p.rating || 0,
        deliversOrders: p.delivers_orders,
        isOpen: p.is_open,
        approvalStatus: p.approval_status,
        prepTimeMinutes: p.prep_time_minutes || 30,
        minOrderAmount: p.min_order_amount || 0,
        joinedAt: (p.created_at || '').slice(0, 10),
      }));

      const products = res.products.map((pr) => {
        const firstVar = pr.variations?.[0] || {};
        return {
          id: pr.id,
          sellerId: pr.shop_id ?? 1,
          name: pr.name,
          category: pr.is_food ? 'Restaurant' : 'Products',
          subcategory: pr.subcategory_name || pr.category_name || 'General',
          sku: pr.sku_prefix,
          price: Number(firstVar.offer_price || firstVar.price || 0),
          mrp: Number(firstVar.price || 0),
          stock: Number(firstVar.stock ?? 0),
          sold: Number(pr.units_sold || 0),
          status: pr.is_active ? 'active' : 'inactive',
          imageUrl: pr.image_url,
          description: pr.description || '',
          variationId: firstVar.synthetic ? null : firstVar.id,
        };
      });

      const orders = (res.orders || []).map((o) => {
        const firstItem = o.items?.[0];
        return {
          id: o.id,
          numericId: o.numeric_id,
          sellerId: o.shop_id ?? 1,
          customerId: o.customer_id ?? null,
          customerName: o.customer_name || 'Marketplace Customer',
          item: firstItem ? firstItem.name : 'Order Items',
          qty: o.items.reduce((sum, it) => sum + Number(it.qty || 1), 0) || 1,
          total: Number(o.total_amount || 0),
          payment: o.payment_status === 'cancelled' ? 'Refunded' : 'Paid',
          status: o.status,
          date: o.raw_date || (o.created_at || '').slice(0, 10),
          address: o.delivery_address_snapshot || '—',
        };
      });

      const salesTrend = (res.salesTrend || []).map((d) => ({
        month: d.label,
        products: d.retail,
        restaurant: d.food,
        sellerSales: d.retail,
        orders: d.orders,
      }));

      const alerts = [];
      let nid = 1;
      products
        .filter((p) => p.category === 'Products' && String(p.subcategory || '').toLowerCase().includes('electronic') && p.stock <= 10)
        .forEach((p) => {
          alerts.push({
            id: nid++,
            scope: 'seller',
            title: `Low stock alert — ${p.name}`,
            body: `Only ${p.stock} units left (${p.sku}).`,
            time: 'Live',
            read: false,
          });
        });
      orders.slice(0, 3).forEach((o) => {
        alerts.push({
          id: nid++,
          scope: o.sellerId === 1 ? 'seller' : 'admin',
          title: `Order ${o.id} — ${o.status}`,
          body: `${o.item} ×${o.qty} (₹${o.total})`,
          time: o.date,
          read: o.status === 'delivered',
        });
      });

      const customers = (res.customers || []).map((c) => ({
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        city: c.city,
        totalOrders: c.total_orders || 0,
        totalSpent: c.total_spent || 0,
        status: c.is_active ? 'active' : 'blocked',
        lastOrder: (c.last_login_at || c.created_at || '').slice(0, 10),
        sellerIds: [1],
      }));

      setState((prev) => ({
        ...prev,
        sellers,
        products,
        customers,
        orders,
        salesTrend,
        notifications: alerts,
      }));

      setLiveStatus({
        state: 'live',
        baseUrl: CRM_API_BASE,
        syncedAt: res.syncedAt,
        error: null,
      });
    } catch (err) {
      setLiveStatus((prev) => ({
        ...prev,
        state: 'error',
        error: extractApiError(err, 'Failed to sync with Kuiky API.'),
      }));
    }
  }, []);

  useEffect(() => {
    refreshLiveData();
  }, [refreshLiveData]);

  // Sellers (Admin) — real POST / PATCH / DELETE synced directly from DB
  const addSeller = useCallback(async (seller) => {
    try {
      const created = await createProfileApi({
        shop_name: seller.shopName,
        email: seller.email,
        phone_number: seller.phone,
        category: seller.category === 'Restaurant' ? 2 : 1,
        approval_status: seller.approvalStatus || 'pending',
        is_verified: seller.approvalStatus === 'approved',
      });
      await refreshLiveData();
      return { ok: true, data: created };
    } catch (err) {
      return { ok: false, error: extractApiError(err, 'Backend rejected seller creation.') };
    }
  }, [refreshLiveData]);

  const updateSeller = useCallback(async (id, patch) => {
    const apiPatch = {};
    if ('isOpen' in patch) apiPatch.is_open = patch.isOpen;
    if ('deliversOrders' in patch) apiPatch.delivers_orders = patch.deliversOrders;
    if ('approvalStatus' in patch) {
      apiPatch.approval_status = patch.approvalStatus;
      apiPatch.is_verified = patch.approvalStatus === 'approved';
    }
    try {
      if (Object.keys(apiPatch).length) {
        await patchProfileApi(id, apiPatch);
      }
      await refreshLiveData();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: extractApiError(err, 'Backend rejected seller update.') };
    }
  }, [refreshLiveData]);

  const deleteSeller = useCallback(async (id) => {
    try {
      await deleteProfileApi(id);
      await refreshLiveData();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: extractApiError(err, 'Backend rejected seller deletion.') };
    }
  }, [refreshLiveData]);

  // Products (Seller & Admin) — saves to real DB then re-fetches live state so refresh matches 100%
  const addProduct = useCallback(async (product) => {
    try {
      const created = await createProductApi({
        name: product.name,
        description: product.description || '',
        is_active: product.status !== 'inactive',
        shop_id: Number(product.sellerId || 1),
        category_write: 1, // Products
        subcategory_write: 1, // Electronics
      });
      const productId = created?.id;
      if (productId) {
        const mrpVal = Number(product.mrp || product.price || 0);
        const offerVal = Number(product.price || 0);
        await createVariationApi({
          product: productId,
          variation_type: 'size',
          value: 'Regular',
          price: mrpVal > 0 ? mrpVal : offerVal,
          offer_price: offerVal > 0 && offerVal < mrpVal ? offerVal : null,
          stock: Number(product.stock ?? 0),
          is_active: true,
        });
      }
      await refreshLiveData();
      return { ok: true, id: productId, data: created };
    } catch (err) {
      return { ok: false, error: extractApiError(err, 'Backend rejected product creation.') };
    }
  }, [refreshLiveData]);

  const updateProduct = useCallback(async (id, patch) => {
    const existing = state.products.find((p) => p.id === id);
    try {
      const apiPatch = {};
      if ('status' in patch) apiPatch.is_active = patch.status === 'active';
      if ('name' in patch) apiPatch.name = patch.name;
      if ('description' in patch) apiPatch.description = patch.description;
      if (Object.keys(apiPatch).length) {
        await patchProductApi(id, apiPatch);
      }
      if (
        existing?.variationId &&
        ('price' in patch || 'mrp' in patch || 'stock' in patch)
      ) {
        await patchVariationApi(existing.variationId, {
          price: Number(patch.mrp ?? existing.mrp ?? 0),
          offer_price: Number(patch.price ?? existing.price ?? 0),
          stock: Number(patch.stock ?? existing.stock ?? 0),
        });
      }
      await refreshLiveData();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: extractApiError(err, 'Backend rejected product update.') };
    }
  }, [state.products, refreshLiveData]);

  const deleteProduct = useCallback(async (id) => {
    try {
      await deleteProductApi(id);
      await refreshLiveData();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: extractApiError(err, 'Backend rejected product deletion.') };
    }
  }, [refreshLiveData]);

  // Orders — real PATCH on backend + live refresh
  const updateOrderStatus = useCallback(async (orderId, status) => {
    const target = state.orders.find((o) => o.id === orderId);
    try {
      if (target?.numericId != null) {
        await updateOrderStatusApi(target.numericId, status);
      }
      await refreshLiveData();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: extractApiError(err, 'Backend rejected order status update.') };
    }
  }, [state.orders, refreshLiveData]);

  const toggleCustomerStatus = useCallback((customerId) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === customerId ? { ...c, status: c.status === 'active' ? 'blocked' : 'active' } : c
      ),
    }));
  }, []);

  const replyEnquiry = useCallback((enqId, text) => {
    setState((prev) => ({
      ...prev,
      enquiries: prev.enquiries.map((e) =>
        e.id !== enqId
          ? e
          : {
              ...e,
              status: 'replied',
              messages: [
                ...e.messages,
                { sender: 'seller', text, time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) },
              ],
            }
      ),
    }));
  }, []);

  const resolveEnquiry = useCallback((enqId) => {
    setState((prev) => ({
      ...prev,
      enquiries: prev.enquiries.map((e) => (e.id === enqId ? { ...e, status: 'resolved' } : e)),
    }));
  }, []);

  const markNotifRead = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotifsRead = useCallback((scope) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.scope === scope ? { ...n, read: true } : n)),
    }));
  }, []);

  const updateSettings = useCallback((scope, patch) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, [scope]: { ...prev.settings[scope], ...patch } },
    }));
  }, []);

  const resetPortalData = useCallback(() => {
    localStorage.removeItem(SETTINGS_KEY);
    refreshLiveData();
  }, [refreshLiveData]);

  const value = useMemo(
    () => ({
      state,
      liveStatus,
      refreshLiveData,
      addSeller,
      updateSeller,
      deleteSeller,
      addProduct,
      updateProduct,
      deleteProduct,
      updateOrderStatus,
      toggleCustomerStatus,
      replyEnquiry,
      resolveEnquiry,
      markNotifRead,
      markAllNotifsRead,
      updateSettings,
      resetPortalData,
    }),
    [
      state,
      liveStatus,
      refreshLiveData,
      addSeller,
      updateSeller,
      deleteSeller,
      addProduct,
      updateProduct,
      deleteProduct,
      updateOrderStatus,
      toggleCustomerStatus,
      replyEnquiry,
      resolveEnquiry,
      markNotifRead,
      markAllNotifsRead,
      updateSettings,
      resetPortalData,
    ]
  );

  return <PortalStoreContext.Provider value={value}>{children}</PortalStoreContext.Provider>;
}

export function usePortalStore() {
  const ctx = useContext(PortalStoreContext);
  if (!ctx) throw new Error('usePortalStore must be used inside PortalStoreProvider');
  return ctx;
}
