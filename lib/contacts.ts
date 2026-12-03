// One customer list in Resend: every buyer, newsletter signup and "notify me" email, with what we know about them.
// Stripe stays the record of orders and money; this copies the useful parts into Resend so emails can be aimed.
//
// Each contact is in the "Blazed Kitty" segment (buyers also in "Blazed Kitty Buyers") and carries:
//   bk_source        how we first got the email (order, newsletter, notify, bag)
//   bk_orders        number of paid orders
//   bk_total_spent   total paid, in USD
//   bk_first_order   date of the first order (YYYY-MM-DD)
//   bk_last_order    date of the latest order (YYYY-MM-DD)
//   bk_country       shipping country of the latest order
//   bk_dept          women / men, from what they bought
//   bk_top_vibe      the vibe they buy most (goth, grunge, y2k...)
//   bk_marketing     yes / no: agreed to marketing emails
//   bk_waiting_on    products they asked to hear about (notify me)
// Contacts who haven't agreed to marketing are saved as unsubscribed, so broadcasts skip them.
import { config, resend, ResendError } from './mailer';
import { ALL_PRODUCTS, type Product } from './products';
import { stripe, type CheckoutSession } from './stripe';

const SEGMENTS = { all: 'Blazed Kitty', buyers: 'Blazed Kitty Buyers' } as const;
const PROPERTIES: [string, 'string' | 'number'][] = [
  ['bk_source', 'string'], ['bk_orders', 'number'], ['bk_total_spent', 'number'], ['bk_first_order', 'string'],
  ['bk_last_order', 'string'], ['bk_country', 'string'], ['bk_dept', 'string'], ['bk_top_vibe', 'string'],
  ['bk_marketing', 'string'], ['bk_waiting_on', 'string'],
];

type Props = Record<string, string | number | null>;
interface Contact { id: string; email: string; first_name?: string | null; unsubscribed?: boolean; properties?: Props }

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Resend allows a few requests a second; space them out so a backfill never trips the limit. */
let last = 0;
async function api<T = any>(path: string, init?: { method?: string; body?: unknown }) {
  const { key } = await config();
  if (!key) throw new Error('Resend is not set up yet. Add a Resend API key under Email settings.');
  const wait = last + 350 - Date.now();
  if (wait > 0) await pause(wait);
  last = Date.now();
  return resend<T>(path, key, init);
}

let ready: Promise<Record<keyof typeof SEGMENTS, string>> | null = null;

