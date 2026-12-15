import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin';
import { ensureWelcomeCode, replaceWelcomeCode, welcomeCodeDetails } from '@/lib/promo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FORBIDDEN = 403;

// GET: makes sure the popup's welcome code exists in Stripe and shows its settings.
// GET ?replace=1: turns off the current welcome code and makes a clean one with no limits.
// Answers 200 even on failure so the reason isn't hidden behind Cloudflare's error page.
export async function GET(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return NextResponse.json({ error: 'Not allowed' }, { status: FORBIDDEN });
  try {
    if (new URL(req.url).searchParams.get('replace') === '1') return NextResponse.json(await replaceWelcomeCode());
    const welcomeCode = await ensureWelcomeCode();
    return NextResponse.json({ welcomeCode, codes: await welcomeCodeDetails() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message });
  }
}
