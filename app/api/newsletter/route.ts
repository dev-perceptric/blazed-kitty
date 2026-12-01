import { NextResponse } from 'next/server';
import { addSubscriber } from '@/lib/contacts';
import { config } from '@/lib/mailer';

// Adds an email to the Bad Kitty Club: the Resend customer list (lib/contacts.ts).
export async function POST(req: Request) {
  let email = '';
  try {
    email = String((await req.json()).email ?? '').trim().toLowerCase();
  } catch {
    /* handled below */
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'That email doesn’t look right.' }, { status: 400 });
  }

  // The Resend key saved under Email settings: add them to the one customer list.
  if ((await config()).key) {
    try {
      await addSubscriber(email);
      return NextResponse.json({ ok: true });
    } catch (e) {
      console.warn('newsletter: could not add to Resend', (e as Error).message);
      return NextResponse.json({ error: 'That didn’t work. Try again in a minute.' }, { status: 502 });
    }
  }

  // Older setup: a Resend audience set in the server .env.
  const key = process.env.RESEND_API_KEY;
  const audience = process.env.RESEND_AUDIENCE_ID;
  if (!key || !audience) {
    return NextResponse.json({ error: 'Sign-ups open soon. Check back in a few days.' }, { status: 503 });
  }

  const res = await fetch(`https://api.resend.com/audiences/${audience}/contacts`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, unsubscribed: false }),
  });
  if (!res.ok) {
    return NextResponse.json({ error: 'That didn’t work. Try again in a minute.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
