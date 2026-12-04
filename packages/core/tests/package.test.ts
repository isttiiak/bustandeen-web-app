import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as publicApi from '../src/index.js';

const read = (path: string) =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as Record<string, never>;

interface Lock {
  packages: Record<string, { version?: string } | undefined>;
}
const locked = (path: string, name: string) =>
  (read(path) as unknown as Lock).packages[`node_modules/${name}`]?.version;

describe('core package', () => {
  it('says its own version', () => {
    expect(publicApi.CORE_VERSION).toBe(read('../package.json').version);
  });

  it('is tested with the adhan the website ships, so their times cannot drift apart', () => {
    const website = locked('../../../frontend/package-lock.json', 'adhan');
    expect(website).toMatch(/^\d+\.\d+\.\d+$/);
    expect(locked('../package-lock.json', 'adhan')).toBe(website);
    const installed = read('../node_modules/adhan/package.json') as { version?: string };
    expect(installed.version).toBe(website);
  });

  it('exports only what is meant to be public', () => {
    expect(Object.keys(publicApi).sort()).toEqual([
      'ASR_MADHABS',
      'CALC_METHODS',
      'CORE_VERSION',
      'COUNTRY_PRAYER_DEFAULTS',
      'COUNTRY_TIME_ADJUSTMENTS',
      'DEFAULT_ASR_MADHAB',
      'DEFAULT_CALC_METHOD',
      'FALLBACK_PRAYER_DEFAULTS',
      'PRAYER_META',
      'acceptPrayerDefaultsSuggestion',
      'addDaysYmd',
      'applyTimeAdjustments',
      'asrBySchool',
      'calcPrayerTimes',
      'calcPrayerTimesForDay',
      'calcQiblaBearing',
      'configureCore',
      'counterDay',
      'counterDayRange',
      'countryAt',
      'countryFromTimeZone',
      'countryName',
      'countryTimeAdjustments',
      'dayTimeline',
      'deviceCountry',
      'deviceYmd',
      'deviceZone',
      'dismissPrayerDefaultsSuggestion',
      'dismissZoneMismatch',
      'fastDate',
      'foreignPlaceZone',
      'formatTime',
      'getAsrMadhab',
      'getCalcMethod',
      'getCurrentAndNextPrayer',
      'getCurrentNaflWindow',
      'getDayStartMode',
      'getFajrTime',
      'getForbiddenWindows',
      'getIshaPhase',
      'getIslamicDay',
      'getIstiwaStart',
      'getMaghribTime',
      'getMandatoryWidget',
      'getNight',
      'getPrayerDefaultsSuggestion',
      'getPrayerEndTime',
      'getTrackingDay',
      'getTrackingDayDaysBack',
      'getTrackingDayMiddayTs',
      'getTrackingDayMiddayTsDaysBack',
      'getUserTimezoneOffset',
      'isNewTrackingDay',
      'loadZoneLookup',
      'migratePrayerDefaultsOnce',
      'nightDate',
      'openPrayerDate',
      'placeClockOffsetMin',
      'placeMidnight',
      'placeNoonTs',
      'placeOffsetMin',
      'placeShortName',
      'placeToday',
      'placeYmd',
      'placeZone',
      'prayerDate',
      'prayerDefaultsForCountry',
      'readSavedPlace',
      'regionCountry',
      'regionPrayerDefaults',
      'resetZoneLookupForTests',
      'sehriEnd',
      'setAsrMadhab',
      'setCalcMethod',
      'setDayStartModeLocal',
      'translateSalatName',
      'weekdayOfYmd',
      'ymdNoon',
      'zoneMismatch',
      'zoneOffsetMin',
    ]);
  });
});
