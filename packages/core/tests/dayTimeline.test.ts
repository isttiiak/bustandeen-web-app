import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { dayTimeline, type DayTimelineEntry } from '../src/dayTimeline.js';
import { calcPrayerTimes, calcPrayerTimesForDay, getForbiddenWindows } from '../src/prayerTimes.js';
import {
  addDaysYmd,
  loadZoneLookup,
  placeYmd,
  resetZoneLookupForTests,
} from '../src/placeClock.js';
import { configureCore, resetCoreForTests } from '../src/env.js';
import { expectAsRecorded } from './timelineShift.js';

// Every time the website's Prayer Times timeline showed in v5.200.2, recorded before its window-time math moved here,
// on a phone in Asia/Dhaka (the tests' zone): Dhaka, London, Reykjavik and Tromso on an equinox and both solstices,
// every 3 hours over 36 hours plus named moments (before Fajr, midday, after Maghrib) and one without a saved place.
// Core has no zone map of its own, so here the map knows the recorded places only; the website replays the same
// record with the real map through its own buildTimeline (frontend/src/utils/dayTimeline.recorded.test.ts, which
// wrote it; it is not rewritten). Since 0.9.0 the night after Fajr closes at the place's real tomorrow's Fajr, not
// today's + 24 h: those three instants are compared moved by that difference (timelineShift.ts), sizes listed below.
const FILE = new URL('./dayTimeline.recorded.json', import.meta.url);

const PLACES: Record<string, [number, number]> = {
  dhaka: [23.8103, 90.4125],
  london: [51.5074, -0.1278],
  reykjavik: [64.1466, -21.9426],
  tromso: [69.6492, 18.9553],
};
const DAYS = ['2026-03-20', '2026-06-21', '2026-12-21'];
const ZONES: Record<string, string> = {
  '23.8103,90.4125': 'Asia/Dhaka',
  '51.5074,-0.1278': 'Europe/London',
  '64.1466,-21.9426': 'Atlantic/Reykjavik',
  '69.6492,18.9553': 'Europe/Oslo',
};
const recordedMap = (lat: number, lng: number): string => {
  const zone = ZONES[`${lat},${lng}`];
  if (!zone) throw new Error(`no recorded zone for ${lat},${lng}`);
  return zone;
};

const ms = (d: Date | null | undefined) =>
  d ? (Number.isNaN(d.getTime()) ? 'NaN' : d.getTime()) : null;
const row = (e: DayTimelineEntry): unknown[] =>
  e.kind === 'prayer'
    ? [e.id, e.kind, ms(e.time), ms(e.endTime), ms(e.finalEndTime)]
    : e.kind === 'event'
      ? [e.id, e.kind, ms(e.time)]
      : [e.id, e.kind, ms(e.start), ms(e.end)];

class MemoryKv {
  private data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
  removeItem = (k: string) => void this.data.delete(k);
}

beforeEach(() => {
  configureCore({
    kv: new MemoryKv(),
    t: (_key, defaultValue) => defaultValue,
    language: () => 'en',
    now: () => new Date(),
    loadZoneLookup: () => Promise.resolve(recordedMap),
  });
  resetZoneLookupForTests();
});
afterEach(() => {
  resetZoneLookupForTests();
  resetCoreForTests();
});

const at = (lat: number, lng: number, now: Date, place = true) =>
  dayTimeline(
    calcPrayerTimes(lat, lng, now),
    place ? { latitude: lat, longitude: lng } : null,
    now
  );

/** Real tomorrow's Fajr minus today's + 24 h at the place, at `now`. */
const endShift = (lat: number, lng: number, now: Date) => {
  const t = calcPrayerTimes(lat, lng, now);
  const next = calcPrayerTimesForDay(lat, lng, addDaysYmd(placeYmd(lat, lng, t.dhuhr), 1));
  return next.fajr.getTime() - (t.fajr.getTime() + 86_400_000);
};

/** The largest move of the night's end per place, in seconds (the shortcut's error, whole minutes as adhan rounds). */
const LARGEST_SHIFT_S: Record<string, number> = {
  dhaka: 120,
  london: 180,
  reykjavik: 300,
  tromso: 540,
};

/** The sunset that opened the night before today's Fajr, at the place; null from Fajr on. */
const lastSunset = (lat: number, lng: number, now: Date) => {
  const today = calcPrayerTimes(lat, lng, now);
  if (!(now < today.fajr)) return null;
  const day = addDaysYmd(placeYmd(lat, lng, today.dhuhr), -1);
  return calcPrayerTimesForDay(lat, lng, day).sunset.getTime();
};

