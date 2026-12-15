import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin';
import { buildEmail, EMAIL_KINDS, type EmailKind } from '@/lib/emails';
import { mailStatus, saveMailSettings, sendEmail } from '@/lib/mailer';
import { getAdminOrder } from '@/lib/orders';
import { stripe } from '@/lib/stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const denied = () => NextResponse.json({ error: 'Not allowed' }, { status: 403 });
const KINDS = new Set(EMAIL_KINDS.map((k) => k.id));

// Is sending set up? GET -> { ready, from, domain, domainStatus }
export async function GET(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return denied();
  return NextResponse.json(await mailStatus());
}

// Save settings: PUT { resendKey?, from?, alertEmail? }
export async function PUT(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return denied();
  const body = await req.json().catch(() => ({}));
  const resendKey = typeof body.resendKey === 'string' && body.resendKey.trim() ? body.resendKey.trim() : undefined;
  const from = typeof body.from === 'string' && body.from.trim() ? body.from.trim() : undefined;
  if (resendKey && !/^re_[A-Za-z0-9_]{10,}$/.test(resendKey)) return NextResponse.json({ error: 'That doesn’t look like a Resend API key (it starts with re_).' }, { status: 400 });
  const alertEmail = typeof body.alertEmail === 'string' && body.alertEmail.trim() ? body.alertEmail.trim() : undefined;
  // Accepts one plain address: "owner@example.com" matches, "Owner <owner@example.com>" does not.
  // https://regex101.com/?regex=%5E%5B%5E%5Cs%40%3C%3E%5D%2B%40%5B%5E%5Cs%40%3C%3E%5D%2B%5C.%5B%5E%5Cs%40%3C%3E%5D%2B%24&testString=owner%40example.com
  if (alertEmail && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(alertEmail)) return NextResponse.json({ error: 'Alert email needs one plain address, e.g. owner@example.com' }, { status: 400 });
  if (from && !/@/.test(from)) return NextResponse.json({ error: 'From needs an email address, e.g. Blazed Kitty <orders@blazedkitty.com>' }, { status: 400 });
  await saveMailSettings({ resendKey, from, alertEmail });
  return NextResponse.json(await mailStatus());
}

// Send: POST { sessionId, kind, to? }. Without `to` it goes to the customer and is noted on the order.
// With `to` it's a test copy to that address.
export async function POST(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return denied();
  const { sessionId, kind, to } = await req.json().catch(() => ({}));
  if (typeof sessionId !== 'string' || !/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId) || !KINDS.has(kind)) {
    return NextResponse.json({ error: 'Need the order and which email' }, { status: 400 });
  }
  if (to !== undefined && (typeof to !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to))) {
    return NextResponse.json({ error: 'That test address doesn’t look right.' }, { status: 400 });
  }
  try {
    const order = await getAdminOrder(sessionId);
    if (kind === 'tracking' && !order.tracking) return NextResponse.json({ error: 'Add a tracking number first (Edit).' }, { status: 400 });
    if (!to && !order.email) return NextResponse.json({ error: 'This order has no customer email.' }, { status: 400 });
    const email = buildEmail(kind as EmailKind, order);
    const id = await sendEmail({ to: to || order.email, subject: to ? `[Test] ${email.subject}` : email.subject, html: email.html, text: email.text });
    if (!to) {
      const pi = await stripe<{ payment_intent?: string | null }>(`/checkout/sessions/${encodeURIComponent(sessionId)}`);
      if (pi.payment_intent) {
        const form = new URLSearchParams();
        form.append(`metadata[email_${String(kind).replace(/-/g, '_')}]`, new Date().toISOString());
        await stripe(`/payment_intents/${pi.payment_intent}`, { method: 'POST', form }).catch(() => undefined);
      }
    }
    return NextResponse.json({ ok: true, id, to: to || order.email });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
