// Customer emails, built from an order on /admin/orders. Preview only: the owner copies them into their own email.
// Plain tables and inline styles, so they look right when pasted into Gmail, Outlook or Apple Mail.

export interface EmailOrder {
  number: string;
  name: string;
  email: string;
  total: number;
  items: { text: string; image?: string }[];
  address?: string[];
  tracking?: string;
  carrier?: string;
}

export type EmailKind = 'on-its-way' | 'tracking';

export const EMAIL_KINDS: { id: EmailKind; label: string }[] = [
  { id: 'on-its-way', label: 'Order on its way' },
  { id: 'tracking', label: 'Tracking number' },
];

const SITE = 'https://blazedkitty.com';
const PINK = '#ff2e93';
const INK = '#111111';
const MUTED = '#6b6b6b';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const firstName = (name: string) => name.trim().split(/\s+/)[0] || 'there';
export const trackingUrl = (n: string) => `https://parcelsapp.com/en/tracking/${encodeURIComponent(n)}`;

export function buildEmail(kind: EmailKind, o: EmailOrder) {
  const hi = firstName(o.name);
  const hasTracking = kind === 'tracking' && !!o.tracking;
  const subject = hasTracking
    ? `Your Blazed Kitty order ${o.number} has a tracking number`
    : `Your Blazed Kitty order ${o.number} is on its way`;

  const intro = hasTracking
    ? `Good news: your order has been picked up by the carrier. You can follow it with the tracking number below.`
    : `Thanks so much for your order! Your pieces have left our partner warehouse and are on their way to you. Most orders arrive in 6 to 17 days.`;
  const outro = hasTracking
    ? `Tracking can take a day or two to show the first scan, so don't worry if it's quiet at first.`
    : `We'll email your tracking number as soon as the carrier scans your package.`;

  const items = o.items
    .map(
      (it) => `<tr>
        <td width="64" style="padding:8px 12px 8px 0;vertical-align:top">${it.image ? `<img src="${esc(it.image)}" width="64" height="64" alt="" style="display:block;border-radius:6px;object-fit:cover;background:#f2f2f0">` : ''}</td>
        <td style="padding:8px 0;vertical-align:middle;font-size:14px;line-height:1.4;color:${INK}">${esc(it.text)}</td>
      </tr>`,
    )
    .join('');

  const trackingBlock = hasTracking
    ? `<tr><td style="padding:8px 32px 0">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff0f7;border-radius:8px">
          <tr><td style="padding:16px 18px">
            <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:${MUTED};font-weight:700">Tracking number${o.carrier ? ` · ${esc(o.carrier)}` : ''}</div>
            <div style="font-size:18px;font-weight:700;color:${INK};padding-top:4px;word-break:break-all">${esc(o.tracking!)}</div>
          </td></tr>
        </table>
      </td></tr>
      <tr><td align="center" style="padding:20px 32px 4px">
        <a href="${trackingUrl(o.tracking!)}" style="display:inline-block;background:${PINK};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;letter-spacing:.06em;text-transform:uppercase;padding:14px 28px;border-radius:999px">Track my package</a>
      </td></tr>`
    : `<tr><td align="center" style="padding:20px 32px 4px">
        <a href="${SITE}/track" style="display:inline-block;background:${INK};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;letter-spacing:.06em;text-transform:uppercase;padding:14px 28px;border-radius:999px">Check my order</a>
      </td></tr>`;

  const address = o.address?.length
    ? `<tr><td style="padding:16px 32px 0;font-size:13px;line-height:1.5;color:${MUTED}">
        <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;padding-bottom:4px">Shipping to</div>
        ${o.address.map(esc).join('<br>')}
      </td></tr>`
    : '';

  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2f0;padding:24px 0;font-family:Inter,Helvetica,Arial,sans-serif">
  <tr><td align="center">
    <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden">
      <tr><td style="background:${INK};padding:22px 32px" align="left">
        <img src="${SITE}/brand/blazedkitty-logo-white.png" height="28" alt="blazed kitty" style="display:block;height:28px">
      </td></tr>
      <tr><td style="padding:28px 32px 0">
        <div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:${PINK};font-weight:700">Order ${esc(o.number)}</div>
        <h1 style="margin:8px 0 0;font-size:26px;line-height:1.15;color:${INK};font-weight:800">${hasTracking ? 'Your package is moving' : 'Your order is on its way'}</h1>
      </td></tr>
      <tr><td style="padding:14px 32px 0;font-size:15px;line-height:1.55;color:${INK}">Hi ${esc(hi)},<br><br>${intro}</td></tr>
      ${trackingBlock}
      <tr><td style="padding:24px 32px 0">
        <div style="border-top:1px solid #e1e1dd;padding-top:12px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:${MUTED};font-weight:700">What you ordered</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items}</table>
        <div style="border-top:1px solid #e1e1dd;padding-top:10px;font-size:14px;color:${INK};text-align:right"><b>Total paid: $${o.total.toFixed(2)}</b></div>
      </td></tr>
      ${address}
      <tr><td style="padding:20px 32px 0;font-size:14px;line-height:1.55;color:${INK}">${outro}<br><br>Questions? Just reply to this email.<br><br>Stay blazed,<br><b>Blazed Kitty</b></td></tr>
      <tr><td style="padding:28px 32px;font-size:12px;line-height:1.5;color:${MUTED}">
        Free shipping on every order · 14-day returns<br>
        <a href="${SITE}" style="color:${MUTED}">blazedkitty.com</a>
      </td></tr>
    </table>
  </td></tr>
</table>`;

  const text = [
    `Hi ${hi},`,
    '',
    intro,
    ...(hasTracking ? ['', `Tracking number${o.carrier ? ` (${o.carrier})` : ''}: ${o.tracking}`, `Track it: ${trackingUrl(o.tracking!)}`] : ['', `Check your order: ${SITE}/track (order number ${o.number})`]),
    '',
    'What you ordered:',
    ...o.items.map((it) => `- ${it.text}`),
    `Total paid: $${o.total.toFixed(2)}`,
    ...(o.address?.length ? ['', 'Shipping to:', ...o.address] : []),
    '',
    outro,
    '',
    'Questions? Just reply to this email.',
    '',
    'Stay blazed,',
    'Blazed Kitty',
    SITE,
  ].join('\n');

  return { subject, html, text };
}
