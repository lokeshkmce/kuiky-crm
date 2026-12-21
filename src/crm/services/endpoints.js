/**
 * Exact endpoint registry matching the live Django backend mounted at /kukiy/.
 * Base URL defaults to https://kebab-grout-recoil.ngrok-free.dev
 */
export const KUIKY_ENDPOINTS = {
  // Auth
  SEND_OTP: 'send-otp/',
  VERIFY_OTP: 'verify-otp/',
  REGISTER_USER: 'register/user/',
  LOGIN: 'login/',
  REFRESH_TOKEN: 'token/refresh/',

  // Taxonomy
  CATEGORIES: 'categories/',
  SUBCATEGORIES: 'subcategories/',
  SUBCATEGORY_TREE: 'subcategory-tree/',
  SUBCATEGORY_FULL_PATH: 'subcategory-full-path/',

  // Vendors (Sellers & Restaurants unified on Profile)
  PROFILES: 'profiles/',
  PROFILE_CREATE: 'profiles/create/',
  profileDetail: (id) => `profiles/${id}/`,

  // Catalog (Products & Food unified on Product + ProductVariation)
  PRODUCTS: 'products/',
  productDetail: (id) => `products/${id}/`,
  productImages: (id) => `products/${id}/images/`,
  uploadProductImages: (id) => `products/${id}/upload-images/`,
  deleteProductImage: (imageId) => `products/images/${imageId}/delete/`,
  VARIATIONS: 'variations/',
  variationUpdate: (variationId) => `products/variations/${variationId}/`,
  variationUpdateAlt: (variationId) => `product-variation/${variationId}/update/`,
  SEARCH_PRODUCT: 'search-product/',
  POPULAR_PRODUCTS: 'get_popular_products/',
  UPDATE_IS_ACTIVE: 'update-is-active/',

  // Content & Reviews
  BANNERS: 'Banners/',
  reviewsByProduct: (productId) => `reviews/${productId}/`,

  // Orders
  ALL_ORDER_ITEMS: 'get_all_order_items/',
  ORDERS_BY_SHOPKEEPER: 'get-orders-by-shopkeeper/',
  USER_ORDERS: 'user-orders/',
  orderAccept: (orderId) => `orders/${orderId}/acceptt/`,
  orderCancel: (orderId) => `orders/${orderId}/cancel/`,
  orderUpdateStatus: (orderId) => `orders/${orderId}/update-status/`,
  orderUpdateStatusAlt: (orderId) => `update-order-status/${orderId}/`,

  // Lookup
  FIND_ALL: 'find/',
  findByEmail: (email) => `find/${encodeURIComponent(email)}/`,
};

export default KUIKY_ENDPOINTS;
