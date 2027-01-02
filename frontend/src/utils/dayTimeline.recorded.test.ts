import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addDaysYmd,
  calcPrayerTimes,
  calcPrayerTimesForDay,
  loadZoneLookup,
  placeYmd,
  resetZoneLookupForTests,
} from '@bustandeen/core';
import { expectAsRecorded } from '../../../packages/core/tests/timelineShift.js';
import { buildTimeline, type TLEntry } from '../components/prayerTimes/timeline.js';
import { MemoryStorage } from '../test/memoryStorage.js';

// Every time the Prayer Times page's day timeline showed in v5.200.2, recorded before its window-time math moved to
// packages/core (dayTimeline.ts), on a phone in Asia/Dhaka (the tests' zone): Dhaka, London, Reykjavik and Tromso on
// an equinox and both solstices, every 3 hours over 36 hours (so after midnight before Fajr, midday, after Maghrib,
// and hours when the place's date is not the phone's), plus named moments and one without a saved place. Only ids,
// kinds and instants are recorded: the words stay on the website. Core replays the same file
// (packages/core/tests/dayTimeline.test.ts). It is not rewritten: since core 0.9.0 the night after Fajr closes at the
// place's real tomorrow's Fajr, not today's + 24 h: those instants are compared moved by that difference
// (timelineShift.ts; sizes in core's dayTimeline.test.ts).
const FILE = new URL('../../../packages/core/tests/dayTimeline.recorded.json', import.meta.url);

const PLACES: Record<string, [number, number]> = {
  dhaka: [23.8103, 90.4125],
  london: [51.5074, -0.1278],
  reykjavik: [64.1466, -21.9426],
  tromso: [69.6492, 18.9553],
};
const DAYS = ['2026-03-20', '2026-06-21', '2026-12-21'];

/** The page's label key of each non-prayer entry → its id in core. */
const ID_BY_LABEL: Record<string, string> = {
  'prayerTimes.forbiddenSunrise': 'forbidden-sunrise',
  'prayerTimes.ishraqDuha': 'ishraq-duha',
  'prayerTimes.forbiddenZenith': 'forbidden-zenith',
  'prayerTimes.forbiddenSunset': 'forbidden-sunset',
  'prayerTimes.sunsetEvent': 'sunset',
  'prayerTimes.awwabin': 'awwabin',
  'prayerTimes.tahajjud': 'tahajjud',
};

const ms = (d: Date | null | undefined) =>
  d ? (Number.isNaN(d.getTime()) ? 'NaN' : d.getTime()) : null;
const t = (key: string) => key;

function row(e: TLEntry): unknown[] {
  if (e.kind === 'prayer') return [e.id, e.kind, ms(e.time), ms(e.endTime), ms(e.finalEndTime)];
  const id = ID_BY_LABEL[e.label];
  if (!id) throw new Error(`unknown entry ${e.label}`);
  return e.kind === 'event' ? [id, e.kind, ms(e.time)] : [id, e.kind, ms(e.start), ms(e.end)];
}

let store: MemoryStorage;
beforeEach(() => {
  store = new MemoryStorage();
  vi.stubGlobal('localStorage', store);
  resetZoneLookupForTests();
});
afterEach(() => {
  vi.unstubAllGlobals();
  resetZoneLookupForTests();
});

/** Real tomorrow's Fajr minus today's + 24 h at the place, at `now`. */
const endShift = (lat: number, lng: number, now: Date) => {
  const times = calcPrayerTimes(lat, lng, now);
  const next = calcPrayerTimesForDay(lat, lng, addDaysYmd(placeYmd(lat, lng, times.dhuhr), 1));
  return next.fajr.getTime() - (times.fajr.getTime() + 86_400_000);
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
  const at = (key: string, lat: number, lng: number, now: Date, place = true) => {
    const times = calcPrayerTimes(lat, lng, now);
    const loc = place ? { latitude: lat, longitude: lng, name: key } : null;
    return buildTimeline(times, t, now, loc).map(row);
  };

  for (const [key, [lat, lng]] of Object.entries(PLACES)) {
    for (const day of DAYS) {
      const start = new Date(`${day}T00:00:00Z`).getTime() - 12 * 3_600_000;
      for (let i = 0; i < 12; i++) {
        const now = new Date(start + i * 3 * 3_600_000);
        out[`${key}|${now.toISOString()}`] = at(key, lat, lng, now);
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
        out[`${key}|${day}|${name}`] = at(key, lat, lng, now);
        shifts[`${key}|${day}|${name}`] = endShift(lat, lng, now);
        sunsets[`${key}|${day}|${name}`] = lastSunset(lat, lng, now);
      }
    }
  }
  const dawn = new Date('2026-10-16T03:30:00+06:00');
  out['no-place|dhaka|before-fajr'] = at('dhaka', 23.8103, 90.4125, dawn, false);
  shifts['no-place|dhaka|before-fajr'] = null;
  sunsets['no-place|dhaka|before-fajr'] = null;
  return { out, shifts, sunsets };
}

/**
 * Final ends the page shows since the record (owner, 2027-01-02), checked here and then taken out for the comparison:
 * ʿAṣr's is the day's sunset; ʿIshāʾ's is the Fajr that closes the night all day long, not only before dawn, unless
 * that is already its only end.
 */
function withoutNewFinalEnds(key: string, rows: unknown[][], recorded: unknown[][]): unknown[][] {
  const of = (id: string) => rows.find((r) => r[0] === id)!;
  return rows.map((r) => {
    if (r[0] === 'asr') {
      expect(r[4], `${key}: ʿAṣr ends at sunset`).toBe(of('sunset')[2]);
      return [...r.slice(0, 4), null];
    }
    if (r[0] === 'isha') {
      const fajr = of('tahajjud')[3];
      expect(r[4], `${key}: ʿIshāʾ ends at Fajr`).toBe(r[3] === fajr ? null : fajr);
      return [...r.slice(0, 4), recorded.find((w) => w[0] === 'isha')![4] === null ? null : fajr];
    }
    return r;
  });
}

describe('the day timeline, as recorded', () => {
  it('gives every recorded entry and instant', async () => {
    const { out: now, shifts, sunsets } = await record();
    const recorded = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, unknown[][]>;
    expect(Object.keys(recorded).length).toBeGreaterThan(4 * 3 * 12);
    expect(Object.keys(now).sort()).toEqual(Object.keys(recorded).sort());
    let moved = 0;
    for (const [key, value] of Object.entries(recorded)) {
      const fail = (m: string) => expect.fail(`${key}: ${m}`);
      const rows = withoutNewFinalEnds(key, now[key] as unknown[][], value);
      if (expectAsRecorded(rows, value, shifts[key]!, sunsets[key]!, fail) !== 0) moved++;
    }
    expect(moved).toBeGreaterThan(0);
  });
});
