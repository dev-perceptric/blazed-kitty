// Sends customer emails through Resend. The API key is saved on the server from /admin/orders
// (Email settings), so it never goes into the code or a public image.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { SUPPORT_EMAIL } from './site';

interface MailSettings { resendKey?: string; from?: string; alertEmail?: string }

const file = () => path.join(process.env.DATA_DIR || path.join(process.cwd(), 'data'), 'mail.json');
const DEFAULT_FROM = 'Blazed Kitty <orders@blazedkitty.com>';

async function load(): Promise<MailSettings> {
  try {
    return JSON.parse(await fs.readFile(file(), 'utf8'));
  } catch {
    return {};
  }
}

export async function saveMailSettings(next: MailSettings) {
  const cur = await load();
  const merged = { ...cur, ...Object.fromEntries(Object.entries(next).filter(([, v]) => v !== undefined)) };
  await fs.mkdir(path.dirname(file()), { recursive: true });
  await fs.writeFile(file(), JSON.stringify(merged), { mode: 0o600 });
}

export async function config() {
  const s = await load();
  return {
    key: s.resendKey || process.env.RESEND_SEND_KEY || '',
    from: s.from || process.env.ORDER_FROM || DEFAULT_FROM,
    replyTo: process.env.ORDER_REPLY_TO || SUPPORT_EMAIL,
    // Where owner alerts and sign-in reminders go. Saved on the server, so the address stays out of the public code.
    alertTo: s.alertEmail || process.env.ALERT_EMAIL || SUPPORT_EMAIL,
  };
}

/** Thrown by resend() with the HTTP status, so callers can tell "not found" from real errors. */
export class ResendError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

export async function resend<T = any>(pathname: string, key: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`https://api.resend.com${pathname}`, {
    method: init.method ?? 'GET',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ResendError(`Resend: ${data?.message ?? res.status}`, res.status);
  return data as T;
}

/** Whether sending is set up, and whether Resend has verified the From domain (when the key can see domains). */
export async function mailStatus() {
  const c = await config();
  const domain = c.from.match(/@([^>\s]+)/)?.[1] ?? '';
  let domainStatus: string | undefined;
  if (c.key) {
    try {
      const list = await resend<{ data: { name: string; status: string }[] }>('/domains', c.key);
      domainStatus = list.data.find((d) => d.name === domain)?.status ?? 'not added';
    } catch {
      domainStatus = undefined; // sending-only keys can't list domains
    }
  }
  return { ready: !!c.key, from: c.from, replyTo: c.replyTo, alertTo: c.alertTo, domain, domainStatus, keyEnd: c.key ? c.key.slice(-4) : undefined };
}

export async function sendEmail(msg: { to: string; subject: string; html: string; text: string; wrapped?: boolean }) {
  const c = await config();
  if (!c.key) throw new Error('Email sending is not set up yet. Add a Resend API key under Email settings.');
  const body = msg.wrapped ? msg.html : `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0">${msg.html}</body></html>`;
  const r = await resend<{ id: string }>('/emails', c.key, {
    method: 'POST',
    body: { from: c.from, to: [msg.to], reply_to: c.replyTo, subject: msg.subject, html: body, text: msg.text },
  });
  return r.id;
}