async function record() {
  await loadZoneLookup();
  const out: Record<string, unknown> = {};
  const shifts: Record<string, number | null> = {};
  const sunsets: Record<string, number | null> = {};
  for (const [key, [lat, lng]] of Object.entries(PLACES)) {
    for (const day of DAYS) {
      const start = new Date(`${day}T00:00:00Z`).getTime() - 12 * 3_600_000;
      for (let i = 0; i < 12; i++) {
        const now = new Date(start + i * 3 * 3_600_000);
        out[`${key}|${now.toISOString()}`] = at(lat, lng, now).map(row);
        shifts[`${key}|${now.toISOString()}`] = endShift(lat, lng, now);
        sunsets[`${key}|${now.toISOString()}`] = lastSunset(lat, lng, now);
      }
      const day0 = calcPrayerTimesForDay(lat, lng, day);
      const named: [string, Date, number][] = [
        ['before-fajr', day0.fajr, -60],
        ['midday', day0.dhuhr, 60],
        ['after-maghrib', day0.maghrib, 30],
      ];
      for (const [name, base, min] of named) {
        if (Number.isNaN(base.getTime())) continue;
        const now = new Date(base.getTime() + min * 60_000);
        out[`${key}|${day}|${name}`] = at(lat, lng, now).map(row);
        shifts[`${key}|${day}|${name}`] = endShift(lat, lng, now);
        sunsets[`${key}|${day}|${name}`] = lastSunset(lat, lng, now);
      }
    }
  }
  const dawn = new Date('2026-10-16T03:30:00+06:00');
  out['no-place|dhaka|before-fajr'] = at(23.8103, 90.4125, dawn, false).map(row);
  shifts['no-place|dhaka|before-fajr'] = null;
  sunsets['no-place|dhaka|before-fajr'] = null;
  return { out, shifts, sunsets };
}

describe('dayTimeline, as recorded', () => {
  it("gives every recorded entry and instant, tonight closing at the real tomorrow's Fajr", async () => {
    const { out: now, shifts, sunsets } = await record();
    const recorded = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, unknown[][]>;
    expect(Object.keys(recorded)).toHaveLength(4 * 3 * 12 + 33 + 1);
    expect(Object.keys(now).sort()).toEqual(Object.keys(recorded).sort());
    const largest: Record<string, number> = { dhaka: 0, london: 0, reykjavik: 0, tromso: 0 };
    for (const [key, value] of Object.entries(recorded)) {
      const fail = (m: string) => expect.fail(`${key}: ${m}`);
      const moved = expectAsRecorded(
        now[key] as unknown[][],
        value,
        shifts[key]!,
        sunsets[key]!,
        fail
      );
      const place = key.split('|')[0]!;
      if (place in largest) largest[place] = Math.max(largest[place]!, Math.abs(moved) / 1000);
    }
    expect(largest).toEqual(LARGEST_SHIFT_S);
  });
});

describe('dayTimeline', () => {
  it('shows the same forbidden windows as getForbiddenWindows (Home), to the millisecond', async () => {
    await loadZoneLookup();
    for (const [lat, lng] of Object.values(PLACES)) {
      for (const day of DAYS) {
        const times = calcPrayerTimesForDay(lat, lng, day);
        const now = new Date(times.dhuhr.getTime());
        const timeline = dayTimeline(times, { latitude: lat, longitude: lng }, now)
          .filter((e) => e.kind === 'forbidden')
          .map((e) => [ms(e.start), ms(e.end)]);
        const home = getForbiddenWindows(times).map((w) => [ms(w.start), ms(w.end)]);
        expect(timeline).toEqual(home);
      }
    }
  });

  it('before Fajr shows the night that is ending, from yesterday at the place', async () => {
    await loadZoneLookup();
    const [lat, lng] = PLACES.dhaka!;
    const now = new Date('2026-12-21T04:00:00+06:00');
    const times = calcPrayerTimes(lat, lng, now);
    const yesterday = calcPrayerTimesForDay(lat, lng, '2026-12-20');
    const isha = dayTimeline(times, { latitude: lat, longitude: lng }, now).find(
      (e) => e.id === 'isha'
    );
    expect(isha).toMatchObject({ time: yesterday.isha, finalEndTime: times.fajr });
    const night = times.fajr.getTime() - yesterday.sunset.getTime();
    expect(isha && 'endTime' in isha && isha.endTime.getTime()).toBe(
      yesterday.sunset.getTime() + night / 2
    );
  });
});
