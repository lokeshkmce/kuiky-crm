import { crmClient, resolveMediaUrl, extractApiError } from './crmClient';
import { KUIKY_ENDPOINTS } from './endpoints';

/**
 * Determine whether a category / profile / product belongs to Food / Restaurants.
 * Handles live backend IDs (1 = Products, 2 = Restaurant) and any future names.
 */
export function isFoodCategory(categoryId, categoryName = '') {
  const name = String(categoryName || '').toLowerCase();
  if (name.includes('restaurant') || name.includes('food') || name.includes('dining') || name.includes('cafe')) {
    return true;
  }
  if (name.includes('product') || name.includes('retail') || name.includes('fashion') || name.includes('electronic')) {
    return false;
  }
  return Number(categoryId) === 2 || Number(categoryId) === 21;
}

function unwrapList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function formatTime12(timeStr) {
  if (!timeStr) return '—';
  const [hStr, mStr] = String(timeStr).split(':');
  const h = Number(hStr);
  if (Number.isNaN(h)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr || '00'} ${suffix}`;
}

function formatShortDate(dateStr) {
  if (!dateStr) return 'Unknown';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function mapCategories(rawCategories, rawSubcategories, rawProfiles, rawProducts) {
  const map = new Map();

  rawCategories.forEach((c) => {
    const food = isFoodCategory(c.id, c.name);
    map.set(c.id, {
      id: c.id,
      name: c.name,
      image: resolveMediaUrl(c.image),
      type: food ? 'food' : 'retail',
      is_active: c.is_active !== false,
      commission_default: food ? 15 : 10,
    });
  });

  // Live backend /categories/ may return [] — derive active categories cleanly from related records
  rawProfiles.forEach((p) => {
    const cd = p.category_details;
    if (cd && !map.has(cd.id)) {
      const food = isFoodCategory(cd.id, cd.name);
      map.set(cd.id, {
        id: cd.id,
        name: cd.name,
        image: resolveMediaUrl(cd.image),
        type: food ? 'food' : 'retail',
        is_active: cd.is_active !== false,
        commission_default: food ? 15 : 10,
      });
    }
  });

  rawSubcategories.forEach((s) => {
    if (s.category_id && !map.has(s.category_id)) {
      const food = isFoodCategory(s.category_id, s.category);
      map.set(s.category_id, {
        id: s.category_id,
        name: s.category || `Category #${s.category_id}`,
        image: null,
        type: food ? 'food' : 'retail',
        is_active: true,
        commission_default: food ? 15 : 10,
      });
    }
  });

  rawProducts.forEach((pr) => {
    if (pr.category_id && !map.has(pr.category_id)) {
      const food = isFoodCategory(pr.category_id, pr.category);
      map.set(pr.category_id, {
        id: pr.category_id,
        name: pr.category || `Category #${pr.category_id}`,
        image: null,
        type: food ? 'food' : 'retail',
        is_active: true,
        commission_default: food ? 15 : 10,
      });
    }
  });

  return Array.from(map.values()).sort((a, b) => a.id - b.id);
}

export function mapSubcategories(rawSubcategories) {
  return rawSubcategories.map((s) => ({
    id: s.id,
    name: s.name,
    image: resolveMediaUrl(s.image),
    category_id: s.category_id,
    category_name: s.category,
    parent_subcategory_id: s.parent_subcategory_id ?? null,
    is_active: s.is_active !== false,
  }));
}

