// Seed dataset aligned strictly with kuiky_crm_roadmap.md schema & categories
export const FOOD_CATEGORY_ID = 21;

export function createSeedData() {
  return {
    categories: [
      { id: 19, name: 'Fashion / Clothing', type: 'retail', is_active: true, commission_default: 12 },
      { id: 20, name: 'Electronics & Gadgets', type: 'retail', is_active: true, commission_default: 8 },
      { id: 21, name: 'Restaurants / Food', type: 'food', is_active: true, commission_default: 15 },
      { id: 22, name: 'Supermarket / Grocery', type: 'retail', is_active: true, commission_default: 6 },
      { id: 23, name: 'Pharmacy / Medical', type: 'retail', is_active: true, commission_default: 7 },
      { id: 24, name: 'Rental Spaces / Hostels', type: 'utility', is_active: false, commission_default: 5 },
      { id: 25, name: 'Safety / Security', type: 'utility', is_active: false, commission_default: 5 },
      { id: 26, name: 'Vehicle Accessories / Services', type: 'retail', is_active: true, commission_default: 10 },
      { id: 27, name: 'Ambulance', type: 'utility', is_active: false, commission_default: 0 },
      { id: 28, name: 'Puncture Shop', type: 'utility', is_active: false, commission_default: 0 },
      { id: 29, name: 'Auto', type: 'utility', is_active: false, commission_default: 0 },
    ],

    subcategories: [
      { id: 101, category_id: 19, name: "Men's Apparel", is_active: true },
      { id: 102, category_id: 19, name: "Women's Ethnic", is_active: true },
      { id: 103, category_id: 19, name: 'Footwear', is_active: true },
      { id: 201, category_id: 20, name: 'Audio & Earbuds', is_active: true },
      { id: 202, category_id: 20, name: 'Smartwatches', is_active: true },
      { id: 203, category_id: 20, name: 'Mobile Accessories', is_active: true },
      { id: 301, category_id: 21, name: 'Biryani & Rice', is_active: true },
      { id: 302, category_id: 21, name: 'South Indian', is_active: true },
      { id: 303, category_id: 21, name: 'Burgers & Wraps', is_active: true },
      { id: 304, category_id: 21, name: 'Desserts & Beverages', is_active: true },
    ],

    staffUsers: [
      { id: 1, username: 'admin.kuiky', full_name: 'Arjun Menon', email: 'arjun@kuiky.in', phone: '+91 98400 11220', role_code: 'super_admin', is_active: true, last_login_at: '2026-12-20T10:15:00Z', created_at: '2026-08-01T09:00:00Z' },
    ],

    customers: [
      { id: 1001, name: 'Ananya Krishnan', email: 'ananya.k@gmail.com', phone: '+91 98451 20391', role: 'customer', is_active: true, blocked_reason: null, city: 'Chennai', last_login_at: '2026-12-20T09:12:00Z', created_at: '2026-09-18T11:20:00Z', addresses: [{ id: 1, label: 'Home', line: '14 Besant Nagar 2nd Ave, Chennai 600090', is_default: true }, { id: 2, label: 'Office', line: 'TIDEL Park Tower B, Taramani, Chennai', is_default: false }], reviews: [{ id: 1, product: 'Astra ANC Earbuds Pro', rating: 5, comment: 'Crisp bass and fast hyperlocal delivery!', date: '2026-12-12' }] },
      { id: 1002, name: 'Siddharth Patel', email: 'sid.patel@outlook.com', phone: '+91 97901 44582', role: 'customer', is_active: true, blocked_reason: null, city: 'Chennai', last_login_at: '2026-12-19T20:30:00Z', created_at: '2026-09-22T14:10:00Z', addresses: [{ id: 3, label: 'Home', line: '88 Anna Nagar East, 3rd Main Rd, Chennai', is_default: true }], reviews: [{ id: 2, product: 'Hyderabadi Chicken Dum Biryani', rating: 4, comment: 'Hot and fragrant, generous portion.', date: '2026-12-14' }] },
      { id: 1003, name: 'Meera Subramanian', email: 'meera.sub@gmail.com', phone: '+91 94440 81234', role: 'customer', is_active: true, blocked_reason: null, city: 'Coimbatore', last_login_at: '2026-12-20T07:50:00Z', created_at: '2026-10-05T09:40:00Z', addresses: [{ id: 4, label: 'Home', line: '22 RS Puram West, Coimbatore 641002', is_default: true }], reviews: [{ id: 3, product: 'Banarasi Silk Blend Kurta Set', rating: 5, comment: 'Fabric quality exceeded expectations.', date: '2026-12-10' }] },
      { id: 1004, name: 'Rahul Deshmukh', email: 'rahul.d@yahoo.com', phone: '+91 98842 33910', role: 'customer', is_active: true, blocked_reason: null, city: 'Chennai', last_login_at: '2026-12-18T17:12:00Z', created_at: '2026-10-14T16:05:00Z', addresses: [{ id: 5, label: 'Apartment', line: '405 Olympia Opaline, Navalur, OMR', is_default: true }], reviews: [] },
      { id: 1005, name: 'Farah Siddiqui', email: 'farah.s@gmail.com', phone: '+91 99402 66718', role: 'customer', is_active: false, blocked_reason: 'Repeated fraudulent COD refusal (3 consecutive orders).', city: 'Chennai', last_login_at: '2026-12-05T11:20:00Z', created_at: '2026-10-20T12:00:00Z', addresses: [{ id: 6, label: 'Home', line: '19 Nungambakkam High Rd, Chennai', is_default: true }], reviews: [] },
      { id: 1006, name: 'Gokul Nath', email: 'gokul.nath@gmail.com', phone: '+91 90031 55102', role: 'customer', is_active: true, blocked_reason: null, city: 'Madurai', last_login_at: '2026-12-20T06:40:00Z', created_at: '2026-11-02T10:15:00Z', addresses: [{ id: 7, label: 'Home', line: '9 KK Nagar, Madurai 625020', is_default: true }], reviews: [{ id: 4, product: 'Pulse Fit AMOLED Watch', rating: 4, comment: 'Great display for the price.', date: '2026-12-16' }] },
      { id: 1007, name: 'Neha Kulkarni', email: 'neha.k@proton.me', phone: '+91 96770 19843', role: 'customer', is_active: true, blocked_reason: null, city: 'Chennai', last_login_at: '2026-12-19T22:10:00Z', created_at: '2026-11-18T18:30:00Z', addresses: [{ id: 8, label: 'Home', line: '5 Adyar Gandhi Nagar 1st Main, Chennai', is_default: true }], reviews: [] },
      { id: 1008, name: 'Harish Balaji', email: 'harish.b@gmail.com', phone: '+91 95001 77429', role: 'customer', is_active: true, blocked_reason: null, city: 'Chennai', last_login_at: '2026-12-15T12:00:00Z', created_at: '2026-12-01T08:45:00Z', addresses: [{ id: 9, label: 'PG', line: '12 Velachery Bypass Rd, Chennai', is_default: true }], reviews: [] },
    ],

    // Unified Profile records: sellers (category_id != 21) & restaurants (category_id == 21)
    profiles: [
      { id: 201, shop_name: 'Velvet Loom Studio', owner_name: 'Kavya Sundar', phone: '+91 98401 30011', email: 'hello@velvetloom.in', category_id: 19, gst_number: '33AABCV1234F1Z5', city: 'Chennai', address: '44 T. Nagar Pondy Bazaar, Chennai', approval_status: 'approved', is_verified: true, is_active: true, commission_rate: 12, delivers_orders: true, open_hours: '10:00 AM – 9:30 PM', rejection_reason: null, rating: 4.7, created_at: '2026-09-01T10:00:00Z' },
      { id: 202, shop_name: 'PulseByte Electronics', owner_name: 'Rohan Malhotra', phone: '+91 98402 40022', email: 'ops@pulsebyte.in', category_id: 20, gst_number: '33AABCP5678G1Z9', city: 'Chennai', address: '102 Ritchie Street, Mount Rd, Chennai', approval_status: 'approved', is_verified: true, is_active: true, commission_rate: 8, delivers_orders: true, open_hours: '10:30 AM – 9:00 PM', rejection_reason: null, rating: 4.8, created_at: '2026-09-06T12:00:00Z' },
      { id: 203, shop_name: 'UrbanStride Footwear', owner_name: 'Deepak Jain', phone: '+91 98403 50033', email: 'store@urbanstride.in', category_id: 19, gst_number: '33AABCU9910H1Z2', city: 'Coimbatore', address: '18 Cross Cut Rd, Gandhipuram, CBE', approval_status: 'pending', is_verified: false, is_active: true, commission_rate: 12, delivers_orders: true, open_hours: '10:00 AM – 9:00 PM', rejection_reason: null, rating: 4.3, created_at: '2026-12-17T14:20:00Z' },
      { id: 204, shop_name: 'VoltEdge Gadgets', owner_name: 'Nikhil Varma', phone: '+91 98404 60044', email: 'sales@voltedge.in', category_id: 20, gst_number: '33AABCV7781K1Z4', city: 'Chennai', address: '55 Phoenix Marketcity Annex, Velachery', approval_status: 'pending', is_verified: false, is_active: true, commission_rate: 9, delivers_orders: true, open_hours: '11:00 AM – 10:00 PM', rejection_reason: null, rating: 4.5, created_at: '2026-12-18T11:10:00Z' },
      { id: 205, shop_name: 'ThreadCraft Basics', owner_name: 'Pooja Bhatia', phone: '+91 98405 70055', email: 'pooja@threadcraft.in', category_id: 19, gst_number: '33AABCT4422L1Z7', city: 'Madurai', address: '7 West Masi Street, Madurai', approval_status: 'suspended', is_verified: false, is_active: false, commission_rate: 14, delivers_orders: false, open_hours: '10:00 AM – 8:30 PM', rejection_reason: 'High return rate and mismatched sizing complaints.', rating: 3.4, created_at: '2026-10-02T09:00:00Z' },
      { id: 301, shop_name: 'Spice Route Kitchen', owner_name: 'Imran Qureshi', phone: '+91 98406 80011', email: 'kitchen@spiceroute.in', category_id: 21, gst_number: '33AABCS1122M1Z3', fssai: '12425008001922', city: 'Chennai', address: '29 Khader Nawaz Khan Rd, Nungambakkam', approval_status: 'approved', is_verified: true, is_active: true, commission_rate: 15, delivers_orders: true, open_hours: '11:30 AM – 11:30 PM', rejection_reason: null, rating: 4.8, created_at: '2026-09-08T10:30:00Z' },
      { id: 302, shop_name: 'Madras Filter Cafe', owner_name: 'Lakshmi Narayanan', phone: '+91 98407 80022', email: 'cafe@madrasfilter.in', category_id: 21, gst_number: '33AABCM3344N1Z8', fssai: '12425008004411', city: 'Chennai', address: '8 Luz Church Rd, Mylapore, Chennai', approval_status: 'approved', is_verified: true, is_active: true, commission_rate: 14, delivers_orders: true, open_hours: '7:00 AM – 10:00 PM', rejection_reason: null, rating: 4.9, created_at: '2026-09-12T08:00:00Z' },
      { id: 303, shop_name: 'Smokehouse Burgers', owner_name: 'Daniel George', phone: '+91 98408 80033', email: 'hi@smokehouse.in', category_id: 21, gst_number: '33AABCS5566P1Z1', fssai: '12425008008812', city: 'Chennai', address: '61 Indiranagar 2nd Ave, Adyar', approval_status: 'pending', is_verified: false, is_active: true, commission_rate: 16, delivers_orders: true, open_hours: '12:00 PM – 1:00 AM', rejection_reason: null, rating: 4.4, created_at: '2026-12-19T13:05:00Z' },
      { id: 304, shop_name: 'Deccan Royal Biryani', owner_name: 'Sameer Ali', phone: '+91 98409 80044', email: 'orders@deccanroyal.in', category_id: 21, gst_number: '33AABCD7788Q1Z6', fssai: '12425008009933', city: 'Coimbatore', address: '104 Avinashi Rd, Peelamedu, CBE', approval_status: 'pending', is_verified: false, is_active: true, commission_rate: 15, delivers_orders: false, open_hours: '11:00 AM – 11:00 PM', rejection_reason: null, rating: 4.6, created_at: '2026-12-19T16:40:00Z' },
    ],

    products: [
      // Retail Products (category_id != 21)
      { id: 501, name: 'Linen Relaxed Fit Shirt', shop_id: 201, category_id: 19, subcategory_id: 101, sku_prefix: 'VLS-SHRT', approval_status: 'approved', is_active: true, low_stock_threshold: 10, units_sold: 148, rating: 4.7, rejection_reason: null, variations: [{ id: 5011, label: 'M / Ivory', price: 1499, offer_price: 1199, stock: 24 }, { id: 5012, label: 'L / Ivory', price: 1499, offer_price: 1199, stock: 6 }] },
      { id: 502, name: 'Banarasi Silk Blend Kurta Set', shop_id: 201, category_id: 19, subcategory_id: 102, sku_prefix: 'VLS-KRTA', approval_status: 'approved', is_active: true, low_stock_threshold: 8, units_sold: 92, rating: 4.9, rejection_reason: null, variations: [{ id: 5021, label: 'S / Emerald', price: 3299, offer_price: 2599, stock: 4 }, { id: 5022, label: 'M / Emerald', price: 3299, offer_price: 2599, stock: 14 }] },
      { id: 503, name: 'Astra ANC Earbuds Pro', shop_id: 202, category_id: 20, subcategory_id: 201, sku_prefix: 'PBE-EAR', approval_status: 'approved', is_active: true, low_stock_threshold: 12, units_sold: 312, rating: 4.8, rejection_reason: null, variations: [{ id: 5031, label: 'Matte Black', price: 4999, offer_price: 3499, stock: 38 }, { id: 5032, label: 'Pearl White', price: 4999, offer_price: 3599, stock: 5 }] },
      { id: 504, name: 'Pulse Fit AMOLED Watch', shop_id: 202, category_id: 20, subcategory_id: 202, sku_prefix: 'PBE-WTC', approval_status: 'approved', is_active: true, low_stock_threshold: 10, units_sold: 204, rating: 4.6, rejection_reason: null, variations: [{ id: 5041, label: '44mm / Slate', price: 5999, offer_price: 4299, stock: 19 }, { id: 5042, label: '40mm / Gold', price: 5799, offer_price: 4099, stock: 3 }] },
      { id: 505, name: 'CloudRun Mesh Sneakers', shop_id: 203, category_id: 19, subcategory_id: 103, sku_prefix: 'USF-SNK', approval_status: 'pending', is_active: false, low_stock_threshold: 10, units_sold: 0, rating: 0, rejection_reason: null, variations: [{ id: 5051, label: 'UK 8 / Charcoal', price: 2799, offer_price: 2199, stock: 18 }, { id: 5052, label: 'UK 9 / Charcoal', price: 2799, offer_price: 2199, stock: 16 }] },
      { id: 506, name: 'GaN 65W Fast Charger', shop_id: 204, category_id: 20, subcategory_id: 203, sku_prefix: 'VEG-CHG', approval_status: 'pending', is_active: false, low_stock_threshold: 15, units_sold: 0, rating: 0, rejection_reason: null, variations: [{ id: 5061, label: 'Dual USB-C', price: 2199, offer_price: 1699, stock: 42 }] },
      // Food Menu Items (category_id == 21)
      { id: 601, name: 'Hyderabadi Chicken Dum Biryani', shop_id: 301, category_id: 21, subcategory_id: 301, sku_prefix: 'SRK-BRY', approval_status: 'approved', is_active: true, low_stock_threshold: 10, units_sold: 645, rating: 4.8, rejection_reason: null, variations: [{ id: 6011, label: 'Regular (Serves 1)', price: 320, offer_price: 279, stock: 50 }, { id: 6012, label: 'Family Handi (Serves 3)', price: 890, offer_price: 780, stock: 22 }] },
      { id: 602, name: 'Paneer Tikka Masala Bowl', shop_id: 301, category_id: 21, subcategory_id: 301, sku_prefix: 'SRK-PNR', approval_status: 'approved', is_active: true, low_stock_threshold: 10, units_sold: 380, rating: 4.6, rejection_reason: null, variations: [{ id: 6021, label: 'Standard Bowl', price: 290, offer_price: 249, stock: 34 }] },
      { id: 603, name: 'Ghee Roast Masala Dosa', shop_id: 302, category_id: 21, subcategory_id: 302, sku_prefix: 'MFC-DSA', approval_status: 'approved', is_active: true, low_stock_threshold: 15, units_sold: 812, rating: 4.9, rejection_reason: null, variations: [{ id: 6031, label: 'Single w/ 3 Chutneys', price: 160, offer_price: 139, stock: 65 }] },
      { id: 604, name: 'Degree Filter Coffee Flask', shop_id: 302, category_id: 21, subcategory_id: 304, sku_prefix: 'MFC-COF', approval_status: 'approved', is_active: true, low_stock_threshold: 10, units_sold: 520, rating: 4.9, rejection_reason: null, variations: [{ id: 6041, label: '250ml (2 cups)', price: 120, offer_price: 99, stock: 40 }, { id: 6042, label: '500ml (4 cups)', price: 220, offer_price: 189, stock: 28 }] },
      { id: 605, name: 'Smoked Double Smash Burger', shop_id: 303, category_id: 21, subcategory_id: 303, sku_prefix: 'SHB-BRG', approval_status: 'pending', is_active: false, low_stock_threshold: 8, units_sold: 0, rating: 0, rejection_reason: null, variations: [{ id: 6051, label: 'Classic Combo', price: 390, offer_price: 349, stock: 20 }] },
      { id: 606, name: 'Mutton Zafrani Biryani', shop_id: 304, category_id: 21, subcategory_id: 301, sku_prefix: 'DRB-MBY', approval_status: 'approved', is_active: true, low_stock_threshold: 10, units_sold: 118, rating: 4.7, rejection_reason: null, variations: [{ id: 6061, label: 'Regular', price: 420, offer_price: 389, stock: 7 }] },
    ],

    deliveryPartners: [
      { id: 401, name: 'Suresh Kumar', phone: '+91 97890 12301', vehicle_number: 'TN-09-CK-4412', zone: 'South Chennai', is_available: true, active_orders: 1, completed_deliveries: 412, rating: 4.9 },
      { id: 402, name: 'Manoj Pillai', phone: '+91 97890 12302', vehicle_number: 'TN-01-BM-7890', zone: 'Central Chennai', is_available: true, active_orders: 0, completed_deliveries: 286, rating: 4.7 },
      { id: 403, name: 'Praveen Raj', phone: '+91 97890 12303', vehicle_number: 'TN-37-AQ-1120', zone: 'Coimbatore Central', is_available: false, active_orders: 2, completed_deliveries: 194, rating: 4.6 },
      { id: 404, name: 'Vignesh M', phone: '+91 97890 12304', vehicle_number: 'TN-07-DX-9015', zone: 'OMR / Adyar', is_available: true, active_orders: 0, completed_deliveries: 350, rating: 4.8 },
    ],

    orders: [
      {
        id: 'ORD-261201', customer_id: 1001, order_type: 'retail', shop_id: 202, status: 'delivered', payment_status: 'paid', payment_method: 'Online', subtotal_amount: 3499, discount_amount: 300, total_amount: 3199, commission_rate: 8, commission_amount: 255.92, delivery_partner_id: 401, delivery_address_snapshot: '14 Besant Nagar 2nd Ave, Chennai 600090', coupon_code: 'KUIKY300', cancellation_reason: null, created_at: '2026-12-12T10:25:00Z',
        items: [{ id: 1, product_id: 503, name: 'Astra ANC Earbuds Pro', variant: 'Matte Black', qty: 1, unit_price: 3499, shop_id: 202, commission_rate: 8, commission_amount: 255.92 }],
        tracking: [
          { status: 'placed', note: 'Order placed via storefront', timestamp: '2026-12-12T10:25:00Z' },
          { status: 'confirmed', note: 'PulseByte confirmed stock', timestamp: '2026-12-12T10:40:00Z' },
          { status: 'shipped', note: 'Handed to Suresh Kumar', timestamp: '2026-12-12T12:15:00Z' },
          { status: 'delivered', note: 'Delivered with OTP verification', timestamp: '2026-12-12T14:05:00Z' },
        ],
      },
      {
        id: 'ORD-261202', customer_id: 1002, order_type: 'food', shop_id: 301, status: 'preparing', payment_status: 'paid', payment_method: 'Online', subtotal_amount: 1029, discount_amount: 100, total_amount: 929, commission_rate: 15, commission_amount: 139.35, delivery_partner_id: 402, delivery_address_snapshot: '88 Anna Nagar East, 3rd Main Rd, Chennai', coupon_code: 'FEAST100', cancellation_reason: null, created_at: '2026-12-20T09:50:00Z',
        items: [{ id: 2, product_id: 601, name: 'Hyderabadi Chicken Dum Biryani', variant: 'Family Handi', qty: 1, unit_price: 780, shop_id: 301, commission_rate: 15, commission_amount: 117 }, { id: 3, product_id: 602, name: 'Paneer Tikka Masala Bowl', variant: 'Standard Bowl', qty: 1, unit_price: 249, shop_id: 301, commission_rate: 15, commission_amount: 22.35 }],
        tracking: [
          { status: 'placed', note: 'Order placed via kuiky Food', timestamp: '2026-12-20T09:50:00Z' },
          { status: 'confirmed', note: 'Accepted by Spice Route Kitchen', timestamp: '2026-12-20T09:52:00Z' },
          { status: 'preparing', note: 'Kitchen preparing order', timestamp: '2026-12-20T09:58:00Z' },
        ],
      },
      {
        id: 'ORD-261203', customer_id: 1003, order_type: 'retail', shop_id: 201, status: 'pending', payment_status: 'paid', payment_method: 'Online', subtotal_amount: 2599, discount_amount: 0, total_amount: 2599, commission_rate: 12, commission_amount: 311.88, delivery_partner_id: null, delivery_address_snapshot: '22 RS Puram West, Coimbatore 641002', coupon_code: null, cancellation_reason: null, created_at: '2026-12-20T10:10:00Z',
        items: [{ id: 4, product_id: 502, name: 'Banarasi Silk Blend Kurta Set', variant: 'M / Emerald', qty: 1, unit_price: 2599, shop_id: 201, commission_rate: 12, commission_amount: 311.88 }],
        tracking: [{ status: 'placed', note: 'Awaiting seller confirmation', timestamp: '2026-12-20T10:10:00Z' }],
      },
      {
        id: 'ORD-261204', customer_id: 1006, order_type: 'retail', shop_id: 202, status: 'delivered', payment_status: 'paid', payment_method: 'Online', subtotal_amount: 4299, discount_amount: 0, total_amount: 4299, commission_rate: 8, commission_amount: 343.92, delivery_partner_id: 404, delivery_address_snapshot: '9 KK Nagar, Madurai 625020', coupon_code: null, cancellation_reason: null, created_at: '2026-12-14T15:00:00Z',
        items: [{ id: 5, product_id: 504, name: 'Pulse Fit AMOLED Watch', variant: '44mm / Slate', qty: 1, unit_price: 4299, shop_id: 202, commission_rate: 8, commission_amount: 343.92 }],
        tracking: [
          { status: 'placed', note: 'Order placed', timestamp: '2026-12-14T15:00:00Z' },
          { status: 'confirmed', note: 'Confirmed by seller', timestamp: '2026-12-14T15:20:00Z' },
          { status: 'delivered', note: 'Delivered to customer', timestamp: '2026-12-15T11:45:00Z' },
        ],
      },
      {
        id: 'ORD-261205', customer_id: 1004, order_type: 'food', shop_id: 302, status: 'out_for_delivery', payment_status: 'paid', payment_method: 'Online', subtotal_amount: 467, discount_amount: 0, total_amount: 467, commission_rate: 14, commission_amount: 65.38, delivery_partner_id: 401, delivery_address_snapshot: '405 Olympia Opaline, Navalur, OMR', coupon_code: null, cancellation_reason: null, created_at: '2026-12-20T08:15:00Z',
        items: [{ id: 6, product_id: 603, name: 'Ghee Roast Masala Dosa', variant: 'Single w/ 3 Chutneys', qty: 2, unit_price: 139, shop_id: 302, commission_rate: 14, commission_amount: 38.92 }, { id: 7, product_id: 604, name: 'Degree Filter Coffee Flask', variant: '500ml', qty: 1, unit_price: 189, shop_id: 302, commission_rate: 14, commission_amount: 26.46 }],
        tracking: [
          { status: 'placed', note: 'Order placed', timestamp: '2026-12-20T08:15:00Z' },
          { status: 'preparing', note: 'Preparing breakfast', timestamp: '2026-12-20T08:20:00Z' },
          { status: 'out_for_delivery', note: 'Picked up by Suresh Kumar', timestamp: '2026-12-20T08:38:00Z' },
        ],
      },
      {
        id: 'ORD-261206', customer_id: 1007, order_type: 'retail', shop_id: 201, status: 'cancelled', payment_status: 'refunded', payment_method: 'Online', subtotal_amount: 1199, discount_amount: 0, total_amount: 1199, commission_rate: 12, commission_amount: 0, delivery_partner_id: null, delivery_address_snapshot: '5 Adyar Gandhi Nagar 1st Main, Chennai', coupon_code: null, cancellation_reason: 'Customer requested size exchange before dispatch', created_at: '2026-12-16T11:30:00Z',
        items: [{ id: 8, product_id: 501, name: 'Linen Relaxed Fit Shirt', variant: 'M / Ivory', qty: 1, unit_price: 1199, shop_id: 201, commission_rate: 12, commission_amount: 0 }],
        tracking: [
          { status: 'placed', note: 'Order placed', timestamp: '2026-12-16T11:30:00Z' },
          { status: 'cancelled', note: 'Cancelled & full refund queued', timestamp: '2026-12-16T12:15:00Z' },
        ],
      },
      {
        id: 'ORD-261207', customer_id: 1001, order_type: 'retail', shop_id: 201, status: 'delivered', payment_status: 'paid', payment_method: 'Online', subtotal_amount: 5198, discount_amount: 200, total_amount: 4998, commission_rate: 12, commission_amount: 599.76, delivery_partner_id: 404, delivery_address_snapshot: '14 Besant Nagar 2nd Ave, Chennai 600090', coupon_code: 'FEST200', cancellation_reason: null, created_at: '2026-12-09T13:10:00Z',
        items: [{ id: 9, product_id: 502, name: 'Banarasi Silk Blend Kurta Set', variant: 'S / Emerald', qty: 1, unit_price: 2599, shop_id: 201, commission_rate: 12, commission_amount: 311.88 }, { id: 10, product_id: 501, name: 'Linen Relaxed Fit Shirt', variant: 'L / Ivory', qty: 2, unit_price: 1199, shop_id: 201, commission_rate: 12, commission_amount: 287.88 }],
        tracking: [
          { status: 'placed', note: 'Order placed', timestamp: '2026-12-09T13:10:00Z' },
          { status: 'delivered', note: 'Delivered safely', timestamp: '2026-12-10T16:40:00Z' },
        ],
      },
      {
        id: 'ORD-261208', customer_id: 1002, order_type: 'retail', shop_id: 202, status: 'pending', payment_status: 'pending', payment_method: 'COD', subtotal_amount: 3599, discount_amount: 0, total_amount: 3599, commission_rate: 8, commission_amount: 287.92, delivery_partner_id: null, delivery_address_snapshot: '88 Anna Nagar East, 3rd Main Rd, Chennai', coupon_code: null, cancellation_reason: null, created_at: '2026-12-20T10:35:00Z',
        items: [{ id: 11, product_id: 503, name: 'Astra ANC Earbuds Pro', variant: 'Pearl White', qty: 1, unit_price: 3599, shop_id: 202, commission_rate: 8, commission_amount: 287.92 }],
        tracking: [{ status: 'placed', note: 'COD order received', timestamp: '2026-12-20T10:35:00Z' }],
      },
    ],

    payments: [
      { id: 'PAY-901', order_id: 'ORD-261201', customer_id: 1001, method: 'Online (PayGlocal)', amount: 3199, status: 'success', gateway_gid: 'gl_pay_98a7f61c2e', reconciled: true, reconciled_at: '2026-12-13T06:00:00Z', created_at: '2026-12-12T10:25:00Z' },
      { id: 'PAY-902', order_id: 'ORD-261202', customer_id: 1002, method: 'Online (PayGlocal)', amount: 929, status: 'success', gateway_gid: 'gl_pay_74d2c90a1b', reconciled: false, reconciled_at: null, created_at: '2026-12-20T09:50:00Z' },
      { id: 'PAY-903', order_id: 'ORD-261203', customer_id: 1003, method: 'Online (PayGlocal)', amount: 2599, status: 'success', gateway_gid: 'gl_pay_31f0b18e9d', reconciled: false, reconciled_at: null, created_at: '2026-12-20T10:10:00Z' },
      { id: 'PAY-904', order_id: 'ORD-261204', customer_id: 1006, method: 'Online (PayGlocal)', amount: 4299, status: 'success', gateway_gid: 'gl_pay_62e5a44d7c', reconciled: true, reconciled_at: '2026-12-15T06:00:00Z', created_at: '2026-12-14T15:00:00Z' },
      { id: 'PAY-905', order_id: 'ORD-261205', customer_id: 1004, method: 'Online (PayGlocal)', amount: 467, status: 'success', gateway_gid: 'gl_pay_19c8e72f0a', reconciled: false, reconciled_at: null, created_at: '2026-12-20T08:15:00Z' },
      { id: 'PAY-906', order_id: 'ORD-261206', customer_id: 1007, method: 'Online (PayGlocal)', amount: 1199, status: 'refunded', gateway_gid: 'gl_pay_55b3d81c4f', reconciled: true, reconciled_at: '2026-12-17T06:00:00Z', created_at: '2026-12-16T11:30:00Z' },
      { id: 'PAY-907', order_id: 'ORD-261207', customer_id: 1001, method: 'Online (PayGlocal)', amount: 4998, status: 'success', gateway_gid: 'gl_pay_40a1f69b8e', reconciled: true, reconciled_at: '2026-12-10T06:00:00Z', created_at: '2026-12-09T13:10:00Z' },
      { id: 'PAY-908', order_id: 'ORD-261208', customer_id: 1002, method: 'COD', amount: 3599, status: 'pending', gateway_gid: null, reconciled: false, reconciled_at: null, created_at: '2026-12-20T10:35:00Z' },
    ],

    refunds: [
      { id: 'REF-301', order_id: 'ORD-261206', payment_id: 'PAY-906', amount: 1199, reason: 'Cancelled before dispatch (size exchange request)', status: 'completed', gateway_refund_id: 'gl_ref_102938', requested_by: 'Customer Support', processed_at: '2026-12-16T16:40:00Z', created_at: '2026-12-16T12:20:00Z' },
      { id: 'REF-302', order_id: 'ORD-261202', payment_id: 'PAY-902', amount: 249, reason: 'Missing side dish reported by customer', status: 'requested', gateway_refund_id: null, requested_by: 'Customer Support', processed_at: null, created_at: '2026-12-20T10:20:00Z' },
    ],

    payouts: [
      { id: 'PO-701', shop_id: 201, period_start: '2026-12-01', period_end: '2026-12-15', gross_amount: 6197, commission_amount: 599.76, refund_deduction: 1199, net_amount: 4398.24, status: 'paid', utr_reference: 'UTR43509122871', paid_at: '2026-12-17T14:00:00Z', created_at: '2026-12-16T09:00:00Z' },
      { id: 'PO-702', shop_id: 202, period_start: '2026-12-01', period_end: '2026-12-15', gross_amount: 7498, commission_amount: 599.84, refund_deduction: 0, net_amount: 6898.16, status: 'approved', utr_reference: null, paid_at: null, created_at: '2026-12-16T09:05:00Z' },
      { id: 'PO-703', shop_id: 301, period_start: '2026-12-01', period_end: '2026-12-15', gross_amount: 14250, commission_amount: 2137.5, refund_deduction: 0, net_amount: 12112.5, status: 'pending', utr_reference: null, paid_at: null, created_at: '2026-12-16T09:10:00Z' },
    ],

    tickets: [
      {
        id: 1, ticket_number: 'TKT-4401', requester_type: 'customer', customer_id: 1002, shop_id: 301, order_id: 'ORD-261202', category: 'Order Issue', subject: 'Request to add extra raita note to biryani order', priority: 'medium', status: 'in_progress', assigned_to: 'Sneha Verma', sla_due_at: '2026-12-20T12:00:00Z', created_at: '2026-12-20T10:02:00Z',
        messages: [
          { id: 1, sender_type: 'customer', sender_name: 'Siddharth Patel', body: 'Hi, can you ask Spice Route Kitchen to include extra mint chutney?', is_internal_note: false, created_at: '2026-12-20T10:02:00Z' },
          { id: 2, sender_type: 'staff', sender_name: 'Sneha Verma', body: 'Called the kitchen line; confirmed they will pack two extra cups.', is_internal_note: true, created_at: '2026-12-20T10:06:00Z' },
          { id: 3, sender_type: 'staff', sender_name: 'Sneha Verma', body: 'We have notified Spice Route Kitchen and your extra chutney is included!', is_internal_note: false, created_at: '2026-12-20T10:07:00Z' },
        ],
      },
      {
        id: 2, ticket_number: 'TKT-4402', requester_type: 'customer', customer_id: 1007, shop_id: 201, order_id: 'ORD-261206', category: 'Refund', subject: 'Confirm refund timeline for cancelled shirt order', priority: 'high', status: 'open', assigned_to: 'Sneha Verma', sla_due_at: '2026-12-20T14:00:00Z', created_at: '2026-12-19T15:30:00Z',
        messages: [
          { id: 4, sender_type: 'customer', sender_name: 'Neha Kulkarni', body: 'I cancelled ORD-261206 on 16 Dec. When will ₹1,199 reflect in my bank account?', is_internal_note: false, created_at: '2026-12-19T15:30:00Z' },
        ],
      },
      {
        id: 3, ticket_number: 'TKT-4403', requester_type: 'seller', customer_id: null, shop_id: 203, order_id: null, category: 'Seller Complaint', subject: 'KYC document uploaded — awaiting approval review', priority: 'low', status: 'waiting', assigned_to: 'Divya Iyer', sla_due_at: '2026-12-21T18:00:00Z', created_at: '2026-12-18T11:20:00Z',
        messages: [
          { id: 5, sender_type: 'vendor', sender_name: 'UrbanStride Footwear', body: 'We uploaded our GST certificate and shop images. Please review for onboarding.', is_internal_note: false, created_at: '2026-12-18T11:20:00Z' },
        ],
      },
    ],

    coupons: [
      { id: 1, code: 'KUIKY300', discount_type: 'flat', discount_value: 300, min_order_amount: 1999, max_discount_amount: 300, usage_limit: 500, used_count: 142, category_id: 20, starts_at: '2026-12-01', ends_at: '2026-12-31', is_active: true },
      { id: 2, code: 'FEAST100', discount_type: 'flat', discount_value: 100, min_order_amount: 499, max_discount_amount: 100, usage_limit: 1000, used_count: 418, category_id: 21, starts_at: '2026-12-01', ends_at: '2027-01-15', is_active: true },
      { id: 3, code: 'FEST200', discount_type: 'percent', discount_value: 15, min_order_amount: 1500, max_discount_amount: 500, usage_limit: 300, used_count: 279, category_id: 19, starts_at: '2026-12-05', ends_at: '2026-12-28', is_active: true },
      { id: 4, code: 'WELCOME50', discount_type: 'flat', discount_value: 50, min_order_amount: 299, max_discount_amount: 50, usage_limit: 2000, used_count: 681, category_id: null, starts_at: '2026-10-01', ends_at: '2026-12-31', is_active: false },
    ],

    campaigns: [
      { id: 1, name: 'Year-End Electronics Blitz', channel: 'whatsapp', segment: 'High-Value', coupon_code: 'KUIKY300', status: 'sent', scheduled_at: '2026-12-10T10:00:00Z', sent_count: 1240, template_body: 'Get ₹300 off Electronics & Gadgets over ₹1,999 with code KUIKY300!' },
      { id: 2, name: 'Weekend Biryani Bonanza', channel: 'in_app', segment: 'Repeat', coupon_code: 'FEAST100', status: 'scheduled', scheduled_at: '2026-12-21T17:00:00Z', sent_count: 0, template_body: 'Craving Biryani? Save ₹100 on your next order with FEAST100.' },
      { id: 3, name: 'Winter Ethnic Edit', channel: 'email', segment: 'All Active', coupon_code: 'FEST200', status: 'draft', scheduled_at: null, sent_count: 0, template_body: 'Save 15% on curated Fashion / Clothing arrivals this season.' },
    ],

    banners: [
      { id: 1, title: 'Year-End Electronics Sale', prize_offer: 'Up to 30% OFF', description: 'Top earbuds, smartwatches, and GaN chargers delivered in 60 mins.', shop_id: 202, start_date: '2026-12-01', end_date: '2026-12-31', is_active: true, accent: '#0f172a' },
      { id: 2, title: 'Authentic Hyderabadi Feasts', prize_offer: 'Flat ₹100 OFF', description: 'Use FEAST100 on Spice Route Kitchen family handis.', shop_id: 301, start_date: '2026-12-05', end_date: '2027-01-15', is_active: true, accent: '#9a3412' },
      { id: 3, title: 'Festive Silk & Linen Edit', prize_offer: 'Extra 15% OFF', description: 'Handpicked styles from Velvet Loom Studio.', shop_id: 201, start_date: '2026-12-08', end_date: '2026-12-28', is_active: true, accent: '#065f46' },
    ],

    notifications: [
      { id: 1, title: 'New restaurant approval pending', body: 'Deccan Royal Biryani submitted onboarding documents.', event_key: 'restaurant.pending', channel: 'in_app', is_read: false, link: '/crm/restaurants/approvals', created_at: '2026-12-20T10:12:00Z' },
      { id: 2, title: 'Low stock alert — Banarasi Kurta (S)', body: 'Stock dropped to 4 units (threshold: 8).', event_key: 'inventory.low_stock', channel: 'in_app', is_read: false, link: '/crm/products/low-stock', created_at: '2026-12-20T09:45:00Z' },
      { id: 3, title: 'Refund request submitted', body: 'Support raised REF-302 (₹249) for ORD-261202.', event_key: 'refund.requested', channel: 'in_app', is_read: false, link: '/crm/finance/refunds', created_at: '2026-12-20T10:20:00Z' },
      { id: 4, title: 'High-priority ticket assigned', body: 'TKT-4402 awaiting refund confirmation update.', event_key: 'ticket.high_priority', channel: 'in_app', is_read: true, link: '/crm/support/2', created_at: '2026-12-19T15:32:00Z' },
    ],

    notificationTemplates: [
      { id: 1, event_key: 'order.placed', channel: 'sms', subject: 'Order Confirmed', body_template: 'Hi {{name}}, your kuiky order {{order_id}} of ₹{{amount}} is confirmed!', is_active: true },
      { id: 2, event_key: 'vendor.approved', channel: 'email', subject: 'Welcome to kuiky Marketplace!', body_template: 'Congratulations {{shop_name}}, your profile is now live on kuiky.', is_active: true },
      { id: 3, event_key: 'refund.completed', channel: 'whatsapp', subject: 'Refund Processed', body_template: 'Your refund of ₹{{amount}} for {{order_id}} has been processed (Ref: {{ref_id}}).', is_active: true },
      { id: 4, event_key: 'inventory.low_stock', channel: 'in_app', subject: 'Low Stock Alert', body_template: '{{product_name}} ({{variant}}) is down to {{stock}} units.', is_active: true },
    ],

    platformSettings: {
      default_retail_commission: 12,
      default_food_commission: 15,
      default_low_stock_threshold: 10,
      support_sla_hours: 4,
      payout_cycle_days: 7,
      auto_reconcile_payglocal: true,
    },

    auditLogs: [
      { id: 1004, actor_name: 'Vikram Rao', role_code: 'restaurant_manager', action: 'restaurant.toggle_delivery', entity_type: 'Profile', entity_id: '302', before_state: { delivers_orders: false }, after_state: { delivers_orders: true }, ip_address: '103.42.88.14', created_at: '2026-12-20T09:15:00Z' },
      { id: 1003, actor_name: 'Rohit Sharma', role_code: 'finance_manager', action: 'payout.mark_paid', entity_type: 'Payout', entity_id: 'PO-701', before_state: { status: 'approved' }, after_state: { status: 'paid', utr_reference: 'UTR43509122871' }, ip_address: '103.42.88.19', created_at: '2026-12-17T14:00:00Z' },
      { id: 1002, actor_name: 'Sneha Verma', role_code: 'customer_support', action: 'customer.block', entity_type: 'Customer', entity_id: '1005', before_state: { is_active: true }, after_state: { is_active: false, blocked_reason: 'Repeated fraudulent COD refusal' }, ip_address: '103.42.88.21', created_at: '2026-12-15T11:45:00Z' },
      { id: 1001, actor_name: 'Arjun Menon', role_code: 'super_admin', action: 'banner.create', entity_type: 'Banner', entity_id: '1', before_state: null, after_state: { title: 'Year-End Electronics Sale', is_active: true }, ip_address: '103.42.88.10', created_at: '2026-12-01T08:00:00Z' },
    ],

    // Time series chart baselines (combined dynamically with live orders in dashboard/reports)
    salesTrend: [
      { label: '09 Dec', retail: 28400, food: 12900, orders: 46 },
      { label: '10 Dec', retail: 32100, food: 14500, orders: 54 },
      { label: '11 Dec', retail: 29800, food: 16200, orders: 58 },
      { label: '12 Dec', retail: 41200, food: 19400, orders: 72 },
      { label: '13 Dec', retail: 48600, food: 22100, orders: 84 },
      { label: '14 Dec', retail: 52300, food: 24800, orders: 91 },
      { label: '15 Dec', retail: 39400, food: 17600, orders: 66 },
      { label: '16 Dec', retail: 43900, food: 18900, orders: 71 },
      { label: '17 Dec', retail: 46200, food: 20500, orders: 76 },
      { label: '18 Dec', retail: 51800, food: 23400, orders: 85 },
      { label: '19 Dec', retail: 59400, food: 27900, orders: 98 },
      { label: '20 Dec', retail: 62100, food: 29200, orders: 104 },
    ],
  };
}
