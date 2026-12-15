// Three sign-in reminder emails before the store's AliExpress sign-in runs out for good: 7 days, 3 days and
// 1 day before. AliExpress caps a sign-in at about 60 days, and only the account owner can approve a new one,
// so each email has a one-tap button that goes straight to AliExpress's approve page.
// Each stage is sent once per sign-in, remembered in data/ae-reminders.json so restarts don't send it again.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { signedLink } from './admin';
import { connectionStatus } from './aliexpress';
import { config, sendEmail } from './mailer';

export const SIGN_IN_LINK = 'ae-connect';

const DAY_MS = 86_400_000;
const LINK_LIFE_MS = 864_000_000; // 10 days
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://blazedkitty.com';

export type Stage = '7d' | '3d' | '1d';

interface StageCopy {
  daysBefore: number;
  subject: string;
  label: string;
  headline: string;
  color: string;
}

// Most urgent last. Each one is darker and louder than the one before.
const STAGES: Record<Stage, StageCopy> = {
  '7d': {
    daysBefore: 7, // eslint-disable-line no-magic-numbers -- the stage itself
    subject: '⚠️ ACTION NEEDED: AliExpress sign-in expires in 7 days',
    label: 'ACTION NEEDED',
    headline: 'Your AliExpress sign-in expires in 7 days',
    color: '#e8590c',
  },
  '3d': {
    daysBefore: 3, // eslint-disable-line no-magic-numbers -- the stage itself
    subject: '🚨 URGENT: AliExpress sign-in expires in 3 days',
    label: 'URGENT',
    headline: 'Your AliExpress sign-in expires in 3 days',
    color: '#e03131',
  },
  '1d': {
    daysBefore: 1,
    subject: '🚨 FINAL WARNING: AliExpress sign-in expires TOMORROW',
    label: 'FINAL WARNING',
    headline: 'Your AliExpress sign-in expires TOMORROW',
    color: '#a50e0e',
  },
};
const ORDER: Stage[] = ['7d', '3d', '1d'];

/** A one-tap sign-in link that works for 10 days. */
export function oneTapLink(now = Date.now()) {
  return `${SITE}/api/aliexpress/connect?t=${encodeURIComponent(signedLink(SIGN_IN_LINK, now + LINK_LIFE_MS))}`;
}

const when = (ms: number) =>
  new Date(ms).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC', timeZoneName: 'short' });

/** The email for one stage. `expiresAt` is when the sign-in can no longer be renewed (epoch ms). */
export function reminderEmail(stage: Stage, expiresAt: number, link: string) {
  const c = STAGES[stage];
  const deadline = when(expiresAt);
  const text = [
    `${c.label}: ${c.headline}.`,
    `Deadline: ${deadline}.`,
    'After that, BlazedKitty can no longer place AliExpress orders. Customers will pay, and nothing will ship.',
    `Sign in now (takes 10 seconds): ${link}`,
    'Log in to AliExpress as the store account, tap Approve, and you are done for about 2 months.',
    'This link works for 10 days.',
  ].join('\n\n');
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;padding:0;background:#f4f1ee">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ee;padding:24px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:3px solid ${c.color};font-family:Arial,Helvetica,sans-serif">
<tr><td style="background:${c.color};color:#ffffff;padding:14px 24px;font-size:14px;font-weight:bold;letter-spacing:2px">⚠ ${c.label}</td></tr>
<tr><td style="padding:28px 24px 8px">
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.25;color:#111111">${c.headline}</h1>
<p style="margin:0 0 16px;font-size:16px;line-height:1.5;color:#333333">After that, <b>BlazedKitty can no longer place AliExpress orders</b>. Customers will pay, and nothing will ship.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff4f4;border-left:5px solid ${c.color};margin:0 0 24px">
<tr><td style="padding:12px 16px;font-size:15px;color:#111111">Deadline: <b>${deadline}</b></td></tr></table>
</td></tr>
<tr><td align="center" style="padding:0 24px 8px">
<a href="${link}" style="display:inline-block;background:${c.color};color:#ffffff;text-decoration:none;font-size:18px;font-weight:bold;padding:16px 32px;border-radius:8px">Sign in to AliExpress now →</a>
</td></tr>
<tr><td style="padding:16px 24px 28px;font-size:14px;line-height:1.5;color:#555555">
Takes 10 seconds: log in to AliExpress as the store account, tap <b>Approve</b>, and you are set for about 2 months.<br><br>
Button not working? Open this link:<br><a href="${link}" style="color:${c.color};word-break:break-all">${link}</a><br><br>
This link works for 10 days.
</td></tr>
</table>
<p style="font-size:12px;color:#888888;font-family:Arial,Helvetica,sans-serif;margin:16px 0 0">BlazedKitty store alerts</p>
</td></tr></table></body></html>`;
  return { subject: c.subject, html, text };
}

interface State { refreshExpires: string; sent: Stage[] }
const file = () => path.join(process.env.DATA_DIR || path.join(process.cwd(), 'data'), 'ae-reminders.json');

async function loadState(): Promise<State | null> {
  try {
    return JSON.parse(await fs.readFile(file(), 'utf8')) as State;
  } catch {
    return null;
  }
}

async function saveState(s: State) {
  await fs.mkdir(path.dirname(file()), { recursive: true });
  await fs.writeFile(file(), JSON.stringify(s));
}

/**
 * Sends the most urgent reminder that is due and not sent yet for this sign-in. A new sign-in
 * (a new end date) starts over. Returns the stage sent, or null.
 */
export async function sendDueReminder(now = Date.now()): Promise<Stage | null> {
  const s = await connectionStatus();
  if (!s.connected) return null;
  const expiresAt = Date.parse(s.refreshExpires);
  const prev = await loadState();
  const state: State = prev?.refreshExpires === s.refreshExpires ? prev : { refreshExpires: s.refreshExpires, sent: [] };
  const due = ORDER.filter((st) => expiresAt - now <= STAGES[st].daysBefore * DAY_MS);
  const latest = due[due.length - 1];
  if (!latest || state.sent.includes(latest)) return null;
  const mail = reminderEmail(latest, expiresAt, oneTapLink(now));
  await sendEmail({ to: (await config()).alertTo, ...mail, wrapped: true });
  // Earlier stages that were skipped (say the server was down) count as sent: only the loudest one goes out.
  await saveState({ refreshExpires: s.refreshExpires, sent: due });
  return latest;
}

/** Sends all three reminders now, as previews, with a working sign-in link. */
export async function sendPreviews() {
  const s = await connectionStatus();
  const expiresAt = s.connected ? Date.parse(s.refreshExpires) : Date.now() + DAY_MS;
  const to = (await config()).alertTo;
  const link = oneTapLink();
  const ids = await ORDER.reduce<Promise<string[]>>(async (done, st) => {
    const mail = reminderEmail(st, expiresAt, link);
    // One after another, so they arrive in order: 7 days, 3 days, 1 day.
    return [...(await done), await sendEmail({ to, ...mail, subject: `[PREVIEW] ${mail.subject}`, wrapped: true })];
  }, Promise.resolve([]));
  return { to, sent: ids.length };
}
