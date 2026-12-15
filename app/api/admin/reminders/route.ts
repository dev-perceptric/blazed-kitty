import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin';
import { sendPreviews } from '@/lib/ae-reminders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FORBIDDEN = 403;

// GET ?preview=1 sends the three AliExpress sign-in reminder emails now, marked [PREVIEW], to the alert address.
// Answers 200 even on failure so the reason isn't hidden behind Cloudflare's error page.
export async function GET(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return NextResponse.json({ error: 'Not allowed' }, { status: FORBIDDEN });
  if (new URL(req.url).searchParams.get('preview') !== '1') return NextResponse.json({ error: 'Add ?preview=1 to send the previews' });
  try {
    return NextResponse.json(await sendPreviews());
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message });
  }
}
