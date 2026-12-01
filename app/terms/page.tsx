import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage from '@/components/InfoPage';
import { LEGAL_ADDRESS, LEGAL_NAME, LEGAL_UPDATED, RETURN_DAYS, SUPPORT_EMAIL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description: 'The terms for shopping at Blazed Kitty: orders, prices, payment, shipping, returns and your rights.',
  alternates: { canonical: '/terms' },
};

const mail = <a className="link" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;

export default function TermsPage() {
  return (
    <InfoPage title="Terms of Service" intro="The deal between you and Blazed Kitty when you use the site or place an order.">
      <p className="updated">Last updated {LEGAL_UPDATED}</p>

      <h2>Who we are</h2>
      <p>Blazed Kitty (blazedkitty.com) is run by {LEGAL_NAME}, {LEGAL_ADDRESS}. Email {mail}.</p>

      <h2>Using these terms</h2>
      <p>
        By using the site or placing an order, you agree to these terms. Nothing here takes away rights you have under the consumer laws of
        the country you live in.
      </p>

      <h2>Who can order</h2>
      <p>You must be at least 18, or have a parent or guardian’s permission, to place an order. Some pieces are marked 18+ and are only for adults.</p>

      <h2>Products</h2>
      <p>
        We do our best to show each piece clearly. Colors can look different on different screens, and sizes vary by maker, so check the
        size guide on each product page. Small differences in color, print placement or fabric are normal.
      </p>

      <h2>Prices</h2>
      <p>
        Prices are in US dollars and include free shipping. If a price is clearly wrong because of a mistake, we’ll tell you before your
        order ships, and you can choose to pay the correct price or cancel for a full refund.
      </p>

      <h2>Orders</h2>
      <p>
        When you place an order, you see a confirmation page with your order number. The contract is formed when we send your order to our partner warehouse.
        We may cancel an order, with a full refund, if a piece sells out, the price or description was wrong, or the order looks like fraud.
      </p>

      <h2>Payment</h2>
      <p>You pay at checkout through Stripe. See our <Link className="link" href="/payment-policy">Payment Policy</Link> for ways to pay and how refunds work.</p>

      <h2>Shipping and delivery</h2>
      <p>
        Pieces ship from our partner warehouses, sometimes in separate packages. Delivery times are estimates. Ownership and risk pass to
        you when your package is delivered. See <Link className="link" href="/shipping">Shipping</Link>.
      </p>

      <h2>Returns, refunds and cancelling</h2>
      <p>
        You can return items within {RETURN_DAYS} days of delivery. See <Link className="link" href="/returns">Returns &amp; Refunds</Link>.
        If you live in the EU or UK, you also have a legal right to cancel within 14 days. See our <Link className="link" href="/withdrawal">withdrawal form</Link>.
        Damaged, faulty or wrong items are replaced or refunded at no cost to you.
      </p>

      <h2>Discount codes and offers</h2>
      <p>Codes and offers have their own rules and end dates. They can’t be swapped for cash, and we may cancel a code that’s being misused.</p>

      <h2>Using the site</h2>
      <p>Please don’t misuse the site. That means no breaking in, no overloading it, no copying large parts of it with bots, and no using it for anything illegal.</p>

      <h2>Our content</h2>
      <p>The site’s text, design, logos and photos belong to us or to the people we license them from. Don’t copy them without our written permission.</p>

      <h2>Our responsibility</h2>
      <p>
        We’re responsible for losses you suffer that are a foreseeable result of us breaking these terms. As far as the law allows, we’re not
        responsible for losses that weren’t foreseeable, or for business losses, and our total responsibility for an order is limited to the
        amount you paid for it. This doesn’t limit anything the law doesn’t let us limit, such as your statutory rights for faulty goods.
      </p>

      <h2>Problems and disputes</h2>
      <p>
        If something goes wrong, email {mail} first. Most problems get fixed quickly. These terms are governed by the laws of the State of
        Delaware, United States. If you live elsewhere, you keep the protections of your own country’s consumer laws, and you can bring a claim
        in your local courts.
      </p>

      <h2>Changes</h2>
      <p>We may update these terms. The version on the site when you place your order is the one that applies to that order.</p>

      <h2>Contact</h2>
      <p>{LEGAL_NAME}, {LEGAL_ADDRESS}. Email {mail}. See also our <Link className="link" href="/privacy">Privacy Policy</Link>.</p>
    </InfoPage>
  );
}
