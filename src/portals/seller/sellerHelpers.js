export function isElectronicProduct(p) {
  return p?.category === 'Products' && String(p?.subcategory || '').toLowerCase().includes('electronic');
}

/**
 * Matches the logged-in Seller auth user to the exact Django Profile record.
 * Prevents the classic user.id !== profile.id mismatch (e.g., seller1 has user.id=2, shop_owner=2, profile.id=1).
 */
export function resolveSellerProfile(sellerUser, sellers = []) {
  if (!sellers.length) return null;
  const email = String(sellerUser?.email || '').trim().toLowerCase();
  const phone = String(sellerUser?.phone || '').replace(/\D/g, '');
  const uid = sellerUser?.id;

  return (
    (email && sellers.find((s) => String(s.email || '').trim().toLowerCase() === email)) ||
    (phone && sellers.find((s) => String(s.phone || '').replace(/\D/g, '') === phone)) ||
    (uid != null && sellers.find((s) => s.shopOwner === uid)) ||
    sellers.find((s) => s.id === sellerUser?.sellerId && s.category === 'Products') ||
    sellers.find((s) => s.category === 'Products') ||
    sellers[0]
  );
}
