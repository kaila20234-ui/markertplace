import { cache } from "react";
import { getPlatformSettings } from "@/lib/settings";

export { formatMoney } from "@/lib/format-money";

// Wrapped in React's cache() so multiple components in the same server render
// share one settings fetch instead of hitting the database repeatedly.
export const getCurrencyCode = cache(async () => {
  const settings = await getPlatformSettings();
  return settings.currencyCode;
});
