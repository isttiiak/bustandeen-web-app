// Binds @bustandeen/core to the browser (packages/core/src/env.ts). Imported first by every entry and by the
// tests' setup file, so core is configured before any module reads the saved place. Core throws when it is not
// configured, instead of answering "no place" and giving a wrong prayer day.
import { configureCore, type ZoneLookup } from '@bustandeen/core';

/** Read at call time, so a test's stubbed `localStorage` is the one used, and a page without storage (private
 * mode, the prerender in Node) throws inside core's own try, as it did before core. */
const browserStorage = {
  getItem: (key: string) => localStorage.getItem(key),
  setItem: (key: string, value: string) => localStorage.setItem(key, value),
  removeItem: (key: string) => localStorage.removeItem(key),
};

/** No rule in core translates yet: these fail loudly until i18next is bound (with prayerTimes, P1-06). */
const notBoundYet = (): never => {
  throw new Error('i18n is not bound to @bustandeen/core yet');
};

configureCore({
  kv: browserStorage,
  t: notBoundYet,
  language: notBoundYet,
  now: () => new Date(),
  // The on-device zone map, in its own lazy chunk (no network: the location never leaves the device).
  loadZoneLookup: () =>
    import('@photostructure/tz-lookup').then(
      (m) => ((m as { default?: unknown }).default ?? m) as ZoneLookup
    ),
});
