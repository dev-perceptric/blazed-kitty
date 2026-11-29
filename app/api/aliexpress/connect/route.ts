import { NextResponse } from 'next/server';
import { isAdmin, signedState } from '@/lib/admin';
import { authorizeUrl } from '@/lib/aliexpress';

export const dynamic = 'force-dynamic';

// Open https://blazedkitty.com/api/aliexpress/connect?key=ADMIN_TOKEN to sign the store into AliExpress.
export async function GET(req: Request) {
  const url = new URL(req.url);
  // The token can come as ?key= or as an X-Admin-Token header (admin tools then hand the redirect link to the owner).
  if (!isAdmin(url.searchParams.get('key')) && !isAdmin(req.headers.get('x-admin-token'))) return new NextResponse('Not allowed', { status: 403 });
  const origin = process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  return NextResponse.redirect(authorizeUrl(`${origin}/api/aliexpress/callback`, signedState()));
}
