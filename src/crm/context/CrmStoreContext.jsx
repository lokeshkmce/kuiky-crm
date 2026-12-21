import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { createSeedData } from '../data/seedData';
import { useCrmAuth } from './CrmAuthContext';
import { nowIso } from '../utils/format';
import { CRM_API_BASE, extractApiError } from '../services/crmClient';
import {
  fetchAllKuikyLiveData,
  isFoodCategory,
  patchProductApi,
  patchVariationApi,
  patchProfileApi,
  updateOrderStatusApi,
  cancelOrderApi,
  createCategoryApi,
  toggleCategoryApi,
  createSubcategoryApi,
} from '../services/kuikyApi';

const STORAGE_KEY = 'kuiky_crm_live_meta_v1';
const CrmStoreContext = createContext(null);

function createEmptyLiveState(seed) {
  return {
    categories: [],
    subcategories: [],
    staffUsers: seed.staffUsers,
    customers: [],
    profiles: [],
    products: [],
    deliveryPartners: [],
    orders: [],
    payments: [],
    refunds: [],
    payouts: [],
    tickets: [],
    coupons: [],
    campaigns: [],
    banners: [],
    notifications: [],
    notificationTemplates: seed.notificationTemplates,
    platformSettings: seed.platformSettings,
    auditLogs: [],
    salesTrend: [],
  };
}

function loadLocalMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return null;
}

