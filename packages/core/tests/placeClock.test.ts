import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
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
  type SavedPlace,
} from '../src/placeClock.js';
import { getUserTimezoneOffset } from '../src/timezone.js';
import { configureCore, resetCoreForTests } from '../src/env.js';

// Every answer of v5.199.4, recorded before the file moved to packages/core, on a phone in Asia/Dhaka (the tests'
// zone): 12 places at 16 instants around clock changes, before and after the zone map loads, and what is stored.
// Core has no zone map of its own (the host brings one), so here the map knows exactly the recorded places; the
// website replays the same record with the real map (frontend/src/utils/placeClock.recorded.test.ts).
type Row<T> = T[];
interface Place {
  lat: number;
  lng: number;
  name: string;
  zone: string;
  cached: string | null;
  zoneOffset: Row<number | null>;
  offset: Row<number>;
  ymd: Row<string>;
}
const R = JSON.parse(
  readFileSync(new URL('./placeClock.recorded.json', import.meta.url), 'utf8')
) as {
  at: string[];
  days: string[];
  places: Record<string, Place>;
  estimate: Record<string, { zone: string | null; offset: Row<number>; ymd: Row<string> }>;
  saved: Record<
    string,
    {
      clockOffset: Row<number>;
      today: Row<string>;
      foreign: Row<string | null>;
      mismatch: Row<{ zone: string; key: string } | null>;
      noonTs: Row<number>;
      midnight: Row<string>;
      shortName: string;
    }
  >;
  noPlace: {
    clockOffset: Row<number>;
    today: Row<string>;
    foreign: Row<string | null>;
    noonTs: Row<number>;
    midnight: Row<string>;
  };
  storage: {
    cachedBeforeMap: { london: string | null; other: string | null };
    cachedUnknownZone: string | null;
    cachedBroken: string | null;
    readSavedPlace: [string | null, SavedPlace | null][];
    dismissed: { first: { zone: string; key: string }; stored: string; after: null };
  };
  pure: {
    addDays: [string, string[]][];
    weekday: [string, number][];
    ymdNoon: [string, string][];
    deviceYmd: [string, string][];
    shortName: [SavedPlace | null, string | null, string][];
    zoneOffset: [string, string, number | null][];
    deviceZone: string;
  };
};
const AT = R.at.map((s) => new Date(s));
const NS = [-400, -366, -365, -31, -1, 0, 1, 2, 30, 31, 365, 366];
const PLACES = Object.entries(R.places);
// JSON has no -0: the estimate for a place just west of Greenwich is -0 minutes, recorded as 0.
const num = (n: number) => n + 0;

class MemoryKv {
  private data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
  removeItem = (k: string) => void this.data.delete(k);
  clear = () => this.data.clear();
}

/** The recorded places and nothing else: a coordinate the record never looked up is a test bug. */
const recordedMap = (lat: number, lng: number): string => {
  const hit = PLACES.find(([, p]) => p.lat === lat && p.lng === lng);
  if (!hit) throw new Error(`no recorded zone for ${lat},${lng}`);
  return hit[1].zone;
};

let store: MemoryKv;
beforeEach(() => {
  store = new MemoryKv();
  configureCore({
    kv: store,
    t: (_key, defaultValue) => defaultValue,
    language: () => 'en',
    now: () => new Date(),
    loadZoneLookup: () => Promise.resolve(recordedMap),
  });
  resetZoneLookupForTests();
});
afterEach(() => {
  vi.useRealTimers();
  resetZoneLookupForTests();
  resetCoreForTests();
});

const save = (p: Place) =>
  store.setItem(
    'bustandeen_location',
    JSON.stringify(
      p.name
        ? { latitude: p.lat, longitude: p.lng, name: p.name }
        : { latitude: p.lat, longitude: p.lng }
    )
  );

