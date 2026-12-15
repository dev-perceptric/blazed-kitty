import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin';
import { ensureWelcomeCode } from '@/lib/promo';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FORBIDDEN = 403;

// Checks that the popup's welcome code exists in Stripe and creates it if missing.
// Answers 200 even on failure so the reason isn't hidden behind Cloudflare's error page.
export async function GET(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return NextResponse.json({ error: 'Not allowed' }, { status: FORBIDDEN });
  try {
    return NextResponse.json({ welcomeCode: await ensureWelcomeCode() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message });
  }
}