export function mapProfiles(rawProfiles) {
  return rawProfiles.map((p) => {
    const catName = p.category_details?.name || '';
    const food = isFoodCategory(p.category, catName);
    const hasCoords = p.latitude != null && p.longitude != null;
    return {
      id: p.id,
      shop_name: p.shop_name || `Shop #${p.id}`,
      owner_name: p.email ? p.email.split('@')[0] : `Owner #${p.shop_owner || p.id}`,
      shop_owner: p.shop_owner,
      phone: p.phone_number || '—',
      email: p.email || '—',
      category_id: p.category,
      category_name: catName || (food ? 'Restaurant' : 'Products'),
      is_food: food,
      gst_number: p.id_proof_type || 'Not provided',
      id_proof_type: p.id_proof_type || null,
      id_proof_url: resolveMediaUrl(p.id_proof),
      shop_image: resolveMediaUrl(p.shop_image),
      shopkeeper_image: resolveMediaUrl(p.shopkeeper_image),
      city: hasCoords ? `${Number(p.latitude).toFixed(3)}, ${Number(p.longitude).toFixed(3)}` : 'Location pending',
      address: hasCoords
        ? `Lat ${Number(p.latitude).toFixed(5)}, Lng ${Number(p.longitude).toFixed(5)}`
        : 'Address not provided yet',
      latitude: p.latitude,
      longitude: p.longitude,
      approval_status: p.approval_status || (p.is_verified ? 'approved' : 'pending'),
      is_verified: Boolean(p.is_verified),
      is_active: p.is_open !== false,
      is_open: Boolean(p.is_open),
      commission_rate: food ? 15 : 12,
      delivers_orders: Boolean(p.delivers_orders),
      prep_time_minutes: p.prep_time_minutes ?? null,
      min_order_amount: Number(p.min_order_amount || 0),
      open_hours:
        p.opening_time && p.closing_time
          ? `${formatTime12(p.opening_time)} – ${formatTime12(p.closing_time)}`
          : '—',
      rejection_reason: p.rejection_reason || null,
      rating: 0,
      created_at: p.created_at,
      updated_at: p.updated_at,
    };
  });
}

export function mapProducts(rawProducts, rawVariations, profiles, popularIds = new Set(), soldByProduct = new Map()) {
  const variationByProduct = new Map();
  rawVariations.forEach((v) => {
    const list = variationByProduct.get(v.product) || [];
    list.push(v);
    variationByProduct.set(v.product, list);
  });

  // Match by shop_name + category_id first (handles duplicate names like Luna/Nova across Products & Restaurant)
  const shopByKey = new Map();
  const shopByName = new Map();
  profiles.forEach((p) => {
    const nameKey = String(p.shop_name || '').toLowerCase();
    shopByKey.set(`${nameKey}::${p.category_id}`, p);
    if (!shopByName.has(nameKey)) shopByName.set(nameKey, p);
  });

  return rawProducts.map((pr) => {
    const nameKey = String(pr.shop_name || '').toLowerCase();
    const matchedShop = shopByKey.get(`${nameKey}::${pr.category_id}`) || shopByName.get(nameKey);
    const catName = pr.category || matchedShop?.category_name || '';
    const food = isFoodCategory(pr.category_id, catName);
    const mergedVars =
      (Array.isArray(pr.variations) && pr.variations.length > 0 ? pr.variations : variationByProduct.get(pr.id)) || [];

    const extraActiveMap = new Map(
      (variationByProduct.get(pr.id) || []).map((v) => [v.id, v.is_active !== false])
    );

    const mappedVariations = mergedVars.map((v) => ({
      id: v.id,
      variation_type: v.variation_type || 'size',
      label: v.value || v.variation_type || 'Default',
      price: Number(v.price || 0),
      offer_price: v.offer_price != null && v.offer_price !== '' ? Number(v.offer_price) : Number(v.price || 0),
      stock: Number(v.stock ?? 0),
      is_active: extraActiveMap.has(v.id) ? extraActiveMap.get(v.id) : true,
    }));

    if (mappedVariations.length === 0) {
      const basePrice = Number(pr.min_price || 0);
      mappedVariations.push({
        id: pr.id * 1000,
        variation_type: 'default',
        label: 'Standard',
        price: basePrice,
        offer_price: pr.min_offer_price != null ? Number(pr.min_offer_price) : basePrice,
        stock: 0,
        is_active: true,
        synthetic: true,
      });
    }

    return {
      id: pr.id,
      name: pr.name || `Item #${pr.id}`,
      brand: pr.brand || null,
      description: pr.description || '',
      warranty: pr.warranty || null,
      return_policy: pr.return_policy || null,
      shop_id: matchedShop?.id ?? null,
      shop_name: pr.shop_name || '—',
      category_id: pr.category_id,
      category_name: catName || (food ? 'Restaurant' : 'Products'),
      is_food: food,
      subcategory_id: pr.subcategory_id ?? null,
      subcategory_name: pr.subcategory || null,
      sku_prefix: `KKY-${String(pr.id).padStart(4, '0')}`,
      image_url: resolveMediaUrl(pr.image_url || pr.image),
      is_popular: popularIds.has(pr.id),
      approval_status: pr.is_active === false ? 'pending' : 'approved',
      is_active: pr.is_active !== false,
      low_stock_threshold: 10,
      units_sold: soldByProduct.get(pr.id) || 0,
      rating: 0,
      rejection_reason: null,
      variations: mappedVariations,
      created_at: pr.created_at,
      updated_at: pr.updated_at,
    };
  });
}

