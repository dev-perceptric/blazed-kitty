// Runs every hour on the server and emails the owner (lib/alerts.ts) when an order needs a person:
// - the AliExpress sign-in is gone or will run out within a day, so new orders would fail
// - a paid order could not be sent to its supplier, or was never sent
// - an AliExpress order was placed but is still waiting for payment, or was cancelled
import { alertOwner } from './alerts';
import { aeOrderStatus, connectionStatus, keepAliExpressAlive } from './aliexpress';
import { listOrders, type AdminOrder } from './orders';

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;
const HALF_DAY_MS = 43_200_000;
const SIGN_IN_WARNING_MS = DAY_MS;
const NOT_SENT_AFTER_MS = 1_800_000;
const UNPAID_AFTER_MS = HOUR_MS;
const RECENT_MS = 604_800_000;
const ORDERS_TO_CHECK = 50;
const CENTS_DIGITS = 2;
const AE_PREFIX = 'AliExpress ';
const RECONNECT = 'To fix it, open https://blazedkitty.com/api/aliexpress/connect?key=YOUR_ADMIN_TOKEN while logged in to the store’s AliExpress account, and approve.';
// AliExpress order statuses that mean the parcel will not ship without help.
const UNPAID = new Set(['PLACE_ORDER_SUCCESS', 'WAIT_BUYER_PAY']);
// Accepts any status naming a cancel, close, risk check, freeze or dispute: "IN_CANCEL" and "RISK_CONTROL" match,
// "WAIT_SELLER_SEND_GOODS" does not. https://regex101.com/?regex=CANCEL%7CCLOSE%7CRISK%7CFROZEN%7CISSUE&flags=i&testString=IN_CANCEL
const STUCK = /CANCEL|CLOSE|RISK|FROZEN|ISSUE/i;
// Accepts an AliExpress order ID, digits only: "3048123456789" matches, "3048-12" does not.
// https://regex101.com/?regex=%5E%5Cd%2B%24&testString=3048123456789
const AE_ORDER_ID = /^\d+$/;

/** Renews the AliExpress sign-in when needed and warns before it runs out. */
export async function watchSignIn() {
  try {
    await keepAliExpressAlive();
  } catch (e) {
    await alertOwner('ae-renew', 'AliExpress sign-in could not be renewed', [
      `The store could not renew its AliExpress sign-in: ${(e as Error).message}`,
      'AliExpress orders will fail until the store is signed in again.',
      RECONNECT,
    ]);
  }
  const s = await connectionStatus();
  if (!s.connected) {
    await alertOwner('ae-signed-out', 'AliExpress is not connected', ['The store is not signed in to AliExpress, so AliExpress orders will fail.', RECONNECT]);
    return;
  }
  // The access part lasts a day and renews itself, so it is always under a day away. What runs out for good is
  // the renewal window, fixed by AliExpress when the store signs in (about two days).
  const left = Date.parse(s.refreshExpires) - Date.now();
  if (left < SIGN_IN_WARNING_MS) {
    const when = new Date(Date.now() + Math.max(0, left)).toUTCString();
    await alertOwner('ae-expiring', 'AliExpress sign-in runs out soon', [
      `The store’s AliExpress sign-in can no longer be renewed ${left > 0 ? `after ${when}` : 'from now on'}. About a day later AliExpress orders start to fail.`,
      RECONNECT,
    ]);
  }
}

const describe = (o: AdminOrder) => `${o.number} for ${o.name || o.email} ($${o.total.toFixed(CENTS_DIGITS)}): ${o.items.map((i) => i.text).join(', ')}`;

/** Paid orders that failed, were never sent, or sit unpaid or cancelled at AliExpress. */
export async function watchOrders() {
  const now = Date.now();
  const orders = (await listOrders(ORDERS_TO_CHECK)).filter((o) => now - Date.parse(o.placed) < RECENT_MS && !o.manualOrder);
  // One order and one AliExpress lookup at a time, so the hourly check never crowds out real orders.
  for (const o of orders) {
    const age = now - Date.parse(o.placed);
    if (o.status === 'failed') {
      await alertOwner(`order-failed:${o.sessionId}`, `Order ${o.number} did not reach the supplier`, [
        describe(o),
        `Reason: ${o.error ?? 'unknown'}`,
        'Stripe retries for up to 3 days. Fix the cause, then press Retry on https://blazedkitty.com/admin/orders, or order it by hand there.',
      ], HALF_DAY_MS);
    } else if (o.status === 'waiting' && age > NOT_SENT_AFTER_MS) {
      await alertOwner(`order-waiting:${o.sessionId}`, `Order ${o.number} was paid but never sent`, [
        describe(o),
        'Stripe may not be calling the store’s webhook. Check Stripe > Developers > Webhooks, then press Retry on https://blazedkitty.com/admin/orders.',
      ], HALF_DAY_MS);
    }
    const aeIds = o.suppliers.filter((s) => s.startsWith(AE_PREFIX)).flatMap((s) => s.slice(AE_PREFIX.length).split(',')).filter((id) => AE_ORDER_ID.test(id));
    if (age < UNPAID_AFTER_MS) continue;
    for (const id of aeIds) {
      const status = await aeOrderStatus(id).catch(() => 'UNKNOWN');
      if (UNPAID.has(status)) {
        await alertOwner(`ae-unpaid:${id}`, `AliExpress order ${id} is waiting for payment`, [
          describe(o),
          `AliExpress order ${id} was placed but not paid, so it will not ship. Pay it in AliExpress (My Orders > Awaiting payment) and check the card saved for automatic payment.`,
        ], HALF_DAY_MS);
      } else if (STUCK.test(status)) {
        await alertOwner(`ae-stuck:${id}:${status}`, `AliExpress order ${id} needs a look (${status})`, [
          describe(o),
          `AliExpress shows this order as ${status}. Open it in AliExpress to see why, then reorder or refund the customer.`,
        ], DAY_MS);
      }
    }
  }
}
