import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  counterDay,
  counterDayRange,
  fastDate,
  getIslamicDay,
  nightDate,
  openPrayerDate,
  prayerDate,
  type DayStartMode,
} from '../src/dayModel.js';
import {
  getDayStartMode,
  getFajrTime,
  getMaghribTime,
  getTrackingDay,
  getTrackingDayDaysBack,
  getTrackingDayMiddayTs,
  getTrackingDayMiddayTsDaysBack,
  isNewTrackingDay,
  setDayStartModeLocal,
} from '../src/trackingDay.js';
import { loadZoneLookup, resetZoneLookupForTests } from '../src/placeClock.js';
import { configureCore, resetCoreForTests, type KeyValueStore } from '../src/env.js';

// Every answer of v5.200.0 for the five days and the tracking day, recorded before they move to packages/core, on a
// phone in Asia/Dhaka (the tests' zone): 7 saved places (and none) every hour over 3 days around 4 dates
// (a clock change in each hemisphere, both solstices), each of the five days and the counter day in every mode, the
// tracking day and its middays, and each counter day's range. Core has no zone map of its own, so here the map knows
// the recorded places only; the website replays the same record with the real map
// (frontend/src/utils/dayModel.recorded.test.ts, which also rewrites it with RECORD=1).
const FILE = new URL('./dayModel.recorded.json', import.meta.url);

const PLACES: Record<string, [number, number] | null> = {
  none: null,
  dhaka: [23.8103, 90.4125],
  london: [51.5074, -0.1278],
  newYork: [40.7128, -74.006],
  apia: [-13.8333, -171.7667],
  reykjavik: [64.1466, -21.9426],
  tromso: [69.6492, 18.9553],
  auckland: [-36.8485, 174.7633],
};
const STARTS = [
  '2026-03-27T12:00:00Z',
  '2026-04-04T12:00:00Z',
  '2026-06-20T00:00:00Z',
  '2026-12-20T00:00:00Z',
];
const MODES: DayStartMode[] = ['fajr', 'midnight', 'maghrib'];
const ms = (d: Date | null) => (d ? (Number.isNaN(d.getTime()) ? 'NaN' : d.getTime()) : null);

const ZONES: Record<string, string> = {
  '23.8103,90.4125': 'Asia/Dhaka',
  '51.5074,-0.1278': 'Europe/London',
  '40.7128,-74.006': 'America/New_York',
  '-13.8333,-171.7667': 'Pacific/Apia',
  '64.1466,-21.9426': 'Atlantic/Reykjavik',
  '69.6492,18.9553': 'Europe/Oslo',
  '-36.8485,174.7633': 'Pacific/Auckland',
};
const recordedMap = (lat: number, lng: number): string => {
  const zone = ZONES[`${lat},${lng}`];
  if (!zone) throw new Error(`no recorded zone for ${lat},${lng}`);
  return zone;
};

class MemoryKv implements KeyValueStore {
  private data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
  removeItem = (k: string) => void this.data.delete(k);
  clear = () => this.data.clear();
}
const bind = (kv: KeyValueStore) =>
  configureCore({
    kv,
    t: (_key, defaultValue) => defaultValue,
    language: () => 'en',
    now: () => new Date(),
    loadZoneLookup: () => Promise.resolve(recordedMap),
  });

let store: MemoryKv;
beforeEach(() => {
  store = new MemoryKv();
  bind(store);
  resetZoneLookupForTests();
});
afterEach(() => {
  vi.useRealTimers();
  resetZoneLookupForTests();
  resetCoreForTests();
});

async function record() {
  await loadZoneLookup();
  const out: Record<string, unknown> = {};
  for (const [key, ll] of Object.entries(PLACES)) {
    for (const start of STARTS) {
      store.clear();
      if (ll)
        store.setItem('bustandeen_location', JSON.stringify({ latitude: ll[0], longitude: ll[1] }));
      const rows: unknown[] = [];
      const days = new Set<string>();
      const t0 = new Date(start).getTime();
      for (let at = t0; at < t0 + 72 * 3_600_000; at += 60 * 60_000) {
        const now = new Date(at);
        const counters = MODES.map((m) => counterDay(m, now));
        counters.forEach((d) => days.add(d));
        const tracking = MODES.map((m) => {
          setDayStartModeLocal(m);
          return [getTrackingDay(now), getTrackingDayMiddayTs(now)];
        });
        store.removeItem('bustandeen_day_start_mode');
        rows.push([
          at,
          prayerDate(now),
          openPrayerDate(now),
          fastDate(now),
          nightDate(now),
          getIslamicDay(now),
          counters,
          tracking,
          ms(getFajrTime(now)),
          ms(getMaghribTime(now)),
        ]);
      }
      const ranges = Object.fromEntries(
        [...days].sort().map((d) => [
          d,
          MODES.map((m) => {
            const r = counterDayRange(m, d);
            return [ms(r.start), ms(r.end)];
          }),
        ])
      );
      out[`${key}|${start}`] = { rows, ranges };
    }
  }

  store.clear();
  store.setItem('bustandeen_location', JSON.stringify({ latitude: 51.5074, longitude: -0.1278 }));
  store.setItem('bustandeen_day_start_mode', 'fajr');
  const back = new Date('2026-03-29T00:30:00Z');
  out.daysBack = [0, 1, 2, 7, 40].map((n) => [
    getTrackingDayDaysBack(n, back),
    getTrackingDayMiddayTsDaysBack(n, back),
  ]);

  store.clear();
  const modes: [string | null, string][] = [];
  for (const v of [null, 'fajr', 'midnight', 'maghrib', 'Fajr', 'sunrise', '']) {
    store.clear();
    if (v !== null) store.setItem('bustandeen_day_start_mode', v);
    modes.push([v, getDayStartMode()]);
  }
  out.modes = modes;

  store.clear();
  store.setItem('bustandeen_location', JSON.stringify({ latitude: 23.8103, longitude: 90.4125 }));
  vi.useFakeTimers({ now: new Date('2026-06-21T22:30:00Z') });
  out.isNew = ['2026-06-21', '2026-06-22', null, ''].map((d) => isNewTrackingDay(d));
  vi.useRealTimers();

  const blocked = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  };
  bind(blocked);
  setDayStartModeLocal('maghrib');
  const at = new Date('2026-06-21T22:30:00Z');
  out.blocked = [
    getDayStartMode(),
    getTrackingDay(at),
    prayerDate(at),
    getIslamicDay(at),
    ms(getFajrTime(at)),
  ];
  return out;
}

describe('the five days and the tracking day, as recorded', () => {
  it('give every recorded answer', { timeout: 60_000 }, async () => {
    const now = await record();
    const recorded = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, unknown>;
    expect(Object.keys(recorded)).toHaveLength(8 * 4 + 4);
    for (const [key, value] of Object.entries(recorded)) expect(now[key], key).toEqual(value);
  });
});
