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
      'NIGHT_SPECIAL_DAYS',
      'PRAYER_META',
      'PROFILE_COUNTRY_CODES',
      'RECURRING_SPECIAL_DAYS',
      'acceptPrayerDefaultsSuggestion',
      'addDays',
      'addDaysYmd',
      'announcedHaramDays',
      'applyTimeAdjustments',
      'asrBySchool',
      'autoHijriCountry',
      'bengaliDate',
      'bengaliMonthLength',
      'calcPrayerTimes',
      'calcPrayerTimesForDay',
      'calcQiblaBearing',
      'calendarDays',
      'calendarWindow',
      'clampOffset',
      'configureCore',
      'counterDay',
      'counterDayRange',
      'countryAt',
      'countryCodeFromName',
      'countryFromTimeZone',
      'countryName',
      'countryTimeAdjustments',
      'dayEvents',
      'dayTimeline',
      'daysBetween',
      'deviceCountry',
      'deviceYmd',
      'deviceZone',
      'dismissPrayerDefaultsSuggestion',
      'dismissZoneMismatch',
      'fastDate',
      'fastingDay',
      'foreignPlaceZone',
      'formatTime',
      'getAsrMadhab',
      'getAsrPhase',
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
      'getPrayerFinalEndTime',
      'getTrackingDay',
      'getTrackingDayDaysBack',
      'getTrackingDayMiddayTs',
      'getTrackingDayMiddayTsDaysBack',
      'getUserTimezoneOffset',
      'haramFast',
      'isNewTrackingDay',
      'leadingBlanks',
      'loadZoneLookup',
      'migratePrayerDefaultsOnce',
      'monthDays',
      'monthInWindow',
      'nextHijriMonth',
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
      'ramadanWindow',
      'readSavedPlace',
      'recordShift',
      'regionCountry',
      'regionPrayerDefaults',
      'resetZoneLookupForTests',
      'resolveHijriDay',
      'resolveHijriToday',
      'sehriEnd',
      'setAsrMadhab',
      'setCalcMethod',
      'setDayStartModeLocal',
      'specialDayIds',
      'stepMonth',
      'timetableCountryAt',
      'translateSalatName',
      'ummAlQura',
      'upcomingEvents',
      'weekdayOfYmd',
      'weekdayOrder',
      'ymdNoon',
      'zoneMismatch',
      'zoneOffsetMin',
    ]);
  });
});
