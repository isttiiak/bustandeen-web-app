import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  FALLBACK_PRAYER_DEFAULTS,
  applyTimeAdjustments,
  countryFromTimeZone,
  countryName,
  countryTimeAdjustments,
  deviceCountry,
  prayerDefaultsForCountry,
  sehriEnd,
  type CalcMethodId,
  type PrayerDefaults,
  type TimeAdjustments,
} from '../src/countryDefaults.js';

// Every answer of v5.199.2, recorded before the file moved to packages/core. A rule that changes on purpose changes
// the recorded file too, with its source in the changelog.
const recorded = JSON.parse(
  readFileSync(new URL('./countryDefaults.recorded.json', import.meta.url), 'utf8')
) as {
  defaults: Record<string, PrayerDefaults>;
  adjustments: Record<string, TimeAdjustments>;
  zones: Record<string, string>;
};

const METHODS: CalcMethodId[] = [
  'MoonsightingCommittee',
  'MuslimWorldLeague',
  'Egyptian',
  'Karachi',
  'UmmAlQura',
  'Dubai',
  'NorthAmerica',
  'Kuwait',
  'Qatar',
  'Singapore',
  'Tehran',
  'Turkey',
];
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const CODES = LETTERS.flatMap((a) => LETTERS.map((b) => a + b));

describe('country defaults, as recorded', () => {
  it('covers the whole record', () => {
    expect(Object.keys(recorded.defaults)).toHaveLength(53);
    expect(Object.keys(recorded.adjustments)).toHaveLength(11);
    expect(Object.keys(recorded.zones)).toHaveLength(114);
  });

  it('gives every code its method and Asr school, or the fallback', () => {
    expect(FALLBACK_PRAYER_DEFAULTS).toEqual({ method: 'MoonsightingCommittee', asr: 'standard' });
    for (const code of CODES) {
      const expected = recorded.defaults[code] ?? FALLBACK_PRAYER_DEFAULTS;
      expect(prayerDefaultsForCountry(code), code).toEqual(expected);
      expect(prayerDefaultsForCountry(code.toLowerCase()), code).toEqual(expected);
    }
    for (const none of [null, undefined, '']) {
      expect(prayerDefaultsForCountry(none)).toBe(FALLBACK_PRAYER_DEFAULTS);
    }
  });

  it("calibrates a country only with that country's own method", () => {
    for (const code of CODES) {
      for (const method of METHODS) {
        const own = prayerDefaultsForCountry(code).method === method;
        const expected = own ? (recorded.adjustments[code] ?? null) : null;
        expect(countryTimeAdjustments(code, method), `${code} ${method}`).toEqual(expected);
      }
    }
    expect(countryTimeAdjustments('bd', 'Karachi')).toEqual(recorded.adjustments.BD);
    expect(countryTimeAdjustments(null, 'Karachi')).toBeNull();
    expect(countryTimeAdjustments(undefined, 'Karachi')).toBeNull();
  });

  it('gives every listed time zone its country, and no other zone one', () => {
    for (const [zone, country] of Object.entries(recorded.zones)) {
      expect(countryFromTimeZone(zone), zone).toBe(country);
    }
    for (const zone of Intl.supportedValuesOf('timeZone')) {
      expect(countryFromTimeZone(zone), zone).toBe(recorded.zones[zone] ?? null);
    }
    for (const none of [null, undefined, '', 'UTC', 'asia/dhaka']) {
      expect(countryFromTimeZone(none)).toBeNull();
    }
  });
});

describe('country calibration', () => {
  const params = () => ({ fajrAngle: 20, methodAdjustments: { dhuhr: 1 } as TimeMinutes });
  type TimeMinutes = Partial<
    Record<'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', number>
  >;

  it("adds the minutes to the method's own, in place, and sets the Fajr angle", () => {
    const p = params();
    expect(applyTimeAdjustments(p, countryTimeAdjustments('MY', 'Singapore'))).toBe(p);
    expect(p).toEqual({
      fajrAngle: 18,
      methodAdjustments: { fajr: 3, sunrise: -2, dhuhr: 3, asr: 3, maghrib: 3, isha: 3 },
    });
  });

  it('moves nothing but Maghrib for Bangladesh, and nothing at all without a calibration', () => {
    expect(applyTimeAdjustments(params(), countryTimeAdjustments('BD', 'Karachi'))).toEqual({
      fajrAngle: 20,
      methodAdjustments: { dhuhr: 1, maghrib: 3 },
    });
    expect(applyTimeAdjustments(params(), null)).toEqual(params());
  });

  it('ends sehri before Fajr where the timetable says so, else at Fajr', () => {
    const fajr = new Date('2026-03-01T23:05:00Z');
    const at = (country: string) =>
      sehriEnd(
        fajr,
        countryTimeAdjustments(country, prayerDefaultsForCountry(country).method)
      ).toISOString();
    expect(at('BD')).toBe('2026-03-01T23:02:00.000Z');
    expect(at('QA')).toBe('2026-03-01T23:03:00.000Z');
    expect(at('ID')).toBe('2026-03-01T23:05:00.000Z');
    expect(sehriEnd(fajr, null)).toBe(fajr);
  });
});

describe('the device', () => {
  it('names the country of its own time zone (tests run in Asia/Dhaka)', () => {
    expect(deviceCountry()).toBe('BD');
  });

  it('names countries in the asked language, or gives the code back', () => {
    expect(countryName('BD', 'en')).toBe('Bangladesh');
    expect(countryName('BD', 'bn')).toBe('বাংলাদেশ');
    expect(countryName('not a code', 'en')).toBe('not a code');
  });
});
