// Emails the shop owner when something needs a person: an order that could not reach a supplier,
// an AliExpress sign-in about to run out, an AliExpress order left unpaid. Sent to ALERT_EMAIL,
// or the support address when that is not set. The same alert goes out at most once per `everyMs`.
import { sendEmail } from './mailer';
import { SUPPORT_EMAIL } from './site';

const HOUR_MS = 3600e3;
const DEFAULT_EVERY_MS = 6 * HOUR_MS;
const lastSent = new Map<string, number>();

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c);

export async function alertOwner(key: string, subject: string, lines: string[], everyMs = DEFAULT_EVERY_MS) {
  const last = lastSent.get(key);
  if (last && Date.now() - last < everyMs) return;
  lastSent.set(key, Date.now());
  console.warn(`ALERT ${subject}: ${lines.join(' | ')}`);
  try {
    await sendEmail({
      to: process.env.ALERT_EMAIL || SUPPORT_EMAIL,
      subject: `[Blazed Kitty] ${subject}`,
      text: lines.join('\n\n'),
      html: `<div style="font-family:sans-serif;font-size:15px;line-height:1.5">${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('')}</div>`,
    });
  } catch (e) {
    console.warn('alert: could not send the email', (e as Error).message);
  }
}
