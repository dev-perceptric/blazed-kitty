'use client';

import { useEffect, useMemo, useState } from 'react';
import type { AdminOrder } from '@/lib/orders';
import { EMAIL_KINDS, buildEmail, trackingUrl, type EmailKind } from '@/lib/emails';

// Paid orders and whether each one reached its supplier. Edit an order (where it was ordered, tracking),
// retry a failed one, or open a ready-to-send customer email.

const C = { card: '#ffffff', line: '#e1e1dd', ink: '#111', muted: '#6b6b6b', pink: '#ff2e93', bg: '#f2f2f0' };
const STATUS: Record<AdminOrder['status'], { text: string; bg: string; fg: string }> = {
  sent: { text: 'Sent to supplier', bg: '#e6f7ed', fg: '#11733f' },
  failed: { text: 'Failed', bg: '#fdeaea', fg: '#b42318' },
  waiting: { text: 'Not sent yet', bg: '#fff5db', fg: '#8a5a00' },
};
const label = { fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase' as const, fontWeight: 700, color: C.muted };
const input = { width: '100%', padding: '10px 12px', border: `1px solid ${C.line}`, borderRadius: 6, background: '#fff', font: 'inherit', boxSizing: 'border-box' as const };
const ghost = { background: '#fff', color: C.ink, border: `1px solid ${C.line}` };

export default function OrdersPage() {
  const [token, setToken] = useState('');
  const [saved, setSaved] = useState(false);
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [emailing, setEmailing] = useState<AdminOrder | null>(null);

  async function call(method: 'GET' | 'POST' | 'PATCH', body?: unknown) {
    const res = await fetch('/api/admin/orders', {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': localStorage.getItem('bk-admin') || '' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 403) {
      setSaved(false);
      throw new Error('Wrong admin token. Enter it again.');
    }
    if (!res.ok) throw new Error(data.error || 'Something went wrong. Refresh to see the latest.');
    return data;
  }

  async function load() {
    try {
      setOrders((await call('GET')).orders);
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  async function retry(o: AdminOrder) {
    setBusy(o.sessionId);
    setMsg('');
    try {
      await call('POST', { sessionId: o.sessionId });
      setMsg(`${o.number} was sent to the supplier.`);
    } catch (e) {
      setMsg(`${o.number} didn’t go through. The reason is on the order below.`);
    }
    setBusy('');
    load();
  }

  async function save(o: AdminOrder, fields: { manualOrder: string; tracking: string; carrier: string }) {
    setBusy(o.sessionId);
    setMsg('');
    try {
      await call('PATCH', { sessionId: o.sessionId, ...fields });
      setMsg(`${o.number} saved.`);
      setEditing(null);
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy('');
    load();
  }

  useEffect(() => {
    if (localStorage.getItem('bk-admin')) {
      setSaved(true);
      load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const attention = orders?.filter((o) => o.status !== 'sent').length ?? 0;
  const noTracking = orders?.filter((o) => o.status === 'sent' && !o.tracking).length ?? 0;

  return (
    <div style={{ background: C.bg, minHeight: '70vh' }}>
      <div className="wrap" style={{ maxWidth: 860, padding: '40px 16px 96px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: 36 }}>Orders</h1>
          {orders && (
            <button onClick={load} style={{ background: 'none', border: 0, textDecoration: 'underline', cursor: 'pointer' }}>Refresh</button>
          )}
        </div>

        {!saved && (
          <form
            style={{ display: 'flex', gap: 8, margin: '24px 0' }}
            onSubmit={(e) => {
              e.preventDefault();
              localStorage.setItem('bk-admin', token.trim());
              setSaved(true);
              setMsg('');
              load();
            }}
          >
            <input type="password" placeholder="Admin token" value={token} onChange={(e) => setToken(e.target.value)} style={input} />
            <button className="btn" type="submit">Save</button>
          </form>
        )}

        {orders && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, margin: '20px 0' }}>
            {[
              ['Paid orders', orders.length, C.ink],
              ['Need attention', attention, attention ? STATUS.failed.fg : C.ink],
              ['Waiting on tracking', noTracking, noTracking ? STATUS.waiting.fg : C.ink],
            ].map(([t, n, color]) => (
              <div key={t as string} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 10, padding: '14px 16px' }}>
                <div style={label}>{t}</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: color as string }}>{n as number}</div>
              </div>
            ))}
          </div>
        )}

        {msg && <p style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 8, padding: 14, margin: '12px 0' }}>{msg}</p>}
        {orders && orders.length === 0 && <p>No paid orders yet.</p>}

        {orders?.map((o) => {
          const s = STATUS[o.status];
          return (
            <div key={o.sessionId} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 12, padding: 20, margin: '14px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>{o.number}</div>
                  <div style={{ color: C.muted, fontSize: 13 }}>{new Date(o.placed).toLocaleString()} · ${o.total.toFixed(2)}</div>
                </div>
                <span style={{ background: s.bg, color: s.fg, fontWeight: 700, fontSize: 13, padding: '6px 12px', borderRadius: 999 }}>{s.text}</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 20, marginTop: 16 }}>
                <div>
                  <div style={label}>Items</div>
                  {o.items.map((it, i) => (
                    <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
                      {it.image && <img src={it.image} alt="" width={52} height={52} style={{ borderRadius: 6, objectFit: 'cover', background: C.bg, flex: 'none' }} />}
                      <span style={{ fontSize: 14 }}>{it.text}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <div style={label}>Customer</div>
                  <div style={{ fontSize: 14, marginTop: 8, lineHeight: 1.5 }}>
                    {o.address.length ? o.address.map((l, i) => <div key={i}>{l}</div>) : <div>{o.name}</div>}
                    <div style={{ color: C.muted }}>{o.email}</div>
                    <div style={{ color: C.muted }}>{o.phone || 'No phone given'}</div>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${C.line}`, fontSize: 14, display: 'grid', gap: 4 }}>
                <div><span style={label}>Supplier order </span> {o.suppliers.length ? o.suppliers.join(' · ') : '—'}</div>
                <div>
                  <span style={label}>Tracking </span>{' '}
                  {o.tracking ? (
                    <a className="link" href={trackingUrl(o.tracking)} target="_blank" rel="noreferrer">{o.tracking}{o.carrier ? ` (${o.carrier})` : ''}</a>
                  ) : (
                    <span style={{ color: C.muted }}>Not added yet</span>
                  )}
                </div>
                {o.error && (
                  <div style={{ color: STATUS.failed.fg, wordBreak: 'break-word' }}>
                    <span style={label}>Why it failed </span> {o.error}{o.failedAt ? ` (${new Date(o.failedAt).toLocaleString()})` : ''}
                  </div>
                )}
              </div>

              {editing === o.sessionId ? (
                <EditForm o={o} busy={busy === o.sessionId} onCancel={() => setEditing(null)} onSave={(f) => save(o, f)} />
              ) : (
                <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
                  <button className="btn" onClick={() => setEditing(o.sessionId)} style={ghost}>Edit</button>
                  <button className="btn" onClick={() => setEmailing(o)} style={ghost}>Email customer</button>
                  {o.status !== 'sent' && (
                    <button className="btn" disabled={busy === o.sessionId} onClick={() => retry(o)}>
                      {busy === o.sessionId ? 'Working…' : 'Retry sending'}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {emailing && <EmailPreview o={emailing} onClose={() => setEmailing(null)} />}
    </div>
  );
}

function EditForm({ o, busy, onSave, onCancel }: {
  o: AdminOrder; busy: boolean; onCancel: () => void;
  onSave: (f: { manualOrder: string; tracking: string; carrier: string }) => void;
}) {
  const [manualOrder, setManual] = useState(o.manualOrder ?? '');
  const [tracking, setTracking] = useState(o.tracking ?? '');
  const [carrier, setCarrier] = useState(o.carrier ?? '');
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ manualOrder, tracking, carrier });
      }}
      style={{ marginTop: 16, padding: 16, background: C.bg, borderRadius: 10, display: 'grid', gap: 12 }}
    >
      <label style={{ display: 'grid', gap: 6 }}>
        <span style={label}>Ordered by hand at</span>
        <input style={input} value={manualOrder} onChange={(e) => setManual(e.target.value)} placeholder="e.g. Shein USU1AB075000000N8A3 (leave empty if the store sent it)" />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <label style={{ display: 'grid', gap: 6 }}>
          <span style={label}>Tracking number</span>
          <input style={input} value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="e.g. 9400111899223..." />
        </label>
        <label style={{ display: 'grid', gap: 6 }}>
          <span style={label}>Carrier</span>
          <input style={input} value={carrier} onChange={(e) => setCarrier(e.target.value)} placeholder="e.g. USPS" list="carriers" />
          <datalist id="carriers">{['USPS', 'UPS', 'FedEx', 'DHL', 'YunExpress', 'Cainiao', 'OnTrac'].map((c) => <option key={c} value={c} />)}</datalist>
        </label>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button className="btn" type="button" onClick={onCancel} style={ghost}>Cancel</button>
      </div>
    </form>
  );
}

function EmailPreview({ o, onClose }: { o: AdminOrder; onClose: () => void }) {
  const [kind, setKind] = useState<EmailKind>(o.tracking ? 'tracking' : 'on-its-way');
  const [copied, setCopied] = useState('');
  const email = useMemo(() => buildEmail(kind, o), [kind, o]);

  async function copyEmail() {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([email.html], { type: 'text/html' }),
          'text/plain': new Blob([email.text], { type: 'text/plain' }),
        }),
      ]);
    } catch {
      await navigator.clipboard.writeText(email.text);
    }
    setCopied('email');
  }
  async function copy(what: string, value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(what);
  }

  const mailto = `mailto:${encodeURIComponent(o.email)}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.text)}`;

  return (
    <div role="dialog" aria-modal="true" onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)', zIndex: 100, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', overflowY: 'auto', padding: '24px 12px' }}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 14, width: '100%', maxWidth: 680, padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>Email {o.name.split(' ')[0] || 'customer'}</h2>
          <button onClick={onClose} aria-label="Close" style={{ background: 'none', border: 0, fontSize: 24, cursor: 'pointer' }}>×</button>
        </div>

        <div style={{ display: 'flex', gap: 8, margin: '14px 0', flexWrap: 'wrap' }}>
          {EMAIL_KINDS.map((k) => (
            <button key={k.id} onClick={() => { setKind(k.id); setCopied(''); }}
              style={{ padding: '8px 14px', borderRadius: 999, cursor: 'pointer', fontWeight: 700, fontSize: 13,
                border: `1px solid ${kind === k.id ? C.ink : C.line}`, background: kind === k.id ? C.ink : '#fff', color: kind === k.id ? '#fff' : C.ink }}>
              {k.label}
            </button>
          ))}
        </div>
        {kind === 'tracking' && !o.tracking && (
          <p style={{ background: STATUS.waiting.bg, color: STATUS.waiting.fg, padding: 10, borderRadius: 8, fontSize: 14 }}>
            No tracking number yet. Close this, press Edit and add it, then come back.
          </p>
        )}

        <div style={{ fontSize: 14, display: 'grid', gap: 6, marginBottom: 12 }}>
          <div><span style={label}>To </span> {o.email} <button onClick={() => copy('to', o.email)} style={linkBtn}>{copied === 'to' ? 'Copied' : 'Copy'}</button></div>
          <div><span style={label}>Subject </span> {email.subject} <button onClick={() => copy('subject', email.subject)} style={linkBtn}>{copied === 'subject' ? 'Copied' : 'Copy'}</button></div>
        </div>

        <iframe title="Email preview" srcDoc={`<!doctype html><meta charset="utf-8"><body style="margin:0">${email.html}</body>`}
          style={{ width: '100%', height: 560, border: `1px solid ${C.line}`, borderRadius: 10, background: C.bg }} />

        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          <button className="btn" onClick={copyEmail}>{copied === 'email' ? 'Copied! Paste it in your email' : 'Copy email'}</button>
          <a className="btn" href={mailto} style={ghost}>Open in my email app</a>
        </div>
        <p style={{ color: C.muted, fontSize: 13, marginTop: 10 }}>
          “Copy email” keeps the design when you paste into Gmail, Outlook or Apple Mail. “Open in my email app” fills in a plain-text version.
        </p>
      </div>
    </div>
  );
}

const linkBtn = { background: 'none', border: 0, color: C.pink, fontWeight: 700, cursor: 'pointer', fontSize: 13, marginLeft: 6 };
