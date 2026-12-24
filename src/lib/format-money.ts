export function formatMoney(kobo: number, currencyCode: string = "NGN") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currencyCode,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0
  }).format(kobo / 100);
}
