import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getProduct } from '@/lib/products';
import { HOUR, ID_COOKIE, firstTimeIn, money, productImage, productUrl, readEmail, sendLifecycleEvent } from '@/lib/lifecycle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// A club member looked at a product. Resend sends one "still thinking about it?" email if they
// don't start checkout within 2 hours. Product details come from the server catalog, never the browser.
export async function POST(req: Request) {
  const email = readEmail(cookies().get(ID_COOKIE)?.value);
  if (!email) return new NextResponse(null, { status: 204 });

  let slug = '';
  try {
    slug = String((JSON.parse(await req.text()) as { slug?: unknown }).slug ?? '');
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  const p = getProduct(slug);
  if (!p || p.soldOut) return new NextResponse(null, { status: 204 });

  // At most one browse reminder per shopper per day.
  if (firstTimeIn(`view:${email}`, 24 * HOUR)) {
    void sendLifecycleEvent(email, 'product.viewed', {
      product_name: p.name,
      product_url: productUrl(p, 'browse'),
      product_image: productImage(p),
      product_price: money(p.price),
    });
  }
  return new NextResponse(null, { status: 204 });
}
