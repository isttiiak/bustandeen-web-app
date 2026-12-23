import { readFileSync, writeFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getIslamicDay, loadZoneLookup, resetZoneLookupForTests, ymdNoon } from '@bustandeen/core';
import { resolveHijriDay, type MoonSightingRecord } from './hijriOffset.js';
import { autoHijriCountry } from './hijriCountry.js';
import {
  HIJRI_COUNTRY_KEY,
  MOON_SIGHTING_KEY,
  getHijriOffsetSource,
  getHijriToday,
} from './islamicCalendar.js';
import { MemoryStorage } from '../test/memoryStorage.js';

// Every answer of v5.202.1 for the Hijri date, recorded before the rule moves to packages/core, on a phone in
// Asia/Dhaka (the tests' zone). Golden vectors: packages/core/fixtures/hijri.json (inputs and answers), which the
// native app replays on Hermes. RECORD=1 writes the file (then run prettier on it; the test compares parsed JSON).
//   resolve: resolveHijriDay for every day from 1 Nov 2026 to 30 Apr 2027 (Umm al-Qura 1448: 1 Sha'ban = 9 Jan,
//     1 Ramadan = 8 Feb, 1 Shawwal = 9 Mar, Ramadan 29 days) with no record, a record on time, a late, two days late
//     and early record, a 30th day, the user's -2 to +2 (±2 since core 0.13.0), records that contradict each other, a record too far from
//     Umm al-Qura, and another country's record. The records are fixtures, not real committee decisions.
//   country: autoHijriCountry for profile country names, with no saved place. Rerecorded with core 0.11.0 (v5.202.3),
//     whose static name table replaced Intl.DisplayNames: "United Kingdom" is GB (was UK), and new names were added.
//   today: the Hijri date of the Islamic day (from Maghrib at the saved place) every 30 minutes around 1 Ramadan.
const FILE = new URL('../../../packages/core/fixtures/hijri.json', import.meta.url);

const rec = (
  hijriYear: number,
  hijriMonth: number,
  startDate: string,
  country = 'BD',
  id = `${country}-${hijriYear}-${hijriMonth}`
): MoonSightingRecord => ({
  id,
  country,
  hijriYear,
  hijriMonth,
  startDate,
  effectiveFrom: startDate,
  offset: 0,
  note: 'fixture',
});

interface Case {
  name: string;
  manual: boolean;
  userOffset: number;
  country: string | null;
  records: MoonSightingRecord[];
}
const auto = (
  name: string,
  records: MoonSightingRecord[],
  country: string | null = 'BD'
): Case => ({
  name,
  manual: false,
  userOffset: 0,
  country,
  records,
});
const manual = (name: string, userOffset: number, records: MoonSightingRecord[]): Case => ({
  name,
  manual: true,
  userOffset,
  country: 'BD',
  records,
});

const RAMADAN_LATE = rec(1448, 9, '2027-02-09');
const CASES: Case[] = [
  auto('no record', []),
  auto('no country', [RAMADAN_LATE], null),
  auto("another country's record", [RAMADAN_LATE], 'GB'),
  auto('record on time', [rec(1448, 9, '2027-02-08')]),
  auto('late record', [RAMADAN_LATE]),
  auto('two days late', [rec(1448, 9, '2027-02-10')]),
  auto('early record', [rec(1448, 9, '2027-02-07')]),
  // Listed newest first: the rule sorts them.
  auto('a 30th day (Ramadan of 30 days)', [
    rec(1448, 10, '2027-03-10'),
    rec(1448, 9, '2027-02-08'),
  ]),
  auto('late months in a row', [
    rec(1448, 10, '2027-03-10'),
    rec(1448, 9, '2027-02-09'),
    rec(1448, 8, '2027-01-10'),
  ]),
  manual('user -1 (wins over the record)', -1, [RAMADAN_LATE]),
  manual('user +1 (wins over the record)', 1, [RAMADAN_LATE]),
  manual('user -2 (wins over the record)', -2, [RAMADAN_LATE]),
  manual('user +2 (wins over the record)', 2, [RAMADAN_LATE]),
  manual('user offset out of range', 3, [RAMADAN_LATE]),
  auto('contradiction: two starts for one month', [
    rec(1448, 9, '2027-02-08', 'BD', 'BD-1448-9-a'),
    rec(1448, 9, '2027-02-09', 'BD', 'BD-1448-9-b'),
  ]),
  auto('contradiction: a month of 28 days', [RAMADAN_LATE, rec(1448, 10, '2027-03-09')]),
  auto('contradiction: late then early', [rec(1448, 8, '2027-01-10'), rec(1448, 9, '2027-02-07')]),
  auto('record too far from Umm al-Qura (ignored)', [rec(1448, 9, '2027-02-20')]),
];
const FIRST_DAY = '2026-11-01';
const LAST_DAY = '2027-04-30';

