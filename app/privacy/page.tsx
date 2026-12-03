import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage from '@/components/InfoPage';
import { LEGAL_ADDRESS, LEGAL_NAME, LEGAL_UPDATED, SUPPORT_EMAIL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What Blazed Kitty collects, why, who we share it with, and your privacy rights in the EU, UK, California, Canada, Australia and New Zealand.',
  alternates: { canonical: '/privacy' },
};

const mail = <a className="link" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>;

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy Policy" intro="What we collect, why, who we share it with, and the rights you have.">
      <p className="updated">Last updated {LEGAL_UPDATED}</p>

      <h2>Who we are</h2>
      <p>
        Blazed Kitty (blazedkitty.com) is run by {LEGAL_NAME}, {LEGAL_ADDRESS}. We are responsible for your personal information
        (the “controller” under EU and UK law). Contact us about privacy at {mail}.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Order details:</b> your name, email, phone number, shipping and billing address, what you bought and what you paid.</li>
        <li><b>Payment details:</b> handled by Stripe. We only see the card brand, the last 4 digits and the country. We never see your full card number.</li>
        <li><b>Newsletter:</b> your email address, if you join the Bad Kitty Club.</li>
        <li><b>Messages:</b> what you send us by email, like return requests.</li>
        <li><b>Technical details:</b> your IP address, browser and the pages you open, kept in short-lived server and security logs.</li>
      </ul>
      <p>We don’t collect sensitive information, like health or ID numbers, and we don’t knowingly collect information from children.</p>

      <h2>Cookies and browser storage</h2>
      <p>
        We don’t use advertising or tracking cookies. Your bag and your 18+ choice are saved in your own browser, on your device.
        Our security provider, Cloudflare, may set a cookie that’s needed to block bots. Because these are all needed for the site
        to work, there’s no cookie banner.
      </p>

      <h2>How we use it, and why we’re allowed to</h2>
      <ul>
        <li><b>To take, ship and support your order,</b> including order and tracking emails and returns. We need this to keep our deal with you (contract).</li>
        <li><b>To stop fraud and keep the site safe.</b> This is in our and your interest (legitimate interests).</li>
        <li><b>To send the newsletter,</b> only if you signed up. You can unsubscribe in any email (consent).</li>
        <li><b>To send you reminders,</b> only if you joined the newsletter: a note about a piece you looked at or left at checkout, and tips after you order. After you join, a cookie remembers you on this browser so we know which pieces you viewed. You can unsubscribe in any email (consent).</li>
        <li><b>To keep tax and accounting records,</b> because the law requires it (legal obligation).</li>
      </ul>

      <h2>Who we share it with</h2>
      <p>We share only what each partner needs to do their job:</p>
      <ul>
        <li><b>Stripe:</b> to take your payment.</li>
        <li><b>Our partner warehouses and suppliers,</b> such as AliExpress and CJ Dropshipping, and any shop we order your piece from: your name, shipping address, phone number and the items, so they can pack and ship your order.</li>
        <li><b>Shipping carriers:</b> to deliver your package.</li>
        <li><b>Resend:</b> to send our emails.</li>
        <li><b>Cloudflare and OVHcloud:</b> to host and protect the website.</li>
        <li><b>Advisers or authorities,</b> if the law requires it.</li>
      </ul>
      <p>We don’t sell your personal information, and we don’t share it for targeted ads.</p>

      <h2>Sending information to other countries</h2>
      <p>
        Our partners work in different countries, including the United States, the European Union and China, where many of our partner
        warehouses are. When we send personal information out of the EU or UK, we rely on safeguards the law allows, such as standard
        contractual clauses, where our partners offer them.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Order records: as long as tax and accounting law requires, usually up to 7 years.</li>
        <li>Newsletter email: until you unsubscribe.</li>
        <li>Messages: up to 2 years after your last order or message.</li>
        <li>Security logs: a few weeks.</li>
      </ul>

      <h2>Keeping it safe</h2>
      <p>The site runs on HTTPS, payments go through Stripe, and only the people who run the store can reach order details.</p>

      <h2>Your rights</h2>
      <p>Wherever you live, you can ask to see, fix or delete your information. Email {mail}. We reply within 30 days. Depending on where you live, you also have these rights:</p>

      <h3>European Union, EEA and United Kingdom (GDPR and UK GDPR)</h3>
      <p>
        You can see, correct or delete your information, get a copy to take elsewhere, limit or object to how we use it, and take back
        your consent at any time. You can also complain to your local data protection authority. In the UK, that’s the Information
        Commissioner’s Office (ico.org.uk).
      </p>

      <h3>California (CCPA, as amended by the CPRA)</h3>
      <p>
        In the last 12 months we collected: identifiers (name, email, address, phone, IP address), purchase history, and site activity
        from logs. We collect them from you and use them for the reasons above. You can ask to know what we collected, ask us to delete
        or correct it, and use an authorized agent to ask for you. We don’t sell or share personal information, and we don’t use sensitive
        personal information, so there’s nothing to opt out of. We won’t treat you differently for using your rights.
      </p>

      <h3>Canada (PIPEDA)</h3>
      <p>
        You can see and correct your information and take back your consent, unless the law requires us to keep it. You can also complain
        to the Office of the Privacy Commissioner of Canada (priv.gc.ca).
      </p>

      <h3>Australia and New Zealand</h3>
      <p>
        You can see and correct your information. If you’re not happy with our answer, you can complain to the Office of the Australian
        Information Commissioner (oaic.gov.au) or New Zealand’s Privacy Commissioner (privacy.org.nz).
      </p>

      <h2>Children</h2>
      <p>Blazed Kitty is not for children under 16, and some pieces are for adults only. If you think a child sent us information, email us and we’ll delete it.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we’ll update the date at the top. Big changes will be shown on the site.</p>

      <h2>Contact</h2>
      <p>
        {LEGAL_NAME}, {LEGAL_ADDRESS}. Email {mail}. See also our <Link className="link" href="/terms">Terms of Service</Link>.
      </p>
    </InfoPage>
  );
}
