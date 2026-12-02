// Binds @bustandeen/core to the browser (packages/core/src/env.ts). Imported first by every entry and by the
// tests' setup file, so core is configured before any module reads the saved place. Core throws when it is not
// configured, instead of answering "no place" and giving a wrong prayer day.
import i18next from 'i18next';
import { configureCore, type ZoneLookup } from '@bustandeen/core';

/** Read at call time, so a test's stubbed `localStorage` is the one used, and a page without storage (private
 * mode, the prerender in Node) throws inside core's own try, as it did before core. */
const browserStorage = {
  getItem: (key: string) => localStorage.getItem(key),
  setItem: (key: string, value: string) => localStorage.setItem(key, value),
  removeItem: (key: string) => localStorage.removeItem(key),
};

/** No rule in core translates yet: this fails loudly until one does and i18next's `t` is bound here. */
const notBoundYet = (): never => {
  throw new Error('i18n is not bound to @bustandeen/core yet');
};

configureCore({
  kv: browserStorage,
  t: notBoundYet,
  // The i18next instance src/i18n.ts initialises (the library's default one). Imported as the library, not as
  // src/i18n.ts, so an entry does not take the English strings with it; read at call time, so a language change
  // shows on the next tick.
  language: () => i18next.language,
  now: () => new Date(),
  // The on-device zone map, in its own lazy chunk (no network: the location never leaves the device).
  loadZoneLookup: () =>
    import('@photostructure/tz-lookup').then(
      (m) => ((m as { default?: unknown }).default ?? m) as ZoneLookup
    ),
});
