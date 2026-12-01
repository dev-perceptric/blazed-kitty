import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin';
import { backfillBuyers } from '@/lib/contacts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// Copy every past buyer from Stripe into the Resend customer list. Safe to run again: it updates, never duplicates.
export async function POST(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  try {
    return NextResponse.json(await backfillBuyers());
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
