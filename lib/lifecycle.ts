// Lifecycle events for Resend Automations: welcome series, browse and checkout reminders, post-purchase.
// The emails and their timing live in Resend. This file only tells Resend what happened.
//
// Rules this follows:
// - Fire and forget. An event never slows down or breaks a page, a signup or an order.
// - Server only. The Resend key is the one saved under Email settings (lib/mailer.ts).
// - Reminders only go to people who joined the Bad Kitty Club. We only know who is browsing
//   after they sign up, through a signed cookie, so nobody can point emails at someone else.
// - Frequency caps, so one shopper never gets a pile of reminder emails.
import crypto from 'node:crypto';
import { config } from './mailer';
import { SITE_URL } from './site';
import type { Product } from './products';

export type LifecycleEvent = 'newsletter.subscribed' | 'product.viewed' | 'checkout.started' | 'order.placed';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Tells Resend that something happened. Returns false (and logs) on any problem; never throws. */
export async function sendLifecycleEvent(email: string, event: LifecycleEvent, payload: Record<string, string | number | boolean> = {}) {
  if (process.env.LIFECYCLE_EVENTS === 'off') return false;
  const to = email.trim().toLowerCase();
  if (!EMAIL_RE.test(to)) return false;
  try {
    const { key } = await config();
    if (!key) return false;
    const res = await fetch('https://api.resend.com/events/send', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ event, email: to, payload }),
      cache: 'no-store',
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) console.warn(`lifecycle: ${event} rejected (${res.status})`, (await res.text().catch(() => '')).slice(0, 200));
    return res.ok;
  } catch (e) {
    console.warn(`lifecycle: ${event} failed`, (e as Error).message);
    return false;
  }
}

// ---------- who is browsing ----------

/** httpOnly cookie holding the signed email of a club member. */
export const ID_COOKIE = 'bk_id';
/** Readable flag so the browser only pings /api/lifecycle/view for known shoppers. Holds no personal data. */
export const KNOWN_COOKIE = 'bk_known';
const MAX_AGE = 60 * 60 * 24 * 180; // 180 days

const secret = () => process.env.LIFECYCLE_SECRET || process.env.ADMIN_TOKEN || '';
const mac = (s: string) => crypto.createHmac('sha256', secret()).update(`bk-id:${s}`).digest('base64url').slice(0, 32);

/** Signed cookie value for an email, or null when no secret is set (then browse and checkout reminders stay off). */
export function signEmail(email: string) {
  if (secret().length < 16) return null;
  const body = Buffer.from(email.trim().toLowerCase()).toString('base64url');
  return `${body}.${mac(body)}`;
}

/** The email in a signed cookie value, or null if it is missing or was changed. */
export function readEmail(value: string | undefined | null) {
  if (!value || secret().length < 16) return null;
  const [body, sig] = value.split('.');
  if (!body || !sig) return null;
  const want = Buffer.from(mac(body));
  const got = Buffer.from(sig);
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return null;
  const email = Buffer.from(body, 'base64url').toString('utf8');
  return EMAIL_RE.test(email) ? email : null;
}

/** Cookie options for remembering a club member after signup. */
export function idCookies(email: string) {
  const value = signEmail(email);
  if (!value) return [];
  const base = { path: '/', sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', maxAge: MAX_AGE };
  return [
    { name: ID_COOKIE, value, httpOnly: true, ...base },
    { name: KNOWN_COOKIE, value: '1', httpOnly: false, ...base },
  ];
}

// ---------- frequency caps ----------

const seen = new Map<string, number>();

/** True the first time `key` is seen within `ms`. In memory: fine for one server, resets on restart. */
export function firstTimeIn(key: string, ms: number) {
  const now = Date.now();
  if (seen.size > 20_000) for (const [k, until] of seen) if (until < now) seen.delete(k);
  const until = seen.get(key);
  if (until && until > now) return false;
  seen.set(key, now + ms);
  return true;
}

export const HOUR = 60 * 60 * 1000;

// ---------- payload helpers ----------

const utm = (campaign: string) => `utm_source=resend&utm_medium=email&utm_campaign=${campaign}`;
const absolute = (src: string) => (/^https?:\/\//.test(src) ? src : `${SITE_URL}${src.startsWith('/') ? '' : '/'}${src}`);

export function productUrl(p: Product, campaign: string) {
  return `${SITE_URL}/product/${p.slug}?${utm(campaign)}`;
}

export function productImage(p: Product) {
  const src = p.photos?.[0]?.src;
  return src ? absolute(src) : `${SITE_URL}/icon.png`;
}

export const money = (usd: number) => `$${usd.toFixed(2)}`;