export function mapBanners(rawBanners, profiles) {
  const shopByName = new Map(profiles.map((p) => [String(p.shop_name || '').toLowerCase(), p.id]));
  return rawBanners.map((b, idx) => ({
    id: b.id ?? idx + 1,
    title: b.title || 'Promotional Banner',
    prize_offer: b.prize_offer || 'Featured Offer',
    description: b.description || '',
    image_url: resolveMediaUrl(b.image),
    shop_id: typeof b.shop === 'number' ? b.shop : shopByName.get(String(b.shop || '').toLowerCase()) || null,
    start_date: b.start_date || '',
    end_date: b.end_date || '',
    is_active: b.is_active !== false,
    accent: '#0f172a',
  }));
}

/**
 * Fetches live orders across all shopkeeper profiles via:
 *   GET /kukiy/get-orders-by-shopkeeper/?mobile=<profile.phone>
 * Workaround for the broken /kukiy/get_all_order_items/ HTTP 500 endpoint.
 */
async function fetchAggregatedLiveOrders(profiles) {
  const eligible = profiles.filter((p) => p.phone && p.phone !== '—');
  const uniquePhones = new Map();
  eligible.forEach((p) => {
    if (!uniquePhones.has(p.phone)) uniquePhones.set(p.phone, p);
  });

  const results = await Promise.allSettled(
    Array.from(uniquePhones.entries()).map(([phone, profile]) =>
      crmClient
        .get(KUIKY_ENDPOINTS.ORDERS_BY_SHOPKEEPER, { params: { mobile: phone } })
        .then((res) => ({ profile, raw: unwrapList(res.data) }))
    )
  );

  const byOrderId = new Map();
  const soldByProduct = new Map();
  let okCount = 0;

  results.forEach((r) => {
    if (r.status !== 'fulfilled') return;
    okCount += 1;
    const { profile, raw } = r.value;
    raw.forEach((o) => {
      const id = String(o.id);
      if (byOrderId.has(id)) return;
      const items = Array.isArray(o.items) ? o.items : [];
      const orderType = profile.is_food ? 'food' : 'retail';
      const total = Number(o.total || 0);
      const commRate = profile.commission_rate || (profile.is_food ? 15 : 12);
      const status = String(o.status || 'pending').toLowerCase();

      items.forEach((it) => {
        if (status !== 'cancelled' && it.product_id != null) {
          soldByProduct.set(it.product_id, (soldByProduct.get(it.product_id) || 0) + Number(it.quantity || 1));
        }
      });

      byOrderId.set(id, {
        id: `ORD-${o.id}`,
        numeric_id: o.id,
        customer_id: null,
        customer_name: 'Marketplace Customer',
        order_type: orderType,
        shop_id: profile.id,
        shop_name: profile.shop_name,
        status,
        payment_status: status === 'cancelled' ? 'cancelled' : 'paid',
        payment_method: 'Online',
        subtotal_amount: total,
        discount_amount: 0,
        total_amount: total,
        commission_rate: commRate,
        commission_amount: Number(((total * commRate) / 100).toFixed(2)),
        delivery_partner_id: null,
        delivery_address_snapshot: profile.address,
        coupon_code: null,
        cancellation_reason: null,
        created_at: o.date ? `${o.date}T00:00:00Z` : new Date().toISOString(),
        raw_date: o.date || '',
        items: items.map((it) => ({
          id: it.id,
          product_id: it.product_id,
          name: it.name,
          variant: it.value || 'Standard',
          qty: Number(it.quantity || 1),
          unit_price: Number(it.price || 0),
          shop_id: profile.id,
          image_url: resolveMediaUrl(it.image_url),
          commission_rate: commRate,
          commission_amount: Number(((Number(it.price || 0) * Number(it.quantity || 1) * commRate) / 100).toFixed(2)),
        })),
        tracking: [
          {
            status,
            note: `Live status from /kukiy/get-orders-by-shopkeeper/ (${profile.shop_name})`,
            timestamp: o.date ? `${o.date}T00:00:00Z` : new Date().toISOString(),
          },
        ],
      });
    });
  });

  const orders = Array.from(byOrderId.values()).sort((a, b) => Number(b.numeric_id) - Number(a.numeric_id));

  // Build real date-grouped salesTrend from fetched orders
  const byDate = new Map();
  orders.forEach((o) => {
    if (o.status === 'cancelled') return;
    const key = o.raw_date || o.created_at.slice(0, 10);
    const cur = byDate.get(key) || { date: key, label: formatShortDate(key), retail: 0, food: 0, orders: 0 };
    if (o.order_type === 'food') cur.food += o.total_amount;
    else cur.retail += o.total_amount;
    cur.orders += 1;
    byDate.set(key, cur);
  });
  const salesTrend = Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));

  return { orders, salesTrend, soldByProduct, okCount, totalChecked: uniquePhones.size };
}

