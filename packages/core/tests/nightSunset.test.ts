import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { dayTimeline } from '../src/dayTimeline.js';
import {
  calcPrayerTimesForDay,
  getCurrentNaflWindow,
  getIshaPhase,
  getMandatoryWidget,
  getNight,
  getPrayerEndTime,
  getPrayerFinalEndTime,
  getTahajjudStart,
  type PrayerTimesResult,
} from '../src/prayerTimes.js';
import { loadZoneLookup, placeOffsetMin, resetZoneLookupForTests } from '../src/placeClock.js';
import { configureCore, resetCoreForTests } from '../src/env.js';

// The night is counted from sunset to the next Fajr, for its middle and its last third (owner, 2027-01-02).

const PLACES = {
  dhaka: { latitude: 23.8103, longitude: 90.4125 },
  london: { latitude: 51.5074, longitude: -0.1278 },
  tromso: { latitude: 69.6492, longitude: 18.9553 },
};
const ZONES: Record<string, string> = {
  '23.8103,90.4125': 'Asia/Dhaka',
  '51.5074,-0.1278': 'Europe/London',
  '69.6492,18.9553': 'Europe/Oslo',
};

let saved: Map<string, string>;
beforeEach(async () => {
  saved = new Map();
  configureCore({
    kv: {
      getItem: (k) => saved.get(k) ?? null,
      setItem: (k, v) => void saved.set(k, v),
      removeItem: (k) => void saved.delete(k),
    },
    t: (_key, defaultValue) => defaultValue,
    language: () => 'en',
    now: () => new Date(),
    loadZoneLookup: () => Promise.resolve((lat, lng) => ZONES[`${lat},${lng}`]!),
  });
  resetZoneLookupForTests();
  await loadZoneLookup();
});
afterEach(() => {
  resetZoneLookupForTests();
  resetCoreForTests();
});

const MIN = 60_000;
type Key = keyof typeof PLACES;
const day = (key: Key, ymd: string) =>
  calcPrayerTimesForDay(PLACES[key].latitude, PLACES[key].longitude, ymd);
/** The place's own clock, HH:MM:SS. */
const clock = (key: Key, d: Date) =>
  new Date(d.getTime() + placeOffsetMin(PLACES[key].latitude, PLACES[key].longitude, d) * MIN)
    .toISOString()
    .slice(11, 19);

/** A plain day for the worked examples of the sources: no place, so tomorrow's Fajr is the same clock time. */
const at = (hhmm: string, ymd = '2026-10-09') => new Date(`${ymd}T${hhmm}:00+06:00`);
const plain = (sunset: string, isha: string): PrayerTimesResult => ({
  fajr: at('04:00'),
  sehri: at('04:00'),
  sunrise: at('05:20'),
  dhuhr: at('12:00'),
  asr: at('15:30'),
  sunset: at(sunset),
  maghrib: at(sunset),
  isha: at(isha),
});

describe("the sources' worked examples", () => {
  it('Maghrib 8 PM, Fajr 4 AM: the middle is 12 AM (SeekersGuidance, islamqa.org 107403)', () => {
    const t = plain('20:00', '21:30');
    expect(getNight(t).middle).toEqual(at('00:00', '2026-10-10'));
    expect(getPrayerEndTime('isha', t)).toEqual(at('00:00', '2026-10-10'));
  });

  it('Maghrib 7 PM, Fajr 4 AM: the last third begins at 1 AM (Qibla.com, islamqa.org 43841)', () => {
    const t = plain('19:00', '20:30');
    expect(getNight(t).lastThirdStart).toEqual(at('01:00', '2026-10-10'));
    expect(getCurrentNaflWindow(t, at('00:59', '2026-10-10'))).toBeNull();
    // The night of 9 October, asked on the morning of the 10th (before that day's Fajr).
    expect(getCurrentNaflWindow(t, at('00:59'))).toBeNull();
    expect(getCurrentNaflWindow(t, at('01:00'))).toMatchObject({
      id: 'tahajjud',
      start: at('01:00'),
      end: at('04:00'),
    });
  });
});

