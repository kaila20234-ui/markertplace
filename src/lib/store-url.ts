export function storeUrl(seller: { id: string; customHandle?: string | null }) {
  return `/store/${seller.customHandle || seller.id}`;
}
