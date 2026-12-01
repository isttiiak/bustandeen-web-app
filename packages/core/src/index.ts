// The public API. Anything not exported here is internal and may change without notice.
export { configureCore } from './env.js';
export type { CoreEnv, KeyValueStore, ZoneLookup } from './env.js';
export {
  COUNTRY_PRAYER_DEFAULTS,
  COUNTRY_TIME_ADJUSTMENTS,
  FALLBACK_PRAYER_DEFAULTS,
  applyTimeAdjustments,
  countryFromTimeZone,
  countryName,
  countryTimeAdjustments,
  deviceCountry,
  prayerDefaultsForCountry,
  sehriEnd,
} from './countryDefaults.js';
export type {
  AsrSchool,
  CalcMethodId,
  PrayerDefaults,
  TimeAdjustments,
} from './countryDefaults.js';
export { calcQiblaBearing } from './qibla.js';

/** Core's own version (package.json), not the website's. */
export const CORE_VERSION = '0.3.0';
