import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage from '@/components/InfoPage';
import { LEGAL_UPDATED, SUPPORT_EMAIL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Payment Policy',
  description: 'Ways to pay at Blazed Kitty: cards, Apple Pay, Google Pay, Klarna, Afterpay, Cash App Pay and more. When you are charged and how refunds work.',
  alternates: { canonical: '/payment-policy' },
};

export default function PaymentPolicyPage() {
  return (
    <InfoPage title="Payment Policy" intro="How you can pay, when you’re charged, and how refunds get back to you.">
      <p className="updated">Last updated {LEGAL_UPDATED}</p>

      <h2>Ways to pay</h2>
      <ul>
        <li>Credit and debit cards: Visa, Mastercard, American Express, Discover and more</li>
        <li>Apple Pay and Google Pay, on phones and browsers that support them</li>
        <li>Link, Stripe’s one-click checkout</li>
        <li>Klarna and Afterpay (Clearpay in the UK) to pay in parts</li>
        <li>Cash App Pay and Amazon Pay</li>
      </ul>
      <p>The options you see at checkout depend on your country, your device and your order total.</p>

      <h2>Safe checkout</h2>
      <p>
        Checkout runs on Stripe, a payment company certified to PCI DSS Level 1, the highest standard for card security.
        Your card details go straight to Stripe. We never see or store your full card number.
      </p>

      <h2>Currency</h2>
      <p>
        Prices are set in US dollars. At checkout, Stripe may show the price in your local currency. If you pay in your local currency,
        the exchange rate is locked in when you pay. Your bank may add its own foreign transaction fee.
      </p>

      <h2>When you’re charged</h2>
      <p>
        You’re charged when you place your order. Your bank statement will show <b>BLAZED KITTY</b>. With Klarna or Afterpay,
        your first payment is taken at checkout and the rest follow on the schedule they show you.
      </p>

      <h2>Pay later plans</h2>
      <p>
        Klarna and Afterpay plans are between you and that company, under their terms. If you return something, the refund goes back
        through them and they update your plan.
      </p>

      <h2>Discount codes</h2>
      <p>Enter discount codes on the checkout page. Each code has its own rules and can’t be swapped for cash.</p>

      <h2>Taxes and duties</h2>
      <p>
        We don’t add sales tax at checkout. Orders shipped outside the United States may owe import taxes or duties, which your country sets
        and the buyer pays. See <Link className="link" href="/shipping">Shipping</Link>.
      </p>

      <h2>Declined payments and fraud checks</h2>
      <p>
        If your payment is declined, nothing is charged. Check your details or try another way to pay. To protect you, some orders are
        checked for fraud. We may cancel an order that looks unsafe and refund it in full.
      </p>

      <h2>If a piece sells out after you pay</h2>
      <p>Our partner warehouses sell out sometimes. If that happens, we email you and refund that piece in full, or offer a matching one if you’d like.</p>

      <h2>Refunds</h2>
      <p>
        Refunds go back to the way you paid. They usually show up in 5 to 10 business days, depending on your bank.
        See <Link className="link" href="/returns">Returns &amp; Refunds</Link>.
      </p>

      <h2>Questions</h2>
      <p>Email <a className="link" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> with your order number.</p>
    </InfoPage>
  );
}