/**
 * Fetches all working Kuiky backend endpoints in parallel and returns normalized CRM data
 * plus accurate per-endpoint health status.
 */
export async function fetchAllKuikyLiveData() {
  const [catRes, subRes, profRes, prodRes, varRes, bannerRes, popularRes, findRes] = await Promise.allSettled([
    crmClient.get(KUIKY_ENDPOINTS.CATEGORIES),
    crmClient.get(KUIKY_ENDPOINTS.SUBCATEGORIES),
    crmClient.get(KUIKY_ENDPOINTS.PROFILES),
    crmClient.get(KUIKY_ENDPOINTS.PRODUCTS),
    crmClient.get(KUIKY_ENDPOINTS.VARIATIONS),
    crmClient.get(KUIKY_ENDPOINTS.BANNERS),
    crmClient.get(KUIKY_ENDPOINTS.POPULAR_PRODUCTS),
    crmClient.get('m/admin/customers/').catch(() => crmClient.get(KUIKY_ENDPOINTS.FIND_ALL)),
  ]);

  const statusOf = (res) =>
    res.status === 'fulfilled'
      ? { ok: true, status: res.value.status, count: unwrapList(res.value.data).length }
      : {
          ok: false,
          status: res.reason?.response?.status || 0,
          error: extractApiError(res.reason, 'Unreachable'),
        };

  const rawCategories = catRes.status === 'fulfilled' ? unwrapList(catRes.value.data) : [];
  const rawSubcategories = subRes.status === 'fulfilled' ? unwrapList(subRes.value.data) : [];
  const rawProfiles = profRes.status === 'fulfilled' ? unwrapList(profRes.value.data) : [];
  const rawProducts = prodRes.status === 'fulfilled' ? unwrapList(prodRes.value.data) : [];
  const rawVariations = varRes.status === 'fulfilled' ? unwrapList(varRes.value.data) : [];
  const rawBanners = bannerRes.status === 'fulfilled' ? unwrapList(bannerRes.value.data) : [];
  const rawPopular = popularRes.status === 'fulfilled' ? unwrapList(popularRes.value.data) : [];
  const rawCustomers = findRes.status === 'fulfilled' ? unwrapList(findRes.value.data) : [];

  const customers = rawCustomers.map((c, idx) => ({
    id: c.id ?? idx + 1,
    name: c.name || c.full_name || c.username || c.email || `Customer #${c.id ?? idx + 1}`,
    email: c.email || '—',
    phone: c.phone_number || c.mobile || c.phone || '—',
    role: c.role || 'customer',
    is_active: c.is_active !== false,
    blocked_reason: c.blocked_reason || null,
    city: c.city || '—',
    last_login_at: c.last_login_at || c.updated_at || null,
    created_at: c.created_at || new Date().toISOString(),
    addresses: Array.isArray(c.addresses) ? c.addresses : [],
    reviews: Array.isArray(c.reviews) ? c.reviews : [],
    total_orders: Number(c.total_orders ?? c.order_count ?? 0),
    total_spent: Number(c.total_spent ?? c.lifetime_spend ?? 0),
  }));

  const popularIds = new Set(rawPopular.map((p) => p.id));
  const profiles = mapProfiles(rawProfiles);

  // Aggregate live orders per shopkeeper using ?mobile=<phone>
  const orderAgg = await fetchAggregatedLiveOrders(profiles);

  const categories = mapCategories(rawCategories, rawSubcategories, rawProfiles, rawProducts);
  const subcategories = mapSubcategories(rawSubcategories);
  const products = mapProducts(rawProducts, rawVariations, profiles, popularIds, orderAgg.soldByProduct);
  const banners = mapBanners(rawBanners, profiles);

  const anyCoreOk =
    profRes.status === 'fulfilled' || prodRes.status === 'fulfilled' || subRes.status === 'fulfilled';

  return {
    ok: anyCoreOk,
    syncedAt: new Date().toISOString(),
    endpointHealth: {
      categories: statusOf(catRes),
      subcategories: statusOf(subRes),
      profiles: statusOf(profRes),
      products: statusOf(prodRes),
      variations: statusOf(varRes),
      banners: statusOf(bannerRes),
      popular_products: statusOf(popularRes),
      orders:
        orderAgg.okCount > 0
          ? { ok: true, status: 200, count: orderAgg.orders.length, source: 'get-orders-by-shopkeeper' }
          : { ok: false, status: 500, error: 'No shopkeeper orders returned' },
      customers: statusOf(findRes),
    },
    categories,
    subcategories,
    profiles,
    products,
    customers,
    orders: orderAgg.orders,
    salesTrend: orderAgg.salesTrend,
    banners,
  };
}