const COUNTRY_NAMES: (string | null)[] = [
  'Bangladesh',
  ' bangladesh ',
  'BANGLADESH',
  'United Kingdom',
  'Saudi Arabia',
  'Pakistan',
  'Malaysia',
  'United States',
  // Added with core 0.11.0: the profile list's names Intl spells differently, and those spellings
  'Bosnia and Herzegovina',
  'Palestine',
  'Turkey',
  'United Arab Emirates',
  'Bosnia & Herzegovina',
  'Palestinian Territories',
  'Türkiye',
  'Narnia',
  '',
  null,
];

const DHAKA = { latitude: 23.8103, longitude: 90.4125 };
const TODAY_FROM = '2027-02-07T00:00:00Z';
const TODAY_HOURS = 72;

const nextDay = (d: string) =>
  new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const row = (s: ReturnType<typeof resolveHijriDay>) => [
  s.hijri.year,
  s.hijri.month,
  s.hijri.day,
  s.offset,
  s.source,
  s.record?.id ?? null,
];

let store: MemoryStorage;
beforeEach(() => {
  store = new MemoryStorage();
  vi.stubGlobal('localStorage', store);
  resetZoneLookupForTests();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  resetZoneLookupForTests();
});

/** Stores a case as the website does: Automatic or the user's own offset, the country and the cached records. */
function store_(c: Case) {
  store.clear();
  store.setItem('bustandeen_hijri_offset', String(c.userOffset));
  store.setItem('bustandeen_hijri_manual', c.manual ? '1' : '0');
  if (c.country) store.setItem(HIJRI_COUNTRY_KEY, c.country);
  store.setItem(MOON_SIGHTING_KEY, JSON.stringify(c.records));
}

async function record() {
  await loadZoneLookup();
  const resolve = CASES.map((c) => {
    const days: unknown[] = [];
    for (let day = FIRST_DAY; day <= LAST_DAY; day = nextDay(day)) {
      const s = resolveHijriDay({ ...c, day });
      // The website's own path (storage -> islamicCalendar) gives the same answer.
      store_(c);
      expect(getHijriOffsetSource(ymdNoon(day))).toEqual(s);
      days.push([day, ...row(s)]);
    }
    return { ...c, days };
  });

  store.clear();
  const country = COUNTRY_NAMES.map((name) => [name, autoHijriCountry(name)]);

  const today = [
    { name: 'Dhaka, late record', place: DHAKA, c: CASES[4] },
    { name: 'Dhaka, user +1', place: DHAKA, c: CASES[10] },
    { name: 'no saved place, late record', place: null, c: CASES[4] },
  ].map(({ name, place, c }) => {
    const rows: unknown[] = [];
    const t0 = Date.parse(TODAY_FROM);
    for (let at = t0; at < t0 + TODAY_HOURS * 3_600_000; at += 30 * 60_000) {
      store_(c);
      if (place) store.setItem('bustandeen_location', JSON.stringify(place));
      vi.useFakeTimers({ now: new Date(at) });
      const islamicDay = getIslamicDay();
      const h = getHijriToday();
      const s = getHijriOffsetSource(ymdNoon(islamicDay));
      vi.useRealTimers();
      expect(h && [h.year, h.month, h.day]).toEqual([s.hijri.year, s.hijri.month, s.hijri.day]);
      rows.push([at, islamicDay, ...row(s)]);
    }
    return {
      name,
      place,
      manual: c.manual,
      userOffset: c.userOffset,
      country: c.country,
      records: c.records,
      rows,
    };
  });

  return {
    about:
      'Golden vectors for the Hijri date (@bustandeen/core hijriOffset.ts and hijriCountry.ts), recorded from the ' +
      'website v5.202.1 on Node in Asia/Dhaka (country: v5.202.3, core 0.11.0; the user -2 and +2: v5.209.0, core 0.13.0). resolve: days = [day, hijriYear, hijriMonth, hijriDay, offset, ' +
      'source, record id] from resolveHijriDay({manual, userOffset, country, records, day}). country: [profile ' +
      'country, autoHijriCountry] with no saved place on a phone in Asia/Dhaka. today: rows = [instant ms, Islamic ' +
      'day, hijriYear, hijriMonth, hijriDay, offset, source, record id] for the place saved (or none) at that ' +
      'instant, from resolveHijriToday. Records are fixtures, not real committee decisions.',
    zone: 'Asia/Dhaka',
    resolve,
    country,
    today,
  };
}

describe('the Hijri date, as recorded', () => {
  it('gives every recorded answer', { timeout: 60_000 }, async () => {
    const now = await record();
    if (process.env.RECORD === '1') writeFileSync(FILE, JSON.stringify(now) + '\n');
    const recorded = JSON.parse(readFileSync(FILE, 'utf8')) as typeof now;
    expect(recorded.resolve).toHaveLength(CASES.length);
    expect(now).toEqual(recorded);
  });
});
