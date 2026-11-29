import { NextResponse } from 'next/server';
import { deadList } from '@/lib/ae-health';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// AliExpress listings found gone by the background check. Public: it only names products.
// The daily GitHub job (.github/workflows/catalog-health.yml) copies `ids` into lib/ae-dead.json.
export async function GET() {
  return NextResponse.json(await deadList(), { headers: { 'Cache-Control': 'no-store' } });
}
