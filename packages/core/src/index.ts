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
export {
  addDaysYmd,
  deviceYmd,
  deviceZone,
  dismissZoneMismatch,
  foreignPlaceZone,
  loadZoneLookup,
  placeClockOffsetMin,
  placeMidnight,
  placeNoonTs,
  placeOffsetMin,
  placeShortName,
  placeToday,
  placeYmd,
  placeZone,
  readSavedPlace,
  resetZoneLookupForTests,
  weekdayOfYmd,
  ymdNoon,
  zoneMismatch,
  zoneOffsetMin,
} from './placeClock.js';
export type { SavedPlace } from './placeClock.js';
export { getUserTimezoneOffset } from './timezone.js';

/** Core's own version (package.json), not the website's. */
export const CORE_VERSION = '0.4.0';
