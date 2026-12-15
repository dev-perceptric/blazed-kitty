import { NextResponse } from 'next/server';
import { checkLink, isAdmin, signedState } from '@/lib/admin';
import { SIGN_IN_LINK } from '@/lib/ae-reminders';
import { authorizeUrl } from '@/lib/aliexpress';

export const dynamic = 'force-dynamic';

// Open https://blazedkitty.com/api/aliexpress/connect?key=ADMIN_TOKEN to sign the store into AliExpress.
export async function GET(req: Request) {
  const url = new URL(req.url);
  // The token can come as ?key= or as an X-Admin-Token header (admin tools then hand the redirect link to the owner).
  // ?t= is the one-tap link from the sign-in reminder emails (lib/ae-reminders.ts).
  const allowed = isAdmin(url.searchParams.get('key')) || isAdmin(req.headers.get('x-admin-token')) || checkLink(url.searchParams.get('t'), SIGN_IN_LINK);
  if (!allowed) return new NextResponse('This sign-in link has expired. Use the newest reminder email, or the connect link with your admin token.', { status: 403 });
  const origin = process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  return NextResponse.redirect(authorizeUrl(`${origin}/api/aliexpress/callback`, signedState()));
}
