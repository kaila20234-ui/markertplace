export type StorefrontFeatures = {
  customBanner: boolean;
  accentColor: boolean;
  storySection: boolean;
  customHandle: boolean;
  videoBanner: boolean;
  pinnedProducts: boolean;
  collections: boolean;
  announcementBanner: boolean;
  analytics: boolean;
  promoCodes: boolean;
  customDomain: boolean;
};

const TIER_FEATURES: Record<string, StorefrontFeatures> = {
  Free: {
    customBanner: false,
    accentColor: false,
    storySection: false,
    customHandle: false,
    videoBanner: false,
    pinnedProducts: false,
    collections: false,
    announcementBanner: false,
    analytics: false,
    promoCodes: false,
    customDomain: false
  },
  Basic: {
    customBanner: true,
    accentColor: true,
    storySection: true,
    customHandle: false,
    videoBanner: false,
    pinnedProducts: false,
    collections: false,
    announcementBanner: false,
    analytics: false,
    promoCodes: false,
    customDomain: false
  },
  Pro: {
    customBanner: true,
    accentColor: true,
    storySection: true,
    customHandle: true,
    videoBanner: true,
    pinnedProducts: true,
    collections: true,
    announcementBanner: true,
    analytics: false,
    promoCodes: false,
    customDomain: false
  },
  Premium: {
    customBanner: true,
    accentColor: true,
    storySection: true,
    customHandle: true,
    videoBanner: true,
    pinnedProducts: true,
    collections: true,
    announcementBanner: true,
    analytics: true,
    promoCodes: true,
    customDomain: true
  }
};

// Follow/notify, milestone badges, and response-time badges are intentionally NOT
// gated here — they're trust signals for buyers and stay free on every tier.
export function getStorefrontFeatures(planName: string | undefined): StorefrontFeatures {
  return TIER_FEATURES[planName ?? "Free"] ?? TIER_FEATURES.Free;
}
