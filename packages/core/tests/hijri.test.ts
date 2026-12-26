import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clampOffset,
  resolveHijriDay,
  resolveHijriToday,
  ummAlQura,
  type HijriDaySource,
  type MoonSightingRecord,
} from '../src/hijriOffset.js';
import {
  PROFILE_COUNTRY_CODES,
  autoHijriCountry,
  countryCodeFromName,
} from '../src/hijriCountry.js';
import { loadZoneLookup, resetZoneLookupForTests } from '../src/placeClock.js';
import { configureCore, resetCoreForTests, type KeyValueStore } from '../src/env.js';

// The golden vectors (fixtures/hijri.json), recorded from the website v5.202.1 before the Hijri date moved here
// (frontend/src/utils/hijri.recorded.test.ts, which also rewrites them with RECORD=1). The native app replays the same
// file on Hermes. Core has no zone map of its own, so here the map knows Dhaka only.
interface Inputs {
  name: string;
  manual: boolean;
  userOffset: number;
  country: string | null;
  records: MoonSightingRecord[];
}
type Answer = [number, number, number, number, HijriDaySource['source'], string | null];
interface Fixture {
  zone: string;
  resolve: (Inputs & { days: [string, ...Answer][] })[];
  country: [string | null, string | null][];
  today: (Inputs & {
    place: { latitude: number; longitude: number } | null;
    rows: [number, string, ...Answer][];
  })[];
}
const fixture = JSON.parse(
  readFileSync(new URL('../fixtures/hijri.json', import.meta.url), 'utf8')
) as Fixture;

const answer = (s: HijriDaySource): Answer => [
  s.hijri.year,
  s.hijri.month,
  s.hijri.day,
  s.offset,
  s.source,
  s.record?.id ?? null,
];

const recordedMap = (lat: number, lng: number): string => {
  if (lat === 23.8103 && lng === 90.4125) return 'Asia/Dhaka';
  throw new Error(`no recorded zone for ${lat},${lng}`);
};
class MemoryKv implements KeyValueStore {
  private data = new Map<string, string>();
  getItem = (k: string) => this.data.get(k) ?? null;
  setItem = (k: string, v: string) => void this.data.set(k, v);
  removeItem = (k: string) => void this.data.delete(k);
  clear = () => this.data.clear();
}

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
  resetZoneLookupForTests();
  resetCoreForTests();
});

describe('the Hijri date, as recorded on the website', () => {
  it('is recorded on a phone in the tests zone', () => {
    expect(fixture.zone).toBe('Asia/Dhaka');
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(fixture.zone);
  });

  it('gives every recorded day in every case', () => {
    expect(fixture.resolve).toHaveLength(18);
    for (const c of fixture.resolve) {
      expect(c.days).toHaveLength(181);
      for (const [day, ...recorded] of c.days) {
        expect(answer(resolveHijriDay({ ...c, day })), `${c.name} ${day}`).toEqual(recorded);
      }
    }
  });

  it('gives the recorded country for every profile country', () => {
    expect(fixture.country.length).toBeGreaterThan(0);
    for (const [name, code] of fixture.country) {
      expect(autoHijriCountry(name), String(name)).toBe(code);
    }
  });

  it('gives the recorded Hijri date of the Islamic day at every recorded moment', async () => {
    await loadZoneLookup();
    expect(fixture.today).toHaveLength(3);
    for (const c of fixture.today) {
      store.clear();
      if (c.place) store.setItem('bustandeen_location', JSON.stringify(c.place));
      expect(c.rows).toHaveLength(144);
      for (const [at, , ...recorded] of c.rows) {
        expect(answer(resolveHijriToday(c, new Date(at))), `${c.name} ${at}`).toEqual(recorded);
      }
    }
  });

  it('turns the Islamic day at Maghrib, as recorded', async () => {
    await loadZoneLookup();
    const late = fixture.today[0];
    store.setItem('bustandeen_location', JSON.stringify(late.place));
    const days = new Set(late.rows.map((r) => r[1]));
    // Three nights from 7 Feb 2027 00:00 UTC (06:00 in Dhaka): four Islamic days, 1 Ramadan from Maghrib on 8 Feb.
    expect([...days]).toEqual(['2027-02-07', '2027-02-08', '2027-02-09', '2027-02-10']);
    const first = late.rows.find((r) => r[4] === 1 && r[3] === 9);
    expect(first && new Date(first[0]).toISOString()).toBe('2027-02-08T12:00:00.000Z');
  });
});

