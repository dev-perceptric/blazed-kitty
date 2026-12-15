import { WELCOME_CODE, WELCOME_PERCENT } from '@/lib/site';

// The popup gives out WELCOME_CODE, so Stripe must have a live promotion code with that name.
// Runs when the server starts. Creates the coupon and code once; does nothing if they already exist.
// Pinned API version so the create calls take the classic `coupon` field.
const API = 'https://api.stripe.com/v1';
const VERSION = '2024-06-20';

async function call<T = unknown>(path: string, form?: URLSearchParams): Promise<T> {
  const res = await fetch(API + path, {
    method: form ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Stripe-Version': VERSION,
    },
    body: form,
    // Never serve a saved answer: the code's state changes from the Stripe dashboard too.
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Stripe ${path} failed: ${data?.error?.message ?? res.status}`);
  return data as T;
}

interface PromoCode {
  id: string;
  code: string;
  active: boolean;
  customer: string | null;
  expires_at: number | null;
  max_redemptions: number | null;
  times_redeemed: number;
  restrictions: Record<string, unknown>;
  coupon: { id: string; valid: boolean; percent_off: number | null; amount_off: number | null; currency: string | null; redeem_by: number | null; applies_to?: unknown };
}

const listActive = async () =>
  (await call<{ data: PromoCode[] }>(`/promotion_codes?code=${encodeURIComponent(WELCOME_CODE)}&active=true&limit=10&expand[]=data.coupon.applies_to`)).data;

/** Makes a fresh welcome code: WELCOME_PERCENT off, once, no limits. The popup only hands it to new club members. */
async function createWelcomeCode() {
  const coupon = await call<{ id: string }>(
    '/coupons',
    new URLSearchParams({ percent_off: String(WELCOME_PERCENT), duration: 'once', name: `Bad Kitty Club ${WELCOME_PERCENT}% off` }),
  );
  return call<PromoCode>('/promotion_codes', new URLSearchParams({ coupon: coupon.id, code: WELCOME_CODE }));
}

export async function ensureWelcomeCode(): Promise<'exists' | 'created' | 'no key'> {
  if (!process.env.STRIPE_SECRET_KEY) return 'no key';
  if ((await listActive()).length) return 'exists';
  await createWelcomeCode();
  return 'created';
}

/** The active welcome codes in Stripe and their settings, so a code that checkout refuses can be explained. */
export async function welcomeCodeDetails() {
  return (await listActive()).map((p) => ({
    id: p.id,
    customer: p.customer,
    expiresAt: p.expires_at,
    maxRedemptions: p.max_redemptions,
    timesRedeemed: p.times_redeemed,
    restrictions: p.restrictions,
    coupon: p.coupon,
  }));
}

/** Turns off every active welcome code and makes a clean one in its place. */
export async function replaceWelcomeCode() {
  const old = await listActive();
  await Promise.all(old.map((p) => call(`/promotion_codes/${p.id}`, new URLSearchParams({ active: 'false' }))));
  const fresh = await createWelcomeCode();
  return { turnedOff: old.map((p) => p.id), created: fresh.id };
}

/**
 * Asks Stripe to put each active welcome code on a test checkout for one $10 item, and reports what Stripe says.
 * The test checkout is never shown to anyone and expires unpaid.
 */
export async function tryWelcomeCode() {
  const codes = await listActive();
  return Promise.all(
    codes.map(async (p) => {
      const form = new URLSearchParams({
        mode: 'payment',
        success_url: 'https://blazedkitty.com/',
        'line_items[0][quantity]': '1',
        'line_items[0][price_data][currency]': 'usd',
        'line_items[0][price_data][unit_amount]': '1000',
        'line_items[0][price_data][product_data][name]': 'Welcome code test',
        'discounts[0][promotion_code]': p.id,
      });
      try {
        const s = await call<{ id: string; amount_total: number }>('/checkout/sessions', form);
        return { id: p.id, works: true, totalCents: s.amount_total };
      } catch (e) {
        return { id: p.id, works: false, stripeSays: (e as Error).message };
      }
    }),
  );
}
