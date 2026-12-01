import type { Metadata } from 'next';
import Link from 'next/link';
import InfoPage from '@/components/InfoPage';
import WithdrawalForm from '@/components/WithdrawalForm';
import { LEGAL_ADDRESS, LEGAL_NAME, LEGAL_UPDATED, SUPPORT_EMAIL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Withdrawal Form',
  description: 'Live in the EU or UK? Cancel your Blazed Kitty order within 14 days of delivery, no reason needed. Fill in the withdrawal form here.',
  alternates: { canonical: '/withdrawal' },
};

export default function WithdrawalPage() {
  const trader = `${LEGAL_NAME} (Blazed Kitty), ${LEGAL_ADDRESS}`;
  return (
    <InfoPage title="Withdrawal Form" intro="Live in the EU or UK? You can cancel your order within 14 days of getting it, without giving a reason.">
      <p className="updated">Last updated {LEGAL_UPDATED}</p>
      <p className="note">
        Not in the EU or UK? You can still send things back within 14 days with our normal <Link className="link" href="/returns">returns policy</Link>.
      </p>

      <h2>Your right to cancel</h2>
      <p>
        You have 14 days to cancel. The 14 days start the day you, or someone you choose (not the carrier), receive your order. If your
        order comes in more than one package, they start when the last package arrives.
      </p>

      <h2>How to cancel</h2>
      <p>
        Tell us before the 14 days are up. Use the form below, or send any clear message saying you want to cancel to{' '}
        <a className="link" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. It’s on time as long as you send it before the 14 days end.
      </p>

      <h2>Sending items back</h2>
      <p>
        Send the items back within 14 days after you tell us. We reply with the return address, so please wait for our email before sending.
        You pay for return shipping. Please only handle the items as you would in a shop. If an item loses value because it was worn or
        washed, we may take that off your refund.
      </p>

      <h2>Your refund</h2>
      <p>
        We refund everything you paid, including delivery (shipping is free, so there’s nothing extra to add), within 14 days of hearing
        from you. We may wait until the items reach us, or until you show proof you sent them, whichever comes first. The refund goes back
        to the way you paid, at no cost to you.
      </p>

      <h2>When you can’t cancel</h2>
      <p>For hygiene reasons, earrings and body jewelry can’t be returned once they’ve been unsealed after delivery, unless they arrived damaged or faulty.</p>

      <h2>Withdrawal form</h2>
      <WithdrawalForm to={SUPPORT_EMAIL} trader={trader} />

      <h2>Model withdrawal form (to print or copy)</h2>
      <div className="model-form">{`To: ${trader}, ${SUPPORT_EMAIL}

I/We (*) hereby give notice that I/We (*) withdraw from my/our (*) contract of sale of the following goods (*):

Ordered on (*) / received on (*):
Name of consumer(s):
Address of consumer(s):
Signature of consumer(s) (only if this form is sent on paper):
Date:

(*) Delete as appropriate.`}</div>
    </InfoPage>
  );
}