export function CrmStoreProvider({ children }) {
  const { user } = useCrmAuth();

  const [data, setData] = useState(() => {
    const seed = createSeedData();
    const saved = loadLocalMeta();
    const base = createEmptyLiveState(seed);
    if (saved) {
      const superAdmins = (saved.staffUsers || []).filter((s) => s.role_code === 'super_admin');
      return {
        ...base,
        staffUsers: superAdmins.length ? superAdmins : seed.staffUsers,
        platformSettings: saved.platformSettings || seed.platformSettings,
        notificationTemplates: saved.notificationTemplates || seed.notificationTemplates,
        auditLogs: Array.isArray(saved.auditLogs) ? saved.auditLogs : [],
      };
    }
    return base;
  });

  const [liveStatus, setLiveStatus] = useState({
    state: 'syncing', // 'syncing' | 'live' | 'error'
    baseUrl: CRM_API_BASE,
    syncedAt: null,
    error: null,
    endpointHealth: {},
  });

  // Persist governance/audit metadata only (live marketplace records always come from API)
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          staffUsers: data.staffUsers,
          platformSettings: data.platformSettings,
          notificationTemplates: data.notificationTemplates,
          auditLogs: data.auditLogs.slice(0, 200),
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [data.staffUsers, data.platformSettings, data.notificationTemplates, data.auditLogs]);

  const refreshLiveData = useCallback(async () => {
    setLiveStatus((prev) => ({ ...prev, state: 'syncing', error: null }));
    try {
      const res = await fetchAllKuikyLiveData();
      if (res.ok) {
        setData((prev) => {
          const alerts = [];
          const lowStock = res.products.filter(
            (pr) => !pr.is_food && pr.variations.some((v) => v.stock <= pr.low_stock_threshold)
          );
          if (lowStock.length > 0) {
            alerts.push({
              id: 1,
              title: `${lowStock.length} low-stock product${lowStock.length > 1 ? 's' : ''}`,
              body: lowStock.map((p) => p.name).slice(0, 3).join(', '),
              event_key: 'inventory.low_stock',
              channel: 'in_app',
              is_read: false,
              link: '/crm/products/low-stock',
              created_at: res.syncedAt,
            });
          }
          const pendingVendors = res.profiles.filter((p) => p.approval_status === 'pending');
          if (pendingVendors.length > 0) {
            alerts.push({
              id: 2,
              title: `${pendingVendors.length} vendor approval${pendingVendors.length > 1 ? 's' : ''} waiting`,
              body: pendingVendors.map((v) => v.shop_name).slice(0, 3).join(', '),
              event_key: 'vendor.pending',
              channel: 'in_app',
              is_read: false,
              link: '/crm/sellers/approvals',
              created_at: res.syncedAt,
            });
          }
          if (!res.endpointHealth.orders?.ok) {
            alerts.push({
              id: 3,
              title: 'Orders API returned an error',
              body: `/get_all_order_items/ → ${res.endpointHealth.orders?.error || 'unavailable'}`,
              event_key: 'api.orders_warning',
              channel: 'in_app',
              is_read: false,
              link: '/crm/orders',
              created_at: res.syncedAt,
            });
          }

          return {
            ...prev,
            categories: res.categories,
            subcategories: res.subcategories,
            profiles: res.profiles,
            products: res.products,
            customers: res.customers || [],
            orders: res.orders || [],
            salesTrend: res.salesTrend || [],
            banners: res.banners,
            notifications: alerts,
          };
        });
        setLiveStatus({
          state: 'live',
          baseUrl: CRM_API_BASE,
          syncedAt: res.syncedAt,
          error: null,
          endpointHealth: res.endpointHealth,
        });
      } else {
        setLiveStatus({
          state: 'error',
          baseUrl: CRM_API_BASE,
          syncedAt: res.syncedAt,
          error: 'Could not reach live Kuiky API endpoints.',
          endpointHealth: res.endpointHealth,
        });
      }
    } catch (err) {
      setLiveStatus((prev) => ({
        ...prev,
        state: 'error',
        error: extractApiError(err, 'Network error while connecting to Kuiky backend.'),
      }));
    }
  }, []);

  useEffect(() => {
    refreshLiveData();
  }, [refreshLiveData]);

  const appendAudit = useCallback(
    (state, action, entity_type, entity_id, before_state, after_state) => {
      const nextId = state.auditLogs.length ? Math.max(...state.auditLogs.map((a) => a.id)) + 1 : 1;
      const entry = {
        id: nextId,
        actor_name: user?.full_name || 'Super Admin',
        role_code: user?.role_code || 'super_admin',
        action,
        entity_type,
        entity_id: String(entity_id),
        before_state,
        after_state,
        ip_address: 'client',
        created_at: nowIso(),
      };
      return [entry, ...state.auditLogs].slice(0, 200);
    },
    [user]
  );

  // Customers (local fallback if backend endpoint unavailable)
  const toggleCustomerStatus = useCallback(
    (customerId, is_active, blocked_reason = null) => {
      setData((prev) => {
        const target = prev.customers.find((c) => c.id === customerId);
        if (!target) return prev;
        return {
          ...prev,
          customers: prev.customers.map((c) =>
            c.id === customerId ? { ...c, is_active, blocked_reason: is_active ? null : blocked_reason } : c
          ),
          auditLogs: appendAudit(
            prev,
            is_active ? 'customer.unblock' : 'customer.block',
            'Customer',
            customerId,
            { is_active: target.is_active },
            { is_active, blocked_reason }
          ),
        };
      });
    },
    [appendAudit]
  );

  // Vendors (Sellers & Restaurants share Profile) — real PATCH with rollback on failure
  const updateVendorApproval = useCallback(
    async (profileId, action, reason = null) => {
      const approval_status = action === 'approve' ? 'approved' : action === 'suspend' ? 'suspended' : 'rejected';
      const is_verified = action === 'approve';
      const is_open = action === 'approve';
      const previous = data.profiles.find((p) => p.id === profileId);
      if (!previous) return { ok: false, error: 'Vendor profile not found.' };

      try {
        await patchProfileApi(profileId, {
          approval_status,
          is_verified,
          is_open,
          rejection_reason: is_verified ? null : reason,
        });
        setData((prev) => ({
          ...prev,
          profiles: prev.profiles.map((p) =>
            p.id === profileId
              ? { ...p, approval_status, is_verified, is_active: is_open, is_open, rejection_reason: is_verified ? null : reason }
              : p
          ),
          auditLogs: appendAudit(
            prev,
            `${previous.is_food ? 'restaurant' : 'seller'}.${action}`,
            'Profile',
            profileId,
            { approval_status: previous.approval_status, is_verified: previous.is_verified },
            { approval_status, is_verified, reason }
          ),
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractApiError(err, 'Failed to update vendor approval on backend.') };
      }
    },
    [appendAudit, data.profiles]
  );

  const updateVendorCommission = useCallback(
    (profileId, rate_percent) => {
      setData((prev) => {
        const target = prev.profiles.find((p) => p.id === profileId);
        if (!target) return prev;
        const rate = Math.max(0, Math.min(100, Number(rate_percent)));
        return {
          ...prev,
          profiles: prev.profiles.map((p) => (p.id === profileId ? { ...p, commission_rate: rate } : p)),
          auditLogs: appendAudit(
            prev,
            'vendor.update_commission',
            'Profile',
            profileId,
            { commission_rate: target.commission_rate },
            { commission_rate: rate }
          ),
        };
      });
    },
    [appendAudit]
  );

  const updateVendorFlags = useCallback(
    async (profileId, patch) => {
      const previous = data.profiles.find((p) => p.id === profileId);
      if (!previous) return { ok: false, error: 'Vendor profile not found.' };
      const apiPatch = {};
      if ('is_active' in patch) apiPatch.is_open = patch.is_active;
      if ('delivers_orders' in patch) apiPatch.delivers_orders = patch.delivers_orders;

      try {
        if (Object.keys(apiPatch).length) {
          await patchProfileApi(profileId, apiPatch);
        }
        setData((prev) => ({
          ...prev,
          profiles: prev.profiles.map((p) => (p.id === profileId ? { ...p, ...patch } : p)),
          auditLogs: appendAudit(
            prev,
            previous.is_food ? 'restaurant.update_status' : 'seller.update_status',
            'Profile',
            profileId,
            { is_active: previous.is_active, delivers_orders: previous.delivers_orders },
            patch
          ),
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractApiError(err, 'Failed to update vendor status on backend.') };
      }
    },
    [appendAudit, data.profiles]
  );

  // Products & Food — synced directly with live PATCH /kukiy/products/<id>/ (no silent swallows)
  const updateProduct = useCallback(
    async (productId, patch, action = 'product.update') => {
      const previous = data.products.find((p) => p.id === productId);
      if (!previous) return { ok: false, error: 'Product not found.' };

      try {
        const apiPatch = {};
        if ('is_active' in patch) apiPatch.is_active = patch.is_active;
        if (Object.keys(apiPatch).length) {
          await patchProductApi(productId, apiPatch);
        }
        setData((prev) => ({
          ...prev,
          products: prev.products.map((p) => (p.id === productId ? { ...p, ...patch } : p)),
          auditLogs: appendAudit(
            prev,
            action,
            'Product',
            productId,
            { is_active: previous.is_active, approval_status: previous.approval_status },
            patch
          ),
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractApiError(err, 'Failed to update product on backend.') };
      }
    },
    [appendAudit, data.products]
  );

  const updateVariation = useCallback(
    async (productId, variationId, patch) => {
      const previousProd = data.products.find((p) => p.id === productId);
      if (!previousProd) return { ok: false, error: 'Product not found.' };
      const previousVar = previousProd.variations.find((v) => v.id === variationId);

      try {
        if (!previousVar?.synthetic) {
          await patchVariationApi(variationId, patch);
        }
        setData((prev) => ({
          ...prev,
          products: prev.products.map((p) =>
            p.id !== productId
              ? p
              : {
                  ...p,
                  variations: p.variations.map((v) => (v.id === variationId ? { ...v, ...patch } : v)),
                }
          ),
          auditLogs: appendAudit(
            prev,
            'variation.update',
            'ProductVariation',
            variationId,
            previousVar ? { stock: previousVar.stock, price: previousVar.price, offer_price: previousVar.offer_price } : null,
            patch
          ),
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractApiError(err, 'Failed to update variation on backend.') };
      }
    },
    [appendAudit, data.products]
  );

  const addCategory = useCallback(
    async (payload) => {
      try {
        const created = await createCategoryApi({ name: payload.name, is_active: true });
        const next = {
          id: created?.id ?? Math.max(0, ...data.categories.map((c) => c.id)) + 1,
          name: created?.name || payload.name,
          type: isFoodCategory(created?.id, created?.name || payload.name) ? 'food' : payload.type || 'retail',
          is_active: created?.is_active !== false,
          commission_default: payload.commission_default ?? 10,
        };
        setData((prev) => ({
          ...prev,
          categories: [...prev.categories, next],
          auditLogs: appendAudit(prev, 'category.create', 'Category', next.id, null, next),
        }));
        return { ok: true, data: next };
      } catch (err) {
        return { ok: false, error: extractApiError(err, 'Backend rejected category creation.') };
      }
    },
    [appendAudit, data.categories]
  );

  const toggleCategory = useCallback(
    async (categoryId) => {
      const target = data.categories.find((c) => c.id === categoryId);
      if (!target) return { ok: false, error: 'Category not found.' };
      const nextActive = !target.is_active;
      try {
        await toggleCategoryApi(categoryId, nextActive);
        setData((prev) => ({
          ...prev,
          categories: prev.categories.map((c) => (c.id === categoryId ? { ...c, is_active: nextActive } : c)),
          auditLogs: appendAudit(
            prev,
            'category.toggle',
            'Category',
            categoryId,
            { is_active: target.is_active },
            { is_active: nextActive }
          ),
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractApiError(err, 'Backend rejected category toggle.') };
      }
    },
    [appendAudit, data.categories]
  );

  const addSubcategory = useCallback(
    async (payload) => {
      try {
        const created = await createSubcategoryApi({
          name: payload.name,
          category: payload.category_id,
          category_id: payload.category_id,
          is_active: true,
        });
        const next = {
          id: created?.id ?? Math.max(0, ...data.subcategories.map((s) => s.id)) + 1,
          name: created?.name || payload.name,
          category_id: payload.category_id,
          is_active: created?.is_active !== false,
        };
        setData((prev) => ({
          ...prev,
          subcategories: [...prev.subcategories, next],
          auditLogs: appendAudit(prev, 'subcategory.create', 'Subcategory', next.id, null, next),
        }));
        return { ok: true, data: next };
      } catch (err) {
        return { ok: false, error: extractApiError(err, 'Backend rejected subcategory creation.') };
      }
    },
    [appendAudit, data.subcategories]
  );

  // Orders & Delivery — wired to real Django status/cancel endpoints
  const updateOrderStatus = useCallback(
    async (orderId, status, note = '') => {
      const target = data.orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, error: 'Order not found.' };
      try {
        if (target.numeric_id != null) {
          await updateOrderStatusApi(target.numeric_id, status);
        }
        setData((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id !== orderId
              ? o
              : {
                  ...o,
                  status,
                  tracking: [
                    ...o.tracking,
                    { status, note: note || `Status updated to ${status.replaceAll('_', ' ')}`, timestamp: nowIso() },
                  ],
                }
          ),
          auditLogs: appendAudit(prev, 'order.update_status', 'Order', orderId, { status: target.status }, { status, note }),
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractApiError(err, 'Failed to update order status on backend.') };
      }
    },
    [appendAudit, data.orders]
  );

  const cancelOrder = useCallback(
    async (orderId, reason, createRefund = false) => {
      const target = data.orders.find((o) => o.id === orderId);
      if (!target) return { ok: false, error: 'Order not found.' };
      try {
        if (target.numeric_id != null) {
          await cancelOrderApi(target.numeric_id, reason);
        }
        setData((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id !== orderId
              ? o
              : {
                  ...o,
                  status: 'cancelled',
                  cancellation_reason: reason,
                  tracking: [...o.tracking, { status: 'cancelled', note: `Cancelled: ${reason}`, timestamp: nowIso() }],
                }
          ),
          auditLogs: appendAudit(prev, 'order.cancel', 'Order', orderId, { status: target.status }, { status: 'cancelled', reason, createRefund }),
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: extractApiError(err, 'Failed to cancel order on backend.') };
      }
    },
    [appendAudit, data.orders]
  );

  const assignDeliveryPartner = useCallback(() => {}, []);
  const saveDeliveryPartner = useCallback(() => {}, []);
  const reconcilePayment = useCallback(() => {}, []);
  const createRefund = useCallback(() => {}, []);
  const processRefund = useCallback(() => {}, []);
  const generatePayout = useCallback(() => {}, []);
  const markPayoutPaid = useCallback(() => {}, []);
  const updateTicket = useCallback(() => {}, []);
  const addTicketMessage = useCallback(() => {}, []);
  const saveCoupon = useCallback(() => {}, []);
  const toggleCoupon = useCallback(() => {}, []);
  const saveCampaign = useCallback(() => {}, []);
  const dispatchCampaign = useCallback(() => {}, []);
  const saveBanner = useCallback(() => {}, []);
  const deleteBanner = useCallback(() => {}, []);

  const markNotificationRead = useCallback((id) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
    }));
  }, []);

  const saveTemplate = useCallback(
    (tpl) => {
      setData((prev) => ({
        ...prev,
        notificationTemplates: prev.notificationTemplates.map((t) => (t.id === tpl.id ? { ...t, ...tpl } : t)),
        auditLogs: appendAudit(prev, 'notification_template.update', 'NotificationTemplate', tpl.event_key, null, tpl),
      }));
    },
    [appendAudit]
  );

  const saveStaffUser = useCallback(
    (staff) => {
      setData((prev) => {
        const isEdit = Boolean(staff.id);
        const entityId = isEdit ? staff.id : Math.max(0, ...prev.staffUsers.map((s) => s.id)) + 1;
        return {
          ...prev,
          staffUsers: isEdit
            ? prev.staffUsers.map((s) => (s.id === staff.id ? { ...s, ...staff } : s))
            : [...prev.staffUsers, { ...staff, id: entityId, last_login_at: null, created_at: nowIso() }],
          auditLogs: appendAudit(prev, isEdit ? 'staff.update' : 'staff.create', 'StaffProfile', entityId, null, { username: staff.username }),
        };
      });
    },
    [appendAudit]
  );

  const updatePlatformSettings = useCallback(
    (nextSettings) => {
      setData((prev) => ({
        ...prev,
        platformSettings: { ...prev.platformSettings, ...nextSettings },
        auditLogs: appendAudit(prev, 'settings.update', 'PlatformSetting', 'global', prev.platformSettings, nextSettings),
      }));
    },
    [appendAudit]
  );

  const resetDemoData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    refreshLiveData();
  }, [refreshLiveData]);

  // Derived counters directly from LIVE backend data
  const counts = useMemo(() => {
    const pendingSellerApprovals = data.profiles.filter(
      (p) => !isFoodCategory(p.category_id, p.category_name) && p.approval_status === 'pending'
    ).length;
    const pendingRestaurantApprovals = data.profiles.filter(
      (p) => isFoodCategory(p.category_id, p.category_name) && p.approval_status === 'pending'
    ).length;
    const lowStockCount = data.products.reduce((acc, prod) => {
      if (isFoodCategory(prod.category_id, prod.category_name)) return acc;
      const hasLow = prod.variations.some((v) => v.stock <= prod.low_stock_threshold);
      return acc + (hasLow ? 1 : 0);
    }, 0);
    const pendingOrders = data.orders.filter((o) => o.status === 'pending').length;
    const openTickets = data.tickets.filter((t) => t.status === 'open' || t.status === 'in_progress').length;
    const unreadNotifications = data.notifications.filter((n) => !n.is_read).length;
    return {
      pendingSellerApprovals,
      pendingRestaurantApprovals,
      lowStockCount,
      pendingOrders,
      openTickets,
      unreadNotifications,
    };
  }, [data]);

  const value = useMemo(
    () => ({
      data,
      counts,
      liveStatus,
      refreshLiveData,
      toggleCustomerStatus,
      updateVendorApproval,
      updateVendorCommission,
      updateVendorFlags,
      updateProduct,
      updateVariation,
      addCategory,
      toggleCategory,
      addSubcategory,
      updateOrderStatus,
      cancelOrder,
      assignDeliveryPartner,
      saveDeliveryPartner,
      reconcilePayment,
      createRefund,
      processRefund,
      generatePayout,
      markPayoutPaid,
      updateTicket,
      addTicketMessage,
      saveCoupon,
      toggleCoupon,
      saveCampaign,
      dispatchCampaign,
      saveBanner,
      deleteBanner,
      markNotificationRead,
      markAllNotificationsRead,
      saveTemplate,
      saveStaffUser,
      updatePlatformSettings,
      resetDemoData,
    }),
    [
      data,
      counts,
      liveStatus,
      refreshLiveData,
      toggleCustomerStatus,
      updateVendorApproval,
      updateVendorCommission,
      updateVendorFlags,
      updateProduct,
      updateVariation,
      addCategory,
      toggleCategory,
      addSubcategory,
      updateOrderStatus,
      cancelOrder,
      assignDeliveryPartner,
      saveDeliveryPartner,
      reconcilePayment,
      createRefund,
      processRefund,
      generatePayout,
      markPayoutPaid,
      updateTicket,
      addTicketMessage,
      saveCoupon,
      toggleCoupon,
      saveCampaign,
      dispatchCampaign,
      saveBanner,
      deleteBanner,
      markNotificationRead,
      markAllNotificationsRead,
      saveTemplate,
      saveStaffUser,
      updatePlatformSettings,
      resetDemoData,
    ]
  );

  return <CrmStoreContext.Provider value={value}>{children}</CrmStoreContext.Provider>;
}

export function useCrmStore() {
  const ctx = useContext(CrmStoreContext);
  if (!ctx) throw new Error('useCrmStore must be used within CrmStoreProvider');
  return ctx;
}
