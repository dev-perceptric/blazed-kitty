'use client';

import { useState } from 'react';

// Fills in the EU/UK model withdrawal form and opens it as an email to support, or copies it.
export default function WithdrawalForm({ to, trader }: { to: string; trader: string }) {
  const [f, setF] = useState({ name: '', email: '', order: '', items: '', ordered: '', received: '', address: '' });
  const [copied, setCopied] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const text = [
    `To: ${trader}, ${to}`,
    '',
    `I hereby give notice that I withdraw from my contract of sale of the following goods:`,
    f.items || '(items)',
    '',
    `Order number: ${f.order || '(order number)'}`,
    `Ordered on: ${f.ordered || '(date)'}`,
    `Received on: ${f.received || '(date)'}`,
    `Name: ${f.name || '(your name)'}`,
    `Address: ${f.address || '(your address)'}`,
    `Email: ${f.email || '(your email)'}`,
    `Date: ${new Date().toLocaleDateString()}`,
  ].join('\n');
  const subject = `Withdrawal from order ${f.order || ''}`.trim();
  const ready = f.name && f.order && f.items;

  return (
    <form className="wd-form" onSubmit={(e) => { e.preventDefault(); window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`; }}>
      <div className="row">
        <label>Your name<input value={f.name} onChange={set('name')} required autoComplete="name" /></label>
        <label>Your email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
      </div>
      <div className="row">
        <label>Order number<input value={f.order} onChange={set('order')} placeholder="BK-XXXXXXXX" required /></label>
        <label>Ordered on<input type="date" value={f.ordered} onChange={set('ordered')} /></label>
        <label>Received on<input type="date" value={f.received} onChange={set('received')} /></label>
      </div>
      <label>Items you’re sending back<textarea rows={3} value={f.items} onChange={set('items')} placeholder="e.g. Black star sweater, size S" required /></label>
      <label>Your address<textarea rows={2} value={f.address} onChange={set('address')} autoComplete="street-address" /></label>
      <div className="actions">
        <button className="btn" type="submit" disabled={!ready}>Send by email</button>
        <button className="btn" type="button" style={{ background: '#fff', color: 'var(--text)', border: '1px solid var(--line-strong)' }}
          onClick={async () => { await navigator.clipboard.writeText(text); setCopied(true); }}>
          {copied ? 'Copied' : 'Copy text'}
        </button>
      </div>
      <p style={{ fontSize: 13 }}>“Send by email” opens your email app with everything filled in. Or copy the text and email it to {to}.</p>
    </form>
  );
}
