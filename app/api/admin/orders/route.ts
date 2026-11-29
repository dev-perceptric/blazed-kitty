import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/admin';
import { fulfil, markManual } from '@/lib/fulfil';
import { listOrders } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const denied = () => NextResponse.json({ error: 'Not allowed' }, { status: 403 });

// The latest paid orders and whether each one reached its suppliers.
export async function GET(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return denied();
  try {
    return NextResponse.json({ orders: await listOrders() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

// Retry: POST { sessionId }. Sends the order to its suppliers again. Safe to repeat.
export async function POST(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return denied();
  const { sessionId } = await req.json().catch(() => ({}));
  if (typeof sessionId !== 'string' || !/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) {
    return NextResponse.json({ error: 'Bad order' }, { status: 400 });
  }
  try {
    const result = await fulfil(sessionId);
    console.log(`admin retry: ${sessionId}`, result);
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    console.error(`admin retry: failed for ${sessionId}`, e);
    return NextResponse.json({ error: (e as Error)?.message || String(e) }, { status: 502 });
  }
}

// Ordered by hand: PATCH { sessionId, note }. Shows the order as sent and stops the store from sending it again.
export async function PATCH(req: Request) {
  if (!isAdmin(req.headers.get('x-admin-token'))) return denied();
  const { sessionId, note } = await req.json().catch(() => ({}));
  if (typeof sessionId !== 'string' || !/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId) || typeof note !== 'string' || !note.trim()) {
    return NextResponse.json({ error: 'Need the order and where you ordered it' }, { status: 400 });
  }
  try {
    await markManual(sessionId, note.trim());
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
