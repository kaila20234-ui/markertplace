// Real courier API integration (fetching live status, not just a tracking link) needs a
// specific courier's API credentials and account — something only the platform operator
// can set up with a real courier relationship. Until then, this generates the correct
// public tracking page link for major Nigerian couriers so buyers can still track their
// package with one click, using only the tracking number the seller already has.
const COURIER_TRACKING_URL_PATTERNS: Record<string, (trackingNumber: string) => string> = {
  "GIG Logistics": (n) => `https://giglogistics.com/track?waybill=${encodeURIComponent(n)}`,
  "DHL": (n) => `https://www.dhl.com/ng-en/home/tracking.html?tracking-id=${encodeURIComponent(n)}`,
  "Speedaf": (n) => `https://speedaf.com/track?number=${encodeURIComponent(n)}`,
  "NIPOST": (n) => `https://nipost.gov.ng/track?id=${encodeURIComponent(n)}`
};

export const KNOWN_COURIERS = Object.keys(COURIER_TRACKING_URL_PATTERNS);

export function buildTrackingUrl(courierName: string, trackingNumber: string): string | null {
  const pattern = COURIER_TRACKING_URL_PATTERNS[courierName];
  return pattern ? pattern(trackingNumber) : null;
}
