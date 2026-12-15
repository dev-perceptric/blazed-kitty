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
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Stripe ${path} failed: ${data?.error?.message ?? res.status}`);
  return data as T;
}

export async function ensureWelcomeCode(): Promise<'exists' | 'created' | 'no key'> {
  if (!process.env.STRIPE_SECRET_KEY) return 'no key';
  const found = await call<{ data: unknown[] }>(`/promotion_codes?code=${encodeURIComponent(WELCOME_CODE)}&active=true&limit=1`);
  if (found.data.length) return 'exists';

  const coupon = await call<{ id: string }>(
    '/coupons',
    new URLSearchParams({ percent_off: String(WELCOME_PERCENT), duration: 'once', name: `Bad Kitty Club ${WELCOME_PERCENT}% off` }),
  );
  await call(
    '/promotion_codes',
    new URLSearchParams({ coupon: coupon.id, code: WELCOME_CODE, 'restrictions[first_time_transaction]': 'true' }),
  );
  return 'created';
}
