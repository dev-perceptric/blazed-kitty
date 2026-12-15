import { sweepTick } from './lib/ae-health';
import { ensureWelcomeCode } from './lib/promo';
import { watchOrders, watchSignIn } from './lib/watch';

// Make sure the popup's welcome code works at Stripe checkout.
void (async () => {
  try {
    console.log('welcome code', await ensureWelcomeCode());
  } catch (e) {
    console.warn('welcome code: could not set up', (e as Error).message);
  }
})();

// Every hour: renew the AliExpress sign-in and warn before it runs out, then look for orders that
// failed, were never sent, or sit unpaid at AliExpress. Problems are emailed to the owner (lib/alerts.ts).
const WATCH_EVERY_MS = 3_600_000;
const FIRST_WATCH_MS = 60_000;
const watch = async () => {
  try {
    await watchSignIn();
    await watchOrders();
  } catch (e) {
    console.warn('watch failed', (e as Error).message);
  }
};

setTimeout(watch, FIRST_WATCH_MS);
setInterval(watch, WATCH_EVERY_MS);

// Check one AliExpress product every 15 seconds, so the whole catalog is checked about once a day.
// Waits 10 minutes after a rate limit or sign-in problem so orders always have room to go through.
const SWEEP_MS = 15_000;
const sweep = () =>
  sweepTick()
    .then(() => setTimeout(sweep, SWEEP_MS))
    .catch((e) => {
      console.warn('ae-health: check failed', e.message);
      setTimeout(sweep, /^paused:/.test(e.message) ? 10 * 60_000 : SWEEP_MS);
    });
if (process.env.AE_HEALTH_CHECK !== 'false') setTimeout(sweep, 3 * 60_000);