describe("the person's own offset (core 0.13.0: up to two days)", () => {
  const own = (day: string, userOffset: number) =>
    resolveHijriDay({ manual: true, userOffset, country: 'BD', records: [], day });

  it('keeps -2 to +2 and reads anything else as no shift', () => {
    expect([-2, -1, 0, 1, 2].map(clampOffset)).toEqual([-2, -1, 0, 1, 2]);
    for (const n of [-3, 3, 1.5, -0.5, NaN, Infinity]) expect(clampOffset(n), String(n)).toBe(0);
  });

  it('moves 1 Ramadan and Eid 1448 by two days either way, and is certain', () => {
    // Umm al-Qura: 1 Ramadan = 8 Feb 2027, 1 Shawwal = 9 Mar 2027 (a Ramadan of 29 days)
    const first = { year: 1448, month: 9, day: 1 };
    const eid = { year: 1448, month: 10, day: 1 };
    expect(own('2027-02-10', -2)).toMatchObject({ hijri: first, offset: -2, certain: true });
    expect(own('2027-02-06', 2)).toMatchObject({ hijri: first, offset: 2, certain: true });
    expect(own('2027-03-11', -2).hijri).toEqual(eid);
    expect(own('2027-03-07', 2).hijri).toEqual(eid);
    // The day before each: 30 Sha'ban (a month of 30) and 29 Ramadan (a month of 29)
    expect(own('2027-02-09', -2).hijri).toEqual({ year: 1448, month: 8, day: 30 });
    expect(own('2027-03-10', -2).hijri).toEqual({ year: 1448, month: 9, day: 29 });
  });
});

describe('the Hijri helpers', () => {
  it('reads country names case and space insensitively', () => {
    expect(countryCodeFromName(' bangladesh ')).toBe('BD');
    expect(countryCodeFromName('')).toBeNull();
    expect(countryCodeFromName(null)).toBeNull();
    expect(countryCodeFromName('Narnia')).toBeNull();
  });

  it('maps every name of the profile list to its ISO code, the UK to GB as its records use', () => {
    expect(Object.keys(PROFILE_COUNTRY_CODES)).toHaveLength(59);
    for (const [name, code] of Object.entries(PROFILE_COUNTRY_CODES)) {
      expect(code, name).toMatch(/^[A-Z]{2}$/);
      expect(countryCodeFromName(name), name).toBe(code);
    }
    expect(countryCodeFromName('United Kingdom')).toBe('GB');
    // The browser's spellings a pre-filled profile can hold (from the saved place's name)
    expect(countryCodeFromName('Türkiye')).toBe('TR');
    expect(countryCodeFromName('Bosnia & Herzegovina')).toBe('BA');
    expect(countryCodeFromName('Palestinian Territories')).toBe('PS');
  });

  it('gives the same countries with no Intl.DisplayNames (Hermes)', async () => {
    const names = [
      ...Object.keys(PROFILE_COUNTRY_CODES),
      'Türkiye',
      'Narnia',
      '',
      null,
      ...fixture.country.map((c) => c[0]),
    ];
    const withIntl = names.map((n) => [n, countryCodeFromName(n), autoHijriCountry(n)]);
    const realIntl = Intl;
    vi.stubGlobal(
      'Intl',
      new Proxy(realIntl, { get: (t, k) => (k === 'DisplayNames' ? undefined : Reflect.get(t, k)) })
    );
    vi.resetModules();
    try {
      expect(Intl.DisplayNames).toBeUndefined();
      // A fresh copy of the module, so its map is built with no Intl.DisplayNames
      const freshEnv = await import('../src/env.js');
      freshEnv.configureCore({
        kv: store,
        t: (_key, defaultValue) => defaultValue,
        language: () => 'en',
        now: () => new Date(),
        loadZoneLookup: () => Promise.resolve(recordedMap),
      });
      const fresh = await import('../src/hijriCountry.js');
      const without = names.map((n) => [
        n,
        fresh.countryCodeFromName(n),
        fresh.autoHijriCountry(n),
      ]);
      expect(without).toEqual(withIntl);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('caches Umm al-Qura per day without sharing answers between days', () => {
    expect(ummAlQura('2027-02-08')).toEqual({ year: 1448, month: 9, day: 1 });
    expect(ummAlQura('2027-02-08')).toBe(ummAlQura('2027-02-08'));
    expect(ummAlQura('2027-02-07')).toEqual({ year: 1448, month: 8, day: 30 });
  });
});