describe('place clock, as recorded', () => {
  it('covers the whole record', () => {
    expect(PLACES).toHaveLength(12);
    expect(AT).toHaveLength(16);
    expect(R.days).toHaveLength(9);
  });

  it.each(PLACES)('%s before the zone map: the estimate', (key, p) => {
    const e = R.estimate[key]!;
    expect(placeZone(p.lat, p.lng)).toBe(e.zone);
    expect(AT.map((a) => num(placeOffsetMin(p.lat, p.lng, a)))).toEqual(e.offset);
    expect(AT.map((a) => placeYmd(p.lat, p.lng, a))).toEqual(e.ymd);
  });

  it.each(PLACES)('%s with the zone map', async (_key, p) => {
    await loadZoneLookup();
    expect(placeZone(p.lat, p.lng)).toBe(p.zone);
    expect(store.getItem('bustandeen_place_zone')).toBe(p.cached);
    expect(AT.map((a) => zoneOffsetMin(p.zone, a))).toEqual(p.zoneOffset);
    expect(AT.map((a) => placeOffsetMin(p.lat, p.lng, a))).toEqual(p.offset);
    expect(AT.map((a) => placeYmd(p.lat, p.lng, a))).toEqual(p.ymd);
  });

  it.each(PLACES)('%s saved', async (key, p) => {
    const s = R.saved[key]!;
    await loadZoneLookup();
    save(p);
    expect(AT.map((a) => placeClockOffsetMin(a))).toEqual(s.clockOffset);
    expect(AT.map((a) => placeToday(a))).toEqual(s.today);
    expect(AT.map((a) => foreignPlaceZone(a))).toEqual(s.foreign);
    expect(AT.map((a) => zoneMismatch(a))).toEqual(s.mismatch);
    expect(R.days.map((d) => placeNoonTs(d))).toEqual(s.noonTs);
    expect(R.days.map((d) => placeMidnight(d).toISOString())).toEqual(s.midnight);
    expect(placeShortName(readSavedPlace(), p.zone)).toBe(s.shortName);
    for (const [i, a] of AT.entries()) {
      vi.useFakeTimers({ now: a });
      expect(getUserTimezoneOffset(), R.at[i]).toBe(s.clockOffset[i]);
      vi.useRealTimers();
    }
  });

  it('without a saved place: the phone', async () => {
    await loadZoneLookup();
    const n = R.noPlace;
    expect(AT.map((a) => placeClockOffsetMin(a))).toEqual(n.clockOffset);
    expect(AT.map((a) => placeToday(a))).toEqual(n.today);
    expect(AT.map((a) => foreignPlaceZone(a))).toEqual(n.foreign);
    expect(AT.map((a) => zoneMismatch(a))).toEqual(n.foreign);
    expect(R.days.map((d) => placeNoonTs(d))).toEqual(n.noonTs);
    expect(R.days.map((d) => placeMidnight(d).toISOString())).toEqual(n.midnight);
  });

  it('serves a cached zone before the map loads, only for that exact place and a known zone', () => {
    const c = R.storage;
    store.setItem(
      'bustandeen_place_zone',
      JSON.stringify({ lat: 51.5074, lng: -0.1278, zone: 'Europe/London' })
    );
    expect(placeZone(51.5074, -0.1278)).toBe(c.cachedBeforeMap.london);
    expect(placeZone(51.5, -0.1278)).toBe(c.cachedBeforeMap.other);
    store.setItem(
      'bustandeen_place_zone',
      JSON.stringify({ lat: 51.5074, lng: -0.1278, zone: 'Mars/Olympus' })
    );
    expect(placeZone(51.5074, -0.1278)).toBe(c.cachedUnknownZone);
    store.setItem('bustandeen_place_zone', '{not json');
    expect(placeZone(51.5074, -0.1278)).toBe(c.cachedBroken);
  });

  it('reads a saved place only when it is whole', () => {
    for (const [stored, expected] of R.storage.readSavedPlace) {
      store.clear();
      if (stored !== null) store.setItem('bustandeen_location', stored);
      expect(readSavedPlace(), String(stored)).toEqual(expected);
    }
  });

  it('remembers a dismissed zone pair', async () => {
    const d = R.storage.dismissed;
    await loadZoneLookup();
    store.setItem('bustandeen_location', JSON.stringify({ latitude: 51.5074, longitude: -0.1278 }));
    const first = zoneMismatch(AT[0]);
    expect(first).toEqual(d.first);
    dismissZoneMismatch(first!.key);
    expect(store.getItem('bustandeen_zone_mismatch_dismissed')).toBe(d.stored);
    expect(zoneMismatch(AT[0])).toBe(d.after);
  });

  it('does plain date arithmetic the same', () => {
    for (const [ymd, out] of R.pure.addDays) {
      expect(
        NS.map((n) => addDaysYmd(ymd, n)),
        ymd
      ).toEqual(out);
    }
    for (const [ymd, day] of R.pure.weekday) expect(weekdayOfYmd(ymd), ymd).toBe(day);
    for (const [ymd, noon] of R.pure.ymdNoon) expect(ymdNoon(ymd).toISOString(), ymd).toBe(noon);
    for (const [at, ymd] of R.pure.deviceYmd) expect(deviceYmd(new Date(at)), at).toBe(ymd);
    for (const [loc, zone, name] of R.pure.shortName) expect(placeShortName(loc, zone)).toBe(name);
    for (const [zone, at, off] of R.pure.zoneOffset) {
      expect(zoneOffsetMin(zone, new Date(at)), zone).toBe(off);
    }
    expect(deviceZone()).toBe(R.pure.deviceZone);
  });
});
