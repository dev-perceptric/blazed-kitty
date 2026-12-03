import { NextResponse } from 'next/server';
import { aeVariant, cjVariant, getProduct, inStock } from '@/lib/products';
import { isOversized, sizeLabel } from '@/lib/sizing';
import { checkAe } from '@/lib/ae-health';
import { cookies } from 'next/headers';
import { HOUR, ID_COOKIE, firstTimeIn, productImage, productUrl, readEmail, sendLifecycleEvent } from '@/lib/lifecycle';

export const runtime = 'nodejs';

interface Line { slug: string; color: string; size: string; qty: number }

// Creates a Stripe Checkout session from the bag. Prices always come from the
// server-side catalog, never from the browser.
export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return NextResponse.json({ error: 'Checkout isn’t connected yet. It turns on once a Stripe key is added.' }, { status: 503 });
  }

  let items: Line[] = [];
  try {
    items = ((await req.json()).items ?? []) as Line[];
  } catch {
    return NextResponse.json({ error: 'The bag could not be read. Refresh and try again.' }, { status: 400 });
  }

  const lines = items
    .map((i) => ({ i, p: getProduct(i.slug) }))
    .filter(({ i, p }) => p && p.sizes.includes(i.size) && p.colors.some((c) => c.name === i.color) && i.qty > 0 && i.qty <= 10)
    // CJ items only sell in the color and size combos CJ actually stocks.
    .filter(({ i, p }) => inStock(p!, i.color, i.size));
  // Pieces taken off the store since they went in the bag.
  const offStore = items.filter((i) => !getProduct(i.slug) || getProduct(i.slug)!.soldOut).map((i) => ({ slug: i.slug, color: i.color, size: i.size }));
  if (offStore.length) {
    return NextResponse.json({ error: 'Something in your bag sold out, so we took it out. Check your bag and try again.', soldOut: offStore }, { status: 409 });
  }
  if (lines.length === 0) return NextResponse.json({ error: 'Your bag is empty.' }, { status: 400 });

  // Ask AliExpress, right now, whether each piece can still be ordered in that color and size.
  const checks = await Promise.all(
    lines.map(async ({ i, p }) => (p!.ae ? { i, p, live: await checkAe(p!.ae.productId, aeVariant(p!, i.color, i.size)!.skuId) } : { i, p, live: 'ok' as const })),
  );
  const soldOut = checks.filter((c) => c.live === 'gone');
  if (soldOut.length) {
    const names = soldOut.map((c) => c.p!.name).join(', ');
    return NextResponse.json(
      { error: `${names} just sold out in that size, so we took it out of your bag. Nothing was charged.`, soldOut: soldOut.map((c) => ({ slug: c.i.slug, color: c.i.color, size: c.i.size })) },
      { status: 409 },
    );
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  const body = new URLSearchParams();
  body.append('mode', 'payment');
  body.append('success_url', `${origin}/order/{CHECKOUT_SESSION_ID}`);
  body.append('allow_promotion_codes', 'true');
  body.append('cancel_url', `${origin}/?order=cancelled`);
  body.append('billing_address_collection', 'auto');
  // Suppliers (AliExpress, CJ) want a phone number for the courier.
  body.append('phone_number_collection[enabled]', 'true');
  ['US', 'CA', 'GB', 'AU', 'NZ', 'IE', 'DE', 'FR', 'NL', 'ES', 'IT', 'SE', 'DK'].forEach((c) =>
    body.append('shipping_address_collection[allowed_countries][]', c),
  );
  lines.forEach(({ i, p }, n) => {
    const shown = i.size === 'One Size' ? '' : sizeLabel(i.size, p!.category, isOversized(p!)).text;
    const variant = [/^(default|as photo)$/i.test(i.color) ? '' : i.color, shown].filter(Boolean).join(' / ') || 'One Size';
    body.append(`line_items[${n}][quantity]`, String(i.qty));
    body.append(`line_items[${n}][price_data][currency]`, 'usd');
    body.append(`line_items[${n}][price_data][unit_amount]`, String(Math.round(p!.price * 100)));
    body.append(`line_items[${n}][price_data][product_data][name]`, `${p!.name} (${variant})`);
    body.append(`line_items[${n}][price_data][product_data][metadata][slug]`, p!.slug);
    body.append(`line_items[${n}][price_data][product_data][metadata][color]`, i.color);
    body.append(`line_items[${n}][price_data][product_data][metadata][size]`, i.size);
    if (p!.printful) {
      body.append(`line_items[${n}][price_data][product_data][metadata][supplier]`, 'printful');
      body.append(`line_items[${n}][price_data][product_data][metadata][printful_product_id]`, String(p!.printful.productId));
    } else if (p!.cj) {
      body.append(`line_items[${n}][price_data][product_data][metadata][supplier]`, 'cj');
      body.append(`line_items[${n}][price_data][product_data][metadata][cj_vid]`, cjVariant(p!, i.color, i.size)!.vid);
    } else if (p!.ae) {
      body.append(`line_items[${n}][price_data][product_data][metadata][supplier]`, 'aliexpress');
      body.append(`line_items[${n}][price_data][product_data][metadata][ae_sku]`, aeVariant(p!, i.color, i.size)!.skuId);
    }
  });

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const data = await res.json();
  if (!res.ok) {
    console.error('Stripe checkout error', data?.error?.message);
    return NextResponse.json({ error: 'Checkout could not start. Try again in a minute.' }, { status: 502 });
  }

  // Club members who leave checkout get up to three reminders from Resend. Stops when they order.
  // At most one reminder series per shopper every 12 hours.
  const email = readEmail(cookies().get(ID_COOKIE)?.value);
  if (email && firstTimeIn(`checkout:${email}`, 12 * HOUR)) {
    const first = lines[0].p!;
    const more = lines.length - 1;
    void sendLifecycleEvent(email, 'checkout.started', {
      cart_url: productUrl(first, 'cart'),
      item_name: more > 0 ? `${first.name} and ${more} more` : first.name,
      item_image: productImage(first),
      cart_total: Math.round(lines.reduce((t, { i, p }) => t + p!.price * i.qty, 0) * 100) / 100,
    });
  }
  return NextResponse.json({ url: data.url });
}