export async function fetchProductImagesApi(productId) {
  const res = await crmClient.get(KUIKY_ENDPOINTS.productImages(productId));
  return unwrapList(res.data).map((img) => ({
    id: img.id,
    url: resolveMediaUrl(img.image),
    created_at: img.created_at,
  }));
}

export async function fetchProductReviewsApi(productId) {
  const res = await crmClient.get(KUIKY_ENDPOINTS.reviewsByProduct(productId));
  return Array.isArray(res.data?.reviews) ? res.data.reviews : unwrapList(res.data);
}

export async function patchProductApi(productId, patch) {
  const res = await crmClient.patch(KUIKY_ENDPOINTS.productDetail(productId), patch);
  return res.data;
}

export async function createProductApi(payload) {
  const res = await crmClient.post(KUIKY_ENDPOINTS.PRODUCTS, payload);
  return res.data;
}

export async function createVariationApi(payload) {
  const res = await crmClient.post(KUIKY_ENDPOINTS.VARIATIONS, payload);
  return res.data;
}

export async function deleteProductApi(productId) {
  const res = await crmClient.delete(KUIKY_ENDPOINTS.productDetail(productId));
  return res.data;
}

export async function patchVariationApi(variationId, patch) {
  const payload = {
    price: patch.price,
    offer_price: patch.offer_price ?? null,
    stock: patch.stock,
  };
  try {
    const res = await crmClient.patch(KUIKY_ENDPOINTS.variationUpdate(variationId), payload);
    return res.data;
  } catch (err) {
    if (err?.response?.status === 404 || err?.response?.status === 405) {
      const res = await crmClient.patch(KUIKY_ENDPOINTS.variationUpdateAlt(variationId), payload);
      return res.data;
    }
    throw err;
  }
}

