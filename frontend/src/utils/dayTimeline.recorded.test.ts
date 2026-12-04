import { readFileSync, writeFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calcPrayerTimes,
  calcPrayerTimesForDay,
  loadZoneLookup,
  resetZoneLookupForTests,
} from '@bustandeen/core';
import { buildTimeline, type TLEntry } from '../components/prayerTimes/timeline.js';
import { MemoryStorage } from '../test/memoryStorage.js';

// Every time the Prayer Times page's day timeline showed in v5.200.2, recorded before its window-time math moved to
// packages/core (dayTimeline.ts), on a phone in Asia/Dhaka (the tests' zone): Dhaka, London, Reykjavik and Tromso on
// an equinox and both solstices, every 3 hours over 36 hours (so after midnight before Fajr, midday, after Maghrib,
// and hours when the place's date is not the phone's), plus named moments and one without a saved place. Only ids,
// kinds and instants are recorded: the words stay on the website. Core replays the same file
// (packages/core/tests/dayTimeline.test.ts). RECORD=1 writes it.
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

async function record() {
  await loadZoneLookup();
  const out: Record<string, unknown> = {};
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
      }
      const day0 = calcPrayerTimesForDay(lat, lng, day);
      const named: [string, Date, number][] = [
        ['before-fajr', day0.fajr, -60],
        ['midday', day0.dhuhr, 60],
        ['after-maghrib', day0.maghrib, 30],
      ];
      for (const [name, base, min] of named) {
        if (Number.isNaN(base.getTime())) continue;
        out[`${key}|${day}|${name}`] = at(key, lat, lng, new Date(base.getTime() + min * 60_000));
      }
    }
  }
  const dawn = new Date('2026-10-16T03:30:00+06:00');
  out['no-place|dhaka|before-fajr'] = at('dhaka', 23.8103, 90.4125, dawn, false);
  return out;
}

describe('the day timeline, as recorded', () => {
  it('gives every recorded entry and instant', async () => {
    const now = await record();
    if (process.env.RECORD === '1') writeFileSync(FILE, JSON.stringify(now) + '\n');
    const recorded = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, unknown>;
    expect(Object.keys(recorded).length).toBeGreaterThan(4 * 3 * 12);
    expect(Object.keys(now).sort()).toEqual(Object.keys(recorded).sort());
    for (const [key, value] of Object.entries(recorded)) expect(now[key], key).toEqual(value);
  });
});