describe('Dhaka', () => {
  it.each([
    ['2027-01-02', '17:23:00', '17:26:00', '18:44:00', '23:22:00', '01:21:40', '05:21:00'],
    ['2027-06-21', '18:48:00', '18:51:00', '20:16:00', '23:16:00', '00:45:20', '03:44:00'],
  ])(
    '%s: from the real sunset, not the Maghrib shown 3 minutes later; ʿIshāʾ does not move',
    (ymd, sunset, maghrib, isha, middle, third, fajr) => {
      const t = day('dhaka', ymd);
      const night = getNight(t, PLACES.dhaka);
      expect(clock('dhaka', t.maghrib)).toBe(maghrib);
      expect(
        [night.sunset, night.start, night.middle, night.lastThirdStart, night.end].map((d) =>
          clock('dhaka', d)
        )
      ).toEqual([sunset, isha, middle, third, fajr]);
      expect(night.start).toEqual(t.isha);
    }
  );

  it('the minute before the middle, the middle, after civil midnight, and the last third', () => {
    const t = day('dhaka', '2027-01-02');
    const next = day('dhaka', '2027-01-03');
    const { middle, lastThirdStart, end } = getNight(t, PLACES.dhaka);
    const before = new Date(middle.getTime() - MIN);
    expect(getIshaPhase(t, before, PLACES.dhaka)).toEqual({ best: true, end: middle, middle });
    expect(getIshaPhase(t, middle, PLACES.dhaka)).toEqual({ best: false, end, middle });
    // After civil midnight the day is the 3rd, the night still the one that began on the 2nd.
    const late = new Date(lastThirdStart.getTime() - MIN);
    expect(getNight(next, PLACES.dhaka, late)).toEqual(getNight(t, PLACES.dhaka));
    expect(getIshaPhase(next, late, PLACES.dhaka)).toEqual({ best: false, end: next.fajr, middle });
    expect(getMandatoryWidget(next, late, PLACES.dhaka).naflWindow).toBeNull();
    expect(getMandatoryWidget(next, lastThirdStart, PLACES.dhaka).naflWindow?.id).toBe('tahajjud');
  });
});

describe('a clock-change night', () => {
  it.each([
    ['2026-03-28', 'forward'],
    ['2026-10-24', 'back'],
  ])('London, %s (the clocks go %s): real hours, not the clock', (ymd) => {
    const t = day('london', ymd);
    const night = getNight(t, PLACES.london);
    const half = night.middle.getTime() - t.sunset.getTime();
    expect(Math.abs(night.end.getTime() - night.middle.getTime() - half)).toBeLessThanOrEqual(1);
  });
});

describe('far north in summer: ʿIshāʾ begins after the middle and the last third', () => {
  const evening = () => {
    saved.set('bustandeen_calc_method', 'MuslimWorldLeague');
    return day('london', '2026-06-20');
  };

  it('London, 20 June 2026, 18°: only Fajr is left for ʿIshāʾ, and Tahajjud waits for ʿIshāʾ', () => {
    const t = evening();
    const night = getNight(t, PLACES.london);
    expect(night.lastThirdStart < night.start).toBe(true);
    expect(getTahajjudStart(night)).toEqual(night.start);
    expect(getPrayerEndTime('isha', t, PLACES.london)).toEqual(night.end);
    expect(getPrayerFinalEndTime('isha', t, PLACES.london)).toEqual(night.end);
    expect(getIshaPhase(t, night.start, PLACES.london)).toEqual({
      best: false,
      end: night.end,
      middle: null,
    });
    const page = dayTimeline(t, PLACES.london, t.dhuhr);
    expect(page.find((e) => e.id === 'isha')).toMatchObject({ time: t.isha, endTime: night.end });
    expect(page.find((e) => e.id === 'tahajjud')).toMatchObject({ start: t.isha, end: night.end });
  });

  it('no Tahajjud while it is still Maghrib', () => {
    const t = evening();
    const maghrib = new Date(getNight(t, PLACES.london).lastThirdStart.getTime() + MIN);
    const w = getMandatoryWidget(t, maghrib, PLACES.london);
    expect([w.currentMandatory, w.naflWindow?.id]).toEqual(['maghrib', 'awwabin']);
  });
});

describe('polar night: no sunset, though ʿIshāʾ and Fajr exist', () => {
  it('Tromso in December keeps the night from ʿIshāʾ', () => {
    const t = day('tromso', '2026-12-21');
    const night = getNight(t, PLACES.tromso);
    expect(Number.isNaN(t.sunset.getTime())).toBe(true);
    expect(night.middle.getTime()).toBe((t.isha.getTime() + night.end.getTime()) / 2);
    expect(night.lastThirdStart > night.middle).toBe(true);
  });
});
