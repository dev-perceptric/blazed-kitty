// Store details shown on the policy pages and sent to Google Merchant Center.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://blazedkitty.com';
export const STORE_NAME = 'Blazed Kitty';
export const BRAND = 'BlazedKitty';
export const SUPPORT_EMAIL = 'support@blazedkitty.com';
/** The company behind the store, shown on the legal pages. */
export const LEGAL_NAME = 'Perceptric LLC';
export const LEGAL_ADDRESS = '16192 Coastal Highway, Lewes, DE 19958, United States';
/** Last time the legal pages (privacy, terms, payments, withdrawal) changed. */
export const LEGAL_UPDATED = 'December 1, 2026';
export const RETURN_DAYS = 14;
/** Countries checkout ships to (keep in step with app/api/checkout). */
export const SHIP_COUNTRIES = ['US', 'CA', 'GB', 'AU', 'NZ', 'IE', 'DE', 'FR', 'NL', 'ES', 'IT', 'SE', 'DK'];
export const SHIP_COUNTRY_NAMES = [
  'United States', 'Canada', 'United Kingdom', 'Australia', 'New Zealand', 'Ireland', 'Germany', 'France', 'Netherlands', 'Spain', 'Italy', 'Sweden', 'Denmark',
];
/** Typical delivery window across the catalog, in days. */
export const DELIVERY_MIN = 6;
export const DELIVERY_MAX = 17;
/** Google Search Console / Merchant Center site verification code (the content="..." part of the meta tag). */
export const GOOGLE_SITE_VERIFICATION = '';
/** Pinterest website claim (Settings → Claimed accounts → Add HTML tag). */
export const PINTEREST_VERIFICATION = '72a79624a8762650beb7d7002895b697';
/** First-order discount offered in the email pop-up. The code must exist as a Stripe promotion code. */
export const WELCOME_PERCENT = 10;
export const WELCOME_CODE = 'KITTY10';