export async function patchProfileApi(profileId, patch) {
  const res = await crmClient.patch(KUIKY_ENDPOINTS.profileDetail(profileId), patch);
  return res.data;
}

export async function updateOrderStatusApi(numericOrderId, status) {
  const payload = { status };
  try {
    const res = await crmClient.patch(KUIKY_ENDPOINTS.orderUpdateStatus(numericOrderId), payload);
    return res.data;
  } catch (err) {
    if (err?.response?.status === 404 || err?.response?.status === 405) {
      const res = await crmClient.post(KUIKY_ENDPOINTS.orderUpdateStatusAlt(numericOrderId), payload);
      return res.data;
    }
    throw err;
  }
}

export async function cancelOrderApi(numericOrderId, reason = '') {
  const res = await crmClient.post(KUIKY_ENDPOINTS.orderCancel(numericOrderId), { reason });
  return res.data;
}

export async function createCategoryApi(payload) {
  const res = await crmClient.post(KUIKY_ENDPOINTS.CATEGORIES, payload);
  return res.data;
}

export async function toggleCategoryApi(categoryId, is_active) {
  const res = await crmClient.patch(`${KUIKY_ENDPOINTS.CATEGORIES}${categoryId}/`, { is_active });
  return res.data;
}

export async function createSubcategoryApi(payload) {
  const res = await crmClient.post(KUIKY_ENDPOINTS.SUBCATEGORIES, payload);
  return res.data;
}

export async function createProfileApi(payload) {
  const res = await crmClient.post(KUIKY_ENDPOINTS.PROFILE_CREATE, payload);
  return res.data;
}

export async function deleteProfileApi(profileId) {
  const res = await crmClient.delete(KUIKY_ENDPOINTS.profileDetail(profileId));
  return res.data;
}

/**
 * Authenticates against the real Kuiky mobile/web backend:
 *   POST /kukiy/m/auth/login/  with  { identifier, password }
 * Falls back to legacy POST /kukiy/login/ only if /m/auth/login/ returns 404.
 */
export async function loginApi(identifier, password) {
  const id = String(identifier || '').trim();
  let res;
  try {
    res = await crmClient.post('m/auth/login/', { identifier: id, password });
  } catch (err) {
    if (err?.response?.status === 404) {
      res = await crmClient.post(KUIKY_ENDPOINTS.LOGIN, { mobile: id, password });
    } else {
      throw err;
    }
  }
  const d = res.data || {};
  const accessToken =
    d.access_token ||
    d.access ||
    d.token ||
    d.jwt_token ||
    d.tokens?.access_token ||
    d.tokens?.access ||
    null;
  const refreshToken =
    d.refresh_token ||
    d.refresh ||
    d.tokens?.refresh_token ||
    d.tokens?.refresh ||
    null;
  const userObj = d.user || d.customer || d.profile || (d.id ? d : {});
  const isEmail = id.includes('@');
  return {
    accessToken,
    refreshToken,
    user: {
      id: userObj?.id || userObj?.user_id || d.user_id || d.id || null,
      sellerId: userObj?.seller_id || userObj?.profile_id || userObj?.shop_id || null,
      username: userObj?.username || userObj?.phone_number || userObj?.email || id,
      full_name: userObj?.name || userObj?.full_name || userObj?.username || id,
      name: userObj?.name || userObj?.full_name || userObj?.username || id,
      email: userObj?.email || (isEmail ? id : ''),
      phone: userObj?.phone_number || userObj?.mobile || (!isEmail ? id : ''),
      storeName: userObj?.shop_name || userObj?.store_name || null,
      backendRole: userObj?.role || d.role || null,
      role_code: 'super_admin',
    },
    raw: d,
  };
}

export async function fetchMeApi() {
  const res = await crmClient.get('m/auth/me/');
  return res.data;
}

export async function fetchAdminCustomersProtectedApi() {
  const res = await crmClient.get('m/admin/customers/');
  return unwrapList(res.data);
}
