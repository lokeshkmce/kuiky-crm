import { crmClient, resolveMediaUrl, extractApiError } from './crmClient';
import { KUIKY_ENDPOINTS } from './endpoints';

/**
 * Determine whether a category / profile / product belongs to Food / Restaurants.
 * Handles both live backend IDs (1 = Products, 2 = Restaurant) and any future names.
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
      gst_number: p.id_proof_type ? `${p.id_proof_type}` : 'Not provided',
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

export function mapProducts(rawProducts, rawVariations, profiles, popularIds = new Set()) {
  const variationByProduct = new Map();
  rawVariations.forEach((v) => {
    const list = variationByProduct.get(v.product) || [];
    list.push(v);
    variationByProduct.set(v.product, list);
  });

  const shopByName = new Map();
  profiles.forEach((p) => {
    shopByName.set(String(p.shop_name || '').toLowerCase(), p);
  });

  return rawProducts.map((pr) => {
    const matchedShop = shopByName.get(String(pr.shop_name || '').toLowerCase());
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
      units_sold: 0,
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
 * Fetches all live Kuiky backend endpoints in parallel and returns normalized CRM data
 * plus detailed per-endpoint health status (so auth/500 gaps are visible and never hidden).
 */
export async function fetchAllKuikyLiveData() {
  const [
    catRes,
    subRes,
    profRes,
    prodRes,
    varRes,
    bannerRes,
    popularRes,
    ordersRes,
    findRes,
  ] = await Promise.allSettled([
    crmClient.get(KUIKY_ENDPOINTS.CATEGORIES),
    crmClient.get(KUIKY_ENDPOINTS.SUBCATEGORIES),
    crmClient.get(KUIKY_ENDPOINTS.PROFILES),
    crmClient.get(KUIKY_ENDPOINTS.PRODUCTS),
    crmClient.get(KUIKY_ENDPOINTS.VARIATIONS),
    crmClient.get(KUIKY_ENDPOINTS.BANNERS),
    crmClient.get(KUIKY_ENDPOINTS.POPULAR_PRODUCTS),
    crmClient.get(KUIKY_ENDPOINTS.ALL_ORDER_ITEMS),
    crmClient.get(KUIKY_ENDPOINTS.FIND_ALL),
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

  const popularIds = new Set(rawPopular.map((p) => p.id));
  const profiles = mapProfiles(rawProfiles);
  const categories = mapCategories(rawCategories, rawSubcategories, rawProfiles, rawProducts);
  const subcategories = mapSubcategories(rawSubcategories);
  const products = mapProducts(rawProducts, rawVariations, profiles, popularIds);
  const banners = mapBanners(rawBanners, profiles);

  const anyCoreOk =
    profRes.status === 'fulfilled' ||
    prodRes.status === 'fulfilled' ||
    subRes.status === 'fulfilled';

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
      orders: statusOf(ordersRes),
      customers: statusOf(findRes),
    },
    categories,
    subcategories,
    profiles,
    products,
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

export async function createCategoryApi(payload) {
  const res = await crmClient.post(KUIKY_ENDPOINTS.CATEGORIES, payload);
  return res.data;
}

export async function createSubcategoryApi(payload) {
  const res = await crmClient.post(KUIKY_ENDPOINTS.SUBCATEGORIES, payload);
  return res.data;
}

/**
 * Authenticates against the real Django POST /kukiy/login/ endpoint.
 * Matches the payload & token keys used in Kuiky-web's authService.jsx.
 */
export async function loginApi(identifier, password) {
  const id = String(identifier || '').trim();
  const payload = {
    username: id,
    email: id,
    mobile: id,
    mobile_number: id,
    phone: id,
    password,
  };
  const res = await crmClient.post(KUIKY_ENDPOINTS.LOGIN, payload);
  const d = res.data || {};
  const accessToken =
    d.access || d.token || d.access_token || d.jwt_token || d.accessToken || null;
  const refreshToken = d.refresh || d.refresh_token || d.refreshToken || null;
  const userObj = d.user || d.customer || (d.id ? d : {});
  return {
    accessToken,
    refreshToken,
    user: {
      id: userObj?.id || userObj?.user_id || d.user_id || d.id || 1,
      username: userObj?.username || userObj?.name || id,
      full_name: userObj?.name || userObj?.username || userObj?.mname || id,
      email: userObj?.email || (id.includes('@') ? id : 'admin@kuiky.in'),
      role_code: 'super_admin',
    },
    raw: d,
  };
}
