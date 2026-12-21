import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import { createSeedData, FOOD_CATEGORY_ID } from '../data/seedData';
import { useCrmAuth } from './CrmAuthContext';
import { nowIso } from '../utils/format';

const STORAGE_KEY = 'kuiky_crm_static_store_v1';
const CrmStoreContext = createContext(null);

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.profiles)) {
        const superAdmins = (parsed.staffUsers || []).filter((s) => s.role_code === 'super_admin');
        return {
          ...parsed,
          staffUsers: superAdmins.length ? superAdmins : createSeedData().staffUsers,
        };
      }
    }
  } catch {
    // fallback to seed
  }
  return createSeedData();
}

export function CrmStoreProvider({ children }) {
  const { user } = useCrmAuth();
  const [data, setData] = useState(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota issues
    }
  }, [data]);

  const appendAudit = useCallback(
    (state, action, entity_type, entity_id, before_state, after_state) => {
      const nextId = state.auditLogs.length ? Math.max(...state.auditLogs.map((a) => a.id)) + 1 : 1;
      const entry = {
        id: nextId,
        actor_name: user?.full_name || 'System',
        role_code: user?.role_code || 'super_admin',
        action,
        entity_type,
        entity_id: String(entity_id),
        before_state,
        after_state,
        ip_address: '127.0.0.1',
        created_at: nowIso(),
      };
      return [entry, ...state.auditLogs].slice(0, 200);
    },
    [user]
  );

  // Customers
  const toggleCustomerStatus = useCallback(
    (customerId, is_active, blocked_reason = null) => {
      setData((prev) => {
        const target = prev.customers.find((c) => c.id === customerId);
        if (!target) return prev;
        const customers = prev.customers.map((c) =>
          c.id === customerId ? { ...c, is_active, blocked_reason: is_active ? null : blocked_reason } : c
        );
        return {
          ...prev,
          customers,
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

  // Vendors (Sellers & Restaurants share Profile)
  const updateVendorApproval = useCallback(
    (profileId, action, reason = null) => {
      setData((prev) => {
        const target = prev.profiles.find((p) => p.id === profileId);
        if (!target) return prev;
        const approval_status = action === 'approve' ? 'approved' : action === 'suspend' ? 'suspended' : 'rejected';
        const is_verified = action === 'approve';
        const is_active = action === 'approve';
        const profiles = prev.profiles.map((p) =>
          p.id === profileId
            ? { ...p, approval_status, is_verified, is_active, rejection_reason: is_verified ? null : reason }
            : p
        );
        const typeLabel = target.category_id === FOOD_CATEGORY_ID ? 'restaurant' : 'seller';
        return {
          ...prev,
          profiles,
          auditLogs: appendAudit(
            prev,
            `${typeLabel}.${action}`,
            'Profile',
            profileId,
            { approval_status: target.approval_status, is_verified: target.is_verified },
            { approval_status, is_verified, reason }
          ),
        };
      });
    },
    [appendAudit]
  );

  const updateVendorCommission = useCallback(
    (profileId, rate_percent) => {
      setData((prev) => {
        const target = prev.profiles.find((p) => p.id === profileId);
        if (!target) return prev;
        const rate = Math.max(0, Math.min(100, Number(rate_percent)));
        const profiles = prev.profiles.map((p) => (p.id === profileId ? { ...p, commission_rate: rate } : p));
        return {
          ...prev,
          profiles,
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
    (profileId, patch) => {
      setData((prev) => {
        const target = prev.profiles.find((p) => p.id === profileId);
        if (!target) return prev;
        const profiles = prev.profiles.map((p) => (p.id === profileId ? { ...p, ...patch } : p));
        return {
          ...prev,
          profiles,
          auditLogs: appendAudit(
            prev,
            target.category_id === FOOD_CATEGORY_ID ? 'restaurant.update_status' : 'seller.update_status',
            'Profile',
            profileId,
            { is_active: target.is_active, delivers_orders: target.delivers_orders },
            patch
          ),
        };
      });
    },
    [appendAudit]
  );

  // Products & Food
  const updateProduct = useCallback(
    (productId, patch, action = 'product.update') => {
      setData((prev) => {
        const target = prev.products.find((p) => p.id === productId);
        if (!target) return prev;
        const products = prev.products.map((p) => (p.id === productId ? { ...p, ...patch } : p));
        return {
          ...prev,
          products,
          auditLogs: appendAudit(
            prev,
            action,
            'Product',
            productId,
            { is_active: target.is_active, approval_status: target.approval_status },
            patch
          ),
        };
      });
    },
    [appendAudit]
  );

  const updateVariation = useCallback(
    (productId, variationId, patch) => {
      setData((prev) => {
        const targetProd = prev.products.find((p) => p.id === productId);
        if (!targetProd) return prev;
        const targetVar = targetProd.variations.find((v) => v.id === variationId);
        const products = prev.products.map((p) => {
          if (p.id !== productId) return p;
          return {
            ...p,
            variations: p.variations.map((v) => (v.id === variationId ? { ...v, ...patch } : v)),
          };
        });
        return {
          ...prev,
          products,
          auditLogs: appendAudit(
            prev,
            'variation.update',
            'ProductVariation',
            variationId,
            targetVar ? { stock: targetVar.stock, price: targetVar.price, offer_price: targetVar.offer_price } : null,
            patch
          ),
        };
      });
    },
    [appendAudit]
  );

  const addCategory = useCallback(
    (payload) => {
      setData((prev) => {
        const nextId = Math.max(0, ...prev.categories.map((c) => c.id)) + 1;
        const next = { id: nextId, is_active: true, ...payload };
        return {
          ...prev,
          categories: [...prev.categories, next],
          auditLogs: appendAudit(prev, 'category.create', 'Category', nextId, null, next),
        };
      });
    },
    [appendAudit]
  );

  const toggleCategory = useCallback(
    (categoryId) => {
      setData((prev) => {
        const target = prev.categories.find((c) => c.id === categoryId);
        if (!target) return prev;
        const categories = prev.categories.map((c) => (c.id === categoryId ? { ...c, is_active: !c.is_active } : c));
        return {
          ...prev,
          categories,
          auditLogs: appendAudit(
            prev,
            'category.toggle',
            'Category',
            categoryId,
            { is_active: target.is_active },
            { is_active: !target.is_active }
          ),
        };
      });
    },
    [appendAudit]
  );

  const addSubcategory = useCallback(
    (payload) => {
      setData((prev) => {
        const nextId = Math.max(0, ...prev.subcategories.map((s) => s.id)) + 1;
        const next = { id: nextId, is_active: true, ...payload };
        return {
          ...prev,
          subcategories: [...prev.subcategories, next],
          auditLogs: appendAudit(prev, 'subcategory.create', 'Subcategory', nextId, null, next),
        };
      });
    },
    [appendAudit]
  );

  // Orders & Delivery
  const updateOrderStatus = useCallback(
    (orderId, status, note = '') => {
      setData((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        if (!target) return prev;
        const orders = prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          return {
            ...o,
            status,
            tracking: [
              ...o.tracking,
              { status, note: note || `Status updated to ${status.replaceAll('_', ' ')}`, timestamp: nowIso() },
            ],
          };
        });
        return {
          ...prev,
          orders,
          auditLogs: appendAudit(prev, 'order.update_status', 'Order', orderId, { status: target.status }, { status, note }),
        };
      });
    },
    [appendAudit]
  );

  const cancelOrder = useCallback(
    (orderId, reason, createRefund = false) => {
      setData((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        if (!target) return prev;
        const orders = prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          return {
            ...o,
            status: 'cancelled',
            cancellation_reason: reason,
            payment_status: createRefund && o.payment_status === 'paid' ? 'refund_pending' : o.payment_status,
            tracking: [...o.tracking, { status: 'cancelled', note: `Cancelled: ${reason}`, timestamp: nowIso() }],
          };
        });
        let refunds = prev.refunds;
        if (createRefund && target.payment_status === 'paid') {
          const payment = prev.payments.find((p) => p.order_id === orderId);
          const nextNum = 301 + prev.refunds.length;
          refunds = [
            {
              id: `REF-${nextNum}`,
              order_id: orderId,
              payment_id: payment?.id || null,
              amount: target.total_amount,
              reason,
              status: 'requested',
              gateway_refund_id: null,
              requested_by: user?.full_name || 'CRM Staff',
              processed_at: null,
              created_at: nowIso(),
            },
            ...prev.refunds,
          ];
        }
        return {
          ...prev,
          orders,
          refunds,
          auditLogs: appendAudit(
            prev,
            'order.cancel',
            'Order',
            orderId,
            { status: target.status },
            { status: 'cancelled', reason, createRefund }
          ),
        };
      });
    },
    [appendAudit, user]
  );

  const assignDeliveryPartner = useCallback(
    (orderId, partnerId) => {
      setData((prev) => {
        const target = prev.orders.find((o) => o.id === orderId);
        const partner = prev.deliveryPartners.find((d) => d.id === Number(partnerId));
        if (!target || !partner) return prev;
        const orders = prev.orders.map((o) => {
          if (o.id !== orderId) return o;
          return {
            ...o,
            delivery_partner_id: partner.id,
            tracking: [
              ...o.tracking,
              { status: o.status, note: `Assigned rider: ${partner.name} (${partner.vehicle_number})`, timestamp: nowIso() },
            ],
          };
        });
        return {
          ...prev,
          orders,
          auditLogs: appendAudit(
            prev,
            'order.assign_delivery',
            'Order',
            orderId,
            { delivery_partner_id: target.delivery_partner_id },
            { delivery_partner_id: partner.id, partner_name: partner.name }
          ),
        };
      });
    },
    [appendAudit]
  );

  const saveDeliveryPartner = useCallback(
    (partner) => {
      setData((prev) => {
        const isEdit = Boolean(partner.id);
        let deliveryPartners;
        let entityId = partner.id;
        if (isEdit) {
          deliveryPartners = prev.deliveryPartners.map((d) => (d.id === partner.id ? { ...d, ...partner } : d));
        } else {
          entityId = Math.max(400, ...prev.deliveryPartners.map((d) => d.id)) + 1;
          deliveryPartners = [
            ...prev.deliveryPartners,
            { ...partner, id: entityId, active_orders: 0, completed_deliveries: 0, rating: 4.8 },
          ];
        }
        return {
          ...prev,
          deliveryPartners,
          auditLogs: appendAudit(prev, isEdit ? 'delivery.update' : 'delivery.create', 'DeliveryPartner', entityId, null, partner),
        };
      });
    },
    [appendAudit]
  );

  // Finance
  const reconcilePayment = useCallback(
    (paymentId) => {
      setData((prev) => {
        const target = prev.payments.find((p) => p.id === paymentId);
        if (!target) return prev;
        const payments = prev.payments.map((p) =>
          p.id === paymentId ? { ...p, reconciled: true, reconciled_at: nowIso() } : p
        );
        return {
          ...prev,
          payments,
          auditLogs: appendAudit(prev, 'payment.reconcile', 'Payment', paymentId, { reconciled: false }, { reconciled: true }),
        };
      });
    },
    [appendAudit]
  );

  const createRefund = useCallback(
    (payload) => {
      setData((prev) => {
        const nextId = `REF-${301 + prev.refunds.length}`;
        const refund = {
          id: nextId,
          ...payload,
          amount: Number(payload.amount),
          status: 'requested',
          gateway_refund_id: null,
          requested_by: user?.full_name || 'CRM Staff',
          processed_at: null,
          created_at: nowIso(),
        };
        return {
          ...prev,
          refunds: [refund, ...prev.refunds],
          auditLogs: appendAudit(prev, 'refund.create', 'Refund', nextId, null, refund),
        };
      });
    },
    [appendAudit, user]
  );

  const processRefund = useCallback(
    (refundId, action) => {
      setData((prev) => {
        const target = prev.refunds.find((r) => r.id === refundId);
        if (!target) return prev;
        const nextStatus = action === 'approve' ? 'approved' : action === 'complete' ? 'completed' : 'rejected';
        const gateway_refund_id = nextStatus === 'completed' ? `gl_ref_${Math.floor(100000 + Math.random() * 899999)}` : target.gateway_refund_id;
        const refunds = prev.refunds.map((r) =>
          r.id === refundId
            ? {
                ...r,
                status: nextStatus,
                gateway_refund_id,
                processed_at: nextStatus === 'completed' || nextStatus === 'rejected' ? nowIso() : r.processed_at,
              }
            : r
        );
        const orders =
          nextStatus === 'completed'
            ? prev.orders.map((o) => (o.id === target.order_id ? { ...o, payment_status: 'refunded' } : o))
            : prev.orders;
        return {
          ...prev,
          refunds,
          orders,
          auditLogs: appendAudit(prev, `refund.${action}`, 'Refund', refundId, { status: target.status }, { status: nextStatus, gateway_refund_id }),
        };
      });
    },
    [appendAudit]
  );

  const generatePayout = useCallback(
    ({ shop_id, period_start, period_end }) => {
      setData((prev) => {
        const shop = prev.profiles.find((p) => p.id === Number(shop_id));
        if (!shop) return prev;
        const shopOrders = prev.orders.filter(
          (o) => o.shop_id === shop.id && o.status !== 'cancelled'
        );
        const gross = shopOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0) || 1250;
        const commission = Number(((gross * Number(shop.commission_rate || 10)) / 100).toFixed(2));
        const refundDed = prev.refunds
          .filter((r) => r.status === 'completed' && shopOrders.some((o) => o.id === r.order_id))
          .reduce((s, r) => s + Number(r.amount || 0), 0);
        const net = Number(Math.max(0, gross - commission - refundDed).toFixed(2));
        const nextId = `PO-${701 + prev.payouts.length}`;
        const payout = {
          id: nextId,
          shop_id: shop.id,
          period_start,
          period_end,
          gross_amount: gross,
          commission_amount: commission,
          refund_deduction: refundDed,
          net_amount: net,
          status: 'pending',
          utr_reference: null,
          paid_at: null,
          created_at: nowIso(),
        };
        return {
          ...prev,
          payouts: [payout, ...prev.payouts],
          auditLogs: appendAudit(prev, 'payout.generate', 'Payout', nextId, null, payout),
        };
      });
    },
    [appendAudit]
  );

  const markPayoutPaid = useCallback(
    (payoutId, utr_reference) => {
      setData((prev) => {
        const target = prev.payouts.find((p) => p.id === payoutId);
        if (!target) return prev;
        const payouts = prev.payouts.map((p) =>
          p.id === payoutId ? { ...p, status: 'paid', utr_reference, paid_at: nowIso() } : p
        );
        return {
          ...prev,
          payouts,
          auditLogs: appendAudit(prev, 'payout.mark_paid', 'Payout', payoutId, { status: target.status }, { status: 'paid', utr_reference }),
        };
      });
    },
    [appendAudit]
  );

  // Support Tickets
  const updateTicket = useCallback(
    (ticketId, patch) => {
      setData((prev) => {
        const target = prev.tickets.find((t) => t.id === ticketId);
        if (!target) return prev;
        const tickets = prev.tickets.map((t) => (t.id === ticketId ? { ...t, ...patch } : t));
        return {
          ...prev,
          tickets,
          auditLogs: appendAudit(prev, 'ticket.update', 'SupportTicket', target.ticket_number, { status: target.status, priority: target.priority }, patch),
        };
      });
    },
    [appendAudit]
  );

  const addTicketMessage = useCallback(
    (ticketId, body, is_internal_note = false) => {
      setData((prev) => {
        const target = prev.tickets.find((t) => t.id === ticketId);
        if (!target) return prev;
        const nextMsgId = target.messages.length ? Math.max(...target.messages.map((m) => m.id)) + 1 : 1;
        const message = {
          id: nextMsgId,
          sender_type: 'staff',
          sender_name: user?.full_name || 'Support Staff',
          body,
          is_internal_note,
          created_at: nowIso(),
        };
        const tickets = prev.tickets.map((t) =>
          t.id === ticketId ? { ...t, messages: [...t.messages, message] } : t
        );
        return {
          ...prev,
          tickets,
          auditLogs: appendAudit(
            prev,
            is_internal_note ? 'ticket.internal_note' : 'ticket.reply',
            'SupportTicket',
            target.ticket_number,
            null,
            { is_internal_note, preview: body.slice(0, 60) }
          ),
        };
      });
    },
    [appendAudit, user]
  );

  // Marketing
  const saveCoupon = useCallback(
    (coupon) => {
      setData((prev) => {
        const isEdit = Boolean(coupon.id);
        const entityId = isEdit ? coupon.id : Math.max(0, ...prev.coupons.map((c) => c.id)) + 1;
        const coupons = isEdit
          ? prev.coupons.map((c) => (c.id === coupon.id ? { ...c, ...coupon } : c))
          : [{ ...coupon, id: entityId, used_count: 0 }, ...prev.coupons];
        return {
          ...prev,
          coupons,
          auditLogs: appendAudit(prev, isEdit ? 'coupon.update' : 'coupon.create', 'Coupon', coupon.code, null, coupon),
        };
      });
    },
    [appendAudit]
  );

  const toggleCoupon = useCallback(
    (couponId) => {
      setData((prev) => {
        const target = prev.coupons.find((c) => c.id === couponId);
        if (!target) return prev;
        const coupons = prev.coupons.map((c) => (c.id === couponId ? { ...c, is_active: !c.is_active } : c));
        return {
          ...prev,
          coupons,
          auditLogs: appendAudit(prev, 'coupon.toggle', 'Coupon', target.code, { is_active: target.is_active }, { is_active: !target.is_active }),
        };
      });
    },
    [appendAudit]
  );

  const saveCampaign = useCallback(
    (campaign) => {
      setData((prev) => {
        const nextId = Math.max(0, ...prev.campaigns.map((c) => c.id)) + 1;
        const next = { ...campaign, id: nextId, sent_count: campaign.status === 'sent' ? 840 : 0 };
        return {
          ...prev,
          campaigns: [next, ...prev.campaigns],
          auditLogs: appendAudit(prev, 'campaign.create', 'Campaign', nextId, null, next),
        };
      });
    },
    [appendAudit]
  );

  const dispatchCampaign = useCallback(
    (campaignId) => {
      setData((prev) => {
        const target = prev.campaigns.find((c) => c.id === campaignId);
        if (!target) return prev;
        const campaigns = prev.campaigns.map((c) =>
          c.id === campaignId ? { ...c, status: 'sent', sent_count: 1120, scheduled_at: nowIso() } : c
        );
        return {
          ...prev,
          campaigns,
          auditLogs: appendAudit(prev, 'campaign.dispatch', 'Campaign', campaignId, { status: target.status }, { status: 'sent', sent_count: 1120 }),
        };
      });
    },
    [appendAudit]
  );

  const saveBanner = useCallback(
    (banner) => {
      setData((prev) => {
        const isEdit = Boolean(banner.id);
        const entityId = isEdit ? banner.id : Math.max(0, ...prev.banners.map((b) => b.id)) + 1;
        const banners = isEdit
          ? prev.banners.map((b) => (b.id === banner.id ? { ...b, ...banner } : b))
          : [{ ...banner, id: entityId }, ...prev.banners];
        return {
          ...prev,
          banners,
          auditLogs: appendAudit(prev, isEdit ? 'banner.update' : 'banner.create', 'Banner', entityId, null, banner),
        };
      });
    },
    [appendAudit]
  );

  const deleteBanner = useCallback(
    (bannerId) => {
      setData((prev) => ({
        ...prev,
        banners: prev.banners.filter((b) => b.id !== bannerId),
        auditLogs: appendAudit(prev, 'banner.delete', 'Banner', bannerId, null, { deleted: true }),
      }));
    },
    [appendAudit]
  );

  // Notifications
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

  // Settings & Staff
  const saveStaffUser = useCallback(
    (staff) => {
      setData((prev) => {
        const isEdit = Boolean(staff.id);
        const entityId = isEdit ? staff.id : Math.max(0, ...prev.staffUsers.map((s) => s.id)) + 1;
        const staffUsers = isEdit
          ? prev.staffUsers.map((s) => (s.id === staff.id ? { ...s, ...staff } : s))
          : [...prev.staffUsers, { ...staff, id: entityId, last_login_at: null, created_at: nowIso() }];
        return {
          ...prev,
          staffUsers,
          auditLogs: appendAudit(prev, isEdit ? 'staff.update' : 'staff.create', 'StaffProfile', entityId, null, { username: staff.username, role_code: staff.role_code }),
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
    setData(createSeedData());
  }, []);

  // Derived counters for sidebar badges & KPIs
  const counts = useMemo(() => {
    const pendingSellerApprovals = data.profiles.filter(
      (p) => p.category_id !== FOOD_CATEGORY_ID && p.approval_status === 'pending'
    ).length;
    const pendingRestaurantApprovals = data.profiles.filter(
      (p) => p.category_id === FOOD_CATEGORY_ID && p.approval_status === 'pending'
    ).length;
    const lowStockCount = data.products.reduce((acc, prod) => {
      if (prod.category_id === FOOD_CATEGORY_ID) return acc;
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
