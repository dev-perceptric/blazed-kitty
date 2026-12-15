import { NextResponse } from 'next/server';
import { alertOwner } from '@/lib/alerts';
import { fulfil } from '@/lib/fulfil';
import { isSubscribed, syncBuyer } from '@/lib/contacts';
import { HOUR, firstTimeIn, sendLifecycleEvent } from '@/lib/lifecycle';
import { orderNumber } from '@/lib/orders';
import { verifyStripeSignature, type CheckoutSession } from '@/lib/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Stripe calls this after checkout. Paid sessions become Printful and CJ orders.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'Webhook not configured' }, { status: 503 });

  const payload = await req.text();
  if (!verifyStripeSignature(payload, req.headers.get('stripe-signature'), secret)) {
    return NextResponse.json({ error: 'Bad signature' }, { status: 400 });
  }

  let event: { id: string; type: string; data: { object: CheckoutSession } };
  try {
    event = JSON.parse(payload);
  } catch {
    return NextResponse.json({ error: 'Bad payload' }, { status: 400 });
  }

  const handled = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
  if (!handled.includes(event.type)) return NextResponse.json({ received: true, ignored: event.type });

  const session = event.data.object;
  // Bank-transfer style payments finish later and come back as async_payment_succeeded.
  if (session.payment_status !== 'paid' && session.payment_status !== 'no_payment_required') {
    return NextResponse.json({ received: true, waiting: session.payment_status });
  }

  // Copy the buyer into the Resend customer list. Never blocks or fails the order.
  const email = session.customer_details?.email;
  if (email) {
    syncBuyer(email)
      .catch((e) => {
        if (!/not set up/i.test(e.message)) console.warn('contacts: could not sync buyer', e.message);
      })
      // Then tell Resend about the order: it ends the welcome and checkout reminders and starts the
      // post-purchase emails. Stripe retries webhooks, so each order is sent once.
      .then(async () => {
        if (!firstTimeIn(`order:${session.id}`, 7 * 24 * HOUR)) return;
        const total = (session as { amount_total?: number | null }).amount_total;
        await sendLifecycleEvent(email, 'order.placed', {
          order_number: orderNumber(session.id),
          order_total: Math.round(total ?? 0) / 100,
          // Only buyers who agreed to marketing get the fit check, cross-sell and win-back emails.
          marketing: (await isSubscribed(email)) === true,
        });
      });
  }

  try {
    const result = await fulfil(session.id);
    console.log(`stripe-webhook: ${event.type} ${session.id}`, result);
    return NextResponse.json({ received: true, ...result });
  } catch (e) {
    // A 500 makes Stripe retry for up to 3 days, so a fix to the catalog or a Printful outage heals itself.
    console.error(`stripe-webhook: failed for ${session.id}`, e);
    // Tell the owner right away. Stripe retries, so the same order alerts at most twice a day.
    void alertOwner(`order-failed:${session.id}`, `Order ${orderNumber(session.id)} did not reach the supplier`, [
      `A paid order (${session.customer_details?.email ?? 'no email'}) could not be sent to its supplier.`,
      `Reason: ${(e as Error)?.message ?? String(e)}`,
      'Stripe retries for up to 3 days. Fix the cause, then press Retry on https://blazedkitty.com/admin/orders, or order it by hand there.',
    ], 12 * HOUR);
    // The reason shows in Stripe > Webhooks > event deliveries, so a failed order can be fixed without the server log.
    return NextResponse.json({ error: 'Could not send the order to a supplier', reason: (e as Error)?.message ?? String(e) }, { status: 500 });
  }
}
