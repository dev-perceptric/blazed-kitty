import { keepAliExpressAlive } from './lib/aliexpress';
import { sweepTick } from './lib/ae-health';
import { ensureWelcomeCode } from './lib/promo';

// Make sure the popup's welcome code works at Stripe checkout.
void (async () => {
  try {
    console.log('welcome code', await ensureWelcomeCode());
  } catch (e) {
    console.warn('welcome code: could not set up', (e as Error).message);
  }
})();

// Keep the AliExpress sign-in fresh while the store is quiet.
const tick = () =>
  keepAliExpressAlive()
    .then((s) => s !== 'fresh' && s !== 'not connected' && console.log('aliexpress sign-in', s))
    .catch((e) => console.warn('aliexpress keep-alive failed', e.message));

setTimeout(tick, 60_000);
setInterval(tick, 3 * 3600_000);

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
