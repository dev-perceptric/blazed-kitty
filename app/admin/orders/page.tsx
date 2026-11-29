'use client';

import { useEffect, useState } from 'react';
import type { AdminOrder } from '@/lib/orders';

const box = { padding: 16, background: '#1a181a', border: '1px solid #333', margin: '12px 0' } as const;
const badge: Record<AdminOrder['status'], { text: string; color: string }> = {
  sent: { text: 'Sent to supplier', color: '#5fd38d' },
  failed: { text: 'Failed', color: '#ff6b6b' },
  waiting: { text: 'Not sent yet', color: '#f4c95d' },
};

// Paid orders and whether each one reached AliExpress / CJ. Failed ones show the reason and a Retry button.
export default function OrdersPage() {
  const [token, setToken] = useState('');
  const [saved, setSaved] = useState(false);
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');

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
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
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
      setMsg(`${o.number} failed again: ${(e as Error).message}`);
    }
    setBusy('');
    load();
  }

  async function markHand(o: AdminOrder) {
    const note = window.prompt(`Where did you order ${o.number}? For example: Shein USU1AB075000000N8A3`);
    if (!note?.trim()) return;
    setBusy(o.sessionId);
    try {
      await call('PATCH', { sessionId: o.sessionId, note: note.trim() });
      setMsg(`${o.number} is marked as ordered by hand.`);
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

  const failed = orders?.filter((o) => o.status !== 'sent').length ?? 0;

  return (
    <div className="wrap" style={{ maxWidth: 760, padding: '48px 16px 96px' }}>
      <h1 style={{ fontSize: 36, marginBottom: 8 }}>Orders</h1>
      <p className="lede">Paid orders and whether each one reached AliExpress or CJ.</p>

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
          <input type="password" placeholder="Admin token" value={token} onChange={(e) => setToken(e.target.value)}
            style={{ flex: 1, padding: '12px', background: '#1a181a', color: 'inherit', border: '1px solid #444' }} />
          <button className="btn" type="submit">Save</button>
        </form>
      )}

      {msg && <p style={box}>{msg}</p>}

      {orders && (
        <p style={{ margin: '16px 0' }}>
          <b>{orders.length}</b> orders · <b style={{ color: failed ? '#ff6b6b' : undefined }}>{failed}</b> need attention
          {' · '}<button onClick={load} style={{ background: 'none', border: 0, color: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}>Refresh</button>
        </p>
      )}
      {orders && orders.length === 0 && <p>No paid orders yet.</p>}

      {orders?.map((o) => (
        <div key={o.sessionId} style={box}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <b>{o.number}</b>
            <span style={{ color: badge[o.status].color, fontWeight: 700 }}>{badge[o.status].text}</span>
          </div>
          <p style={{ margin: '6px 0', opacity: 0.8 }}>
            {new Date(o.placed).toLocaleString()} · {o.name} · {o.email} · ${o.total.toFixed(2)}
          </p>
          {o.items.map((it, i) => <p key={i} style={{ margin: '2px 0' }}>{it}</p>)}
          {o.suppliers.length > 0 && <p style={{ margin: '8px 0 0', opacity: 0.8 }}>Supplier order: {o.suppliers.join(' · ')}</p>}
          {o.error && (
            <p style={{ margin: '8px 0 0', color: '#ff9b9b', wordBreak: 'break-word' }}>
              Why it failed: {o.error}{o.failedAt ? ` (${new Date(o.failedAt).toLocaleString()})` : ''}
            </p>
          )}
          {o.status !== 'sent' && (
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button className="btn" disabled={busy === o.sessionId} onClick={() => retry(o)}>
                {busy === o.sessionId ? 'Working…' : 'Retry'}
              </button>
              <button className="btn" disabled={busy === o.sessionId} onClick={() => markHand(o)} style={{ background: 'transparent', border: '1px solid #666' }}>
                I ordered it by hand
              </button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