/** Makes the segments and contact properties once per server start. Safe to run again. */
function setup() {
  ready ??= (async () => {
    const have = await api<{ data: { key: string }[] }>('/contact-properties').then((r) => new Set(r.data.map((p) => p.key))).catch(() => new Set<string>());
    for (const [key, type] of PROPERTIES) {
      if (!have.has(key)) await api('/contact-properties', { method: 'POST', body: { key, type } }).catch((e) => console.warn('contacts: property', key, e.message));
    }
    const list = await api<{ data: { id: string; name: string }[] }>('/segments');
    const ids = {} as Record<keyof typeof SEGMENTS, string>;
    for (const [k, name] of Object.entries(SEGMENTS) as [keyof typeof SEGMENTS, string][]) {
      ids[k] = list.data.find((s) => s.name === name)?.id ?? (await api<{ id: string }>('/segments', { method: 'POST', body: { name } })).id;
    }
    return ids;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

async function getContact(email: string): Promise<Contact | null> {
  try {
    return await api<Contact>(`/contacts/${encodeURIComponent(email)}`);
  } catch (e) {
    if (e instanceof ResendError && e.status === 404) return null;
    throw e;
  }
}

/**
 * Adds or updates one contact. `marketing` true = they agreed (subscribe them); false = save as unsubscribed
 * unless they already agreed some other way; undefined = leave their choice alone.
 */
export async function upsertContact(c: {
  email: string; firstName?: string; lastName?: string; props: Props; marketing?: boolean; buyer?: boolean;
}) {
  const email = c.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  const seg = await setup();
  const found = await getContact(email);
  const props: Props = { ...c.props };
  let id: string;
  if (!found) {
    props.bk_marketing = c.marketing ? 'yes' : 'no';
    const made = await api<{ id: string }>('/contacts', {
      method: 'POST',
      body: { email, first_name: c.firstName, last_name: c.lastName, unsubscribed: !c.marketing, properties: props },
    });
    id = made.id;
  } else {
    id = found.id;
    // Never unsubscribe someone who agreed elsewhere, and never keep the source from the first time we met them.
    const agreed = found.properties?.bk_marketing === 'yes';
    if (found.properties?.bk_source) delete props.bk_source;
    const body: Record<string, unknown> = { properties: props };
    if (c.firstName && !found.first_name) body.first_name = c.firstName;
    if (c.lastName) body.last_name = c.lastName;
    if (c.marketing === true && !agreed) { body.unsubscribed = false; props.bk_marketing = 'yes'; }
    await api(`/contacts/${encodeURIComponent(email)}`, { method: 'PATCH', body });
  }
  for (const s of c.buyer ? [seg.all, seg.buyers] : [seg.all]) {
    await api(`/contacts/${id}/segments/${s}`, { method: 'POST' }).catch(() => undefined); // already in it
  }
  return id;
}

// ---------- buyers, from Stripe ----------

type Session = CheckoutSession & {
  created: number;
  amount_total?: number | null;
  consent?: { promotions?: string | null } | null;
  line_items?: { data: { description?: string; quantity?: number | null }[] };
};

const productFor = (description: string): Product | undefined =>
  ALL_PRODUCTS.find((p) => description.startsWith(`${p.name} (`) || description === p.name);
const day = (unix: number) => new Date(unix * 1000).toISOString().slice(0, 10);
const most = (xs: string[]) => {
  const n = new Map<string, number>();
  for (const x of xs) if (x) n.set(x, (n.get(x) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};

/** Every paid order for one email, newest first. */
async function ordersFor(email: string) {
  const q = new URLSearchParams({ limit: '100', status: 'complete' });
  q.append('customer_details[email]', email);
  q.append('expand[]', 'data.line_items');
  const r = await stripe<{ data: Session[] }>(`/checkout/sessions?${q}`);
  return r.data.filter((s) => s.payment_status === 'paid' || s.payment_status === 'no_payment_required');
}

/** Copies one buyer into Resend with their order totals. Called after each paid order. */
export async function syncBuyer(email: string) {
  const orders = await ordersFor(email.trim().toLowerCase());
  if (!orders.length) return null;
  const latest = orders[0];
  const products = orders.flatMap((s) => (s.line_items?.data ?? []).map((li) => productFor(li.description ?? ''))).filter(Boolean) as Product[];
  const ship = latest.collected_information?.shipping_details ?? latest.shipping_details;
  const name = (latest.customer_details?.name ?? ship?.name ?? '').trim().split(/\s+/);
  const depts = products.flatMap((p) => p.depts);
  return upsertContact({
    email,
    firstName: name[0] || undefined,
    lastName: name.slice(1).join(' ') || undefined,
    buyer: true,
    // Stripe's "send me offers" box at checkout. Older orders have no box, so their choice is left alone.
    marketing: orders.some((s) => s.consent?.promotions === 'opt_in') ? true : undefined,
    props: {
      bk_source: 'order',
      bk_orders: orders.length,
      bk_total_spent: Math.round(orders.reduce((t, s) => t + (s.amount_total ?? 0), 0)) / 100,
      bk_first_order: day(orders[orders.length - 1].created),
      bk_last_order: day(latest.created),
      bk_country: ship?.address?.country ?? latest.customer_details?.address?.country ?? null,
      bk_dept: depts.includes('women') && depts.includes('men') ? 'both' : depts.includes('men') ? 'men' : depts.length ? 'women' : null,
      bk_top_vibe: most(products.flatMap((p) => p.attrs?.vibes ?? (p.attrs?.vibe ? [p.attrs.vibe] : []))),
    },
  });
}

/** Copies every past buyer into Resend. Returns how many emails were synced. */
export async function backfillBuyers() {
  const emails = new Set<string>();
  let after = '';
  for (;;) {
    const q = new URLSearchParams({ limit: '100', status: 'complete' });
    if (after) q.set('starting_after', after);
    const page = await stripe<{ data: Session[]; has_more: boolean }>(`/checkout/sessions?${q}`);
    for (const s of page.data) if (s.customer_details?.email && s.payment_status !== 'unpaid') emails.add(s.customer_details.email.toLowerCase());
    if (!page.has_more || !page.data.length) break;
    after = page.data[page.data.length - 1].id;
  }
  let done = 0;
  const failed: string[] = [];
  for (const e of emails) {
    try {
      await syncBuyer(e);
      done++;
    } catch (err) {
      failed.push((err as Error).message);
    }
  }
  return { buyers: emails.size, synced: done, failed: failed.slice(0, 5) };
}

/** True when this email already agreed to marketing and is still subscribed. Null when Resend can't be reached. */
export async function isSubscribed(email: string): Promise<boolean | null> {
  try {
    const found = await getContact(email.trim().toLowerCase());
    return !!found && !found.unsubscribed && found.properties?.bk_marketing === 'yes';
  } catch {
    return null;
  }
}

/** Newsletter signup: they asked for emails, so they're subscribed. */
export function addSubscriber(email: string, source: 'newsletter' | 'bag' = 'newsletter') {
  return upsertContact({ email, marketing: true, props: { bk_source: source } });
}

/** "Notify me when it's back": remembered on the contact; not a marketing opt-in by itself. */
export async function addWaiting(email: string, slug: string) {
  const found = await getContact(email.trim().toLowerCase()).catch(() => null);
  const list = new Set(String(found?.properties?.bk_waiting_on ?? '').split(',').filter(Boolean));
  list.add(slug);
  return upsertContact({ email, props: { bk_source: 'notify', bk_waiting_on: [...list].join(',').slice(0, 500) } });
}
