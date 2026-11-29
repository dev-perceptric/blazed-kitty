// Order numbers and the Track Order lookup. An order number is "BK-" plus the end of the Stripe Checkout session ID.
import { stripe, type CheckoutSession } from './stripe';
import { ae } from './aliexpress';
import { ALL_PRODUCTS } from './products';

export const orderNumber = (sessionId: string) => `BK-${sessionId.replace(/^cs_(live|test)_/, '').slice(-8).toUpperCase()}`;

export interface OrderStatus {
  number: string;
  placed: string;
  paid: boolean;
  sentToWarehouse: boolean;
  tracking: { number: string; carrier?: string; url: string }[];
}

interface PaymentIntent { metadata?: Record<string, string> }

/** Best effort: tracking numbers for an AliExpress order. Returns [] until the parcel ships or if the lookup fails. */
async function aeTracking(aeOrderId: string) {
  try {
    const data = await ae('aliexpress.ds.order.tracking.get', { ae_order_id: aeOrderId, language: 'en_US' });
    const text = JSON.stringify(data);
    const numbers = new Set<string>();
    for (const m of text.matchAll(/"(?:mail_no|tracking_number|logistics_no)"\s*:\s*"([A-Z0-9]{8,30})"/gi)) numbers.add(m[1]);
    const carrier = /"(?:carrier_name|logistics_company|service_name)"\s*:\s*"([^"]{2,60})"/i.exec(text)?.[1];
    return [...numbers].map((n) => ({ number: n, carrier, url: `https://parcelsapp.com/en/tracking/${n}` }));
  } catch {
    return [];
  }
}

/** Finds an order by email and order number. Null when nothing matches. */
export async function findOrder(email: string, number: string): Promise<OrderStatus | null> {
  const want = number.trim().toUpperCase().replace(/^#/, '');
  const list = await stripe<{ data: (CheckoutSession & { created: number; payment_intent?: string | null; payment_status?: string })[] }>(
    `/checkout/sessions?limit=30&customer_details[email]=${encodeURIComponent(email.trim().toLowerCase())}`,
  );
  const session = list.data.find((s) => orderNumber(s.id) === want || orderNumber(s.id) === `BK-${want}`);
  if (!session) return null;
  const pi = session.payment_intent ? await stripe<PaymentIntent>(`/payment_intents/${session.payment_intent}`) : null;
  const meta = pi?.metadata ?? {};
  const aeIds = (meta.aliexpress_orders ?? '').split(':')[1]?.split(',').filter(Boolean) ?? [];
  const tracking = (await Promise.all(aeIds.map(aeTracking))).flat();
  if (meta.tracking_number) {
    tracking.unshift({ number: meta.tracking_number, carrier: meta.tracking_carrier || undefined, url: `https://parcelsapp.com/en/tracking/${encodeURIComponent(meta.tracking_number)}` });
  }
  return {
    number: orderNumber(session.id),
    placed: new Date(session.created * 1000).toISOString(),
    paid: session.payment_status === 'paid',
    sentToWarehouse: !!(meta.aliexpress_orders || meta.cj_orders || meta.printful_order_id || meta.manual_order),
    tracking,
  };
}

// ---------- /admin/orders ----------

export interface AdminOrder {
  sessionId: string;
  number: string;
  placed: string;
  name: string;
  email: string;
  phone?: string;
  address: string[];
  total: number;
  items: { text: string; image?: string }[];
  /** sent = every supplier has it; failed = the last try failed; waiting = paid but not sent yet. */
  status: 'sent' | 'failed' | 'waiting';
  error?: string;
  failedAt?: string;
  suppliers: string[];
  manualOrder?: string;
  tracking?: string;
  carrier?: string;
  /** When each customer email was sent, by kind ('on-its-way', 'tracking'). */
  emailsSent: Record<string, string>;
}

type ListedSession = Omit<CheckoutSession, 'payment_intent'> & {
  created: number;
  amount_total?: number | null;
  payment_intent?: { id: string; metadata?: Record<string, string> } | string | null;
  line_items?: { data: { description?: string; quantity?: number | null }[] };
};

/** The product photo for a Stripe line item, matched by name ("Name (Color / Size)"). */
function photoFor(description: string) {
  const p = ALL_PRODUCTS.find((x) => description.startsWith(`${x.name} (`) || description === x.name);
  return p?.photos?.[0]?.src;
}

function toAdminOrder(s: ListedSession): AdminOrder {
  const meta = (typeof s.payment_intent === 'object' && s.payment_intent?.metadata) || {};
  const suppliers = [
    meta.aliexpress_orders && `AliExpress ${meta.aliexpress_orders.split(':')[1] || meta.aliexpress_orders}`,
    meta.cj_orders && `CJ ${meta.cj_orders}`,
    meta.printful_order_id && `Printful ${meta.printful_order_id}`,
    meta.manual_order && `By hand: ${meta.manual_order}`,
  ].filter(Boolean) as string[];
  const status: AdminOrder['status'] = meta.manual_order ? 'sent' : meta.fulfil_error ? 'failed' : suppliers.length ? 'sent' : 'waiting';
  const ship = s.collected_information?.shipping_details ?? s.shipping_details;
  const a = ship?.address;
  const address = a
    ? [ship?.name ?? '', a.line1 ?? '', a.line2 ?? '', [a.city, a.state, a.postal_code].filter(Boolean).join(' '), a.country ?? ''].filter(Boolean)
    : [];
  const emailsSent: Record<string, string> = {};
  for (const [k, v] of Object.entries(meta)) if (k.startsWith('email_') && v) emailsSent[k.slice(6).replace(/_/g, '-')] = v;
  return {
    sessionId: s.id,
    number: orderNumber(s.id),
    placed: new Date(s.created * 1000).toISOString(),
    name: s.customer_details?.name ?? '',
    email: s.customer_details?.email ?? '',
    phone: s.customer_details?.phone ?? undefined,
    address,
    total: (s.amount_total ?? 0) / 100,
    items: (s.line_items?.data ?? []).map((li) => ({ text: `${li.quantity ?? 1} × ${li.description ?? ''}`, image: photoFor(li.description ?? '') })),
    status,
    error: (!meta.manual_order && meta.fulfil_error) || undefined,
    failedAt: meta.fulfil_failed_at || undefined,
    suppliers,
    manualOrder: meta.manual_order || undefined,
    tracking: meta.tracking_number || undefined,
    carrier: meta.tracking_carrier || undefined,
    emailsSent,
  };
}

/** The latest paid orders, newest first, with whether each one reached its suppliers. */
export async function listOrders(limit = 30): Promise<AdminOrder[]> {
  const q = new URLSearchParams({ limit: String(Math.min(100, limit)), status: 'complete' });
  q.append('expand[]', 'data.payment_intent');
  q.append('expand[]', 'data.line_items');
  const list = await stripe<{ data: ListedSession[] }>(`/checkout/sessions?${q}`);
  return list.data.map(toAdminOrder);
}

/** One order, the same shape as listOrders. */
export async function getAdminOrder(sessionId: string): Promise<AdminOrder> {
  const q = new URLSearchParams();
  q.append('expand[]', 'payment_intent');
  q.append('expand[]', 'line_items');
  const s = await stripe<ListedSession>(`/checkout/sessions/${encodeURIComponent(sessionId)}?${q}`);
  return toAdminOrder(s);
}
