import { readFileSync, writeFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getDayRuling } from './fastingRules.js';
import { resolveHijriDay } from '@bustandeen/core';
import { getRamadanWindow } from './ramadan.js';
import { specialDayIds } from './specialDayRules.js';
import {
  HIJRI_COUNTRY_KEY,
  MOON_SIGHTING_KEY,
  type HijriDate,
  type MoonSightingRecord,
} from './islamicCalendar.js';
import { MemoryStorage } from '../test/memoryStorage.js';

// Every answer of v5.208.0 for which fasting day it is, the special days and the Ramadan window, recorded before the
// rules move to packages/core (P7-01). Golden vectors: packages/core/fixtures/fasting.json, which core replays and the
// native app replays on Hermes. RECORD=1 writes the file (then run prettier on it; the test compares parsed JSON).
//   day: getDayRuling for no Hijri date and every Hijri month and day (1 to 30), on every weekday.
//     [hijriMonth, hijriDay, weekday, level, haram id, recommended ids, caution ids]
//   special: specialDayIds on the same grid. [hijriMonth, hijriDay, weekday, ids]
//   ramadan: getRamadanWindow at noon on every day from 15 Dec 2026 to 15 Apr 2027 (no saved place, a phone in
//     Asia/Dhaka), for each Hijri setting. [fast date, active, today's number, first date, days, days until, year]
//     The window's days are consecutive dates numbered from 1, odd when the number is odd, last ten from 21.
//   certain (new in core 0.12.0, not on the website before): resolveHijriDay for every day from 1 Feb to 15 Mar 2027
//     in each case, with whether the day is known or forecast. [day, hijriYear, hijriMonth, hijriDay, certain]
// Records are fixtures, not real committee decisions (the first has the shape of Bangladesh's Jumada al-Ula 1448).
const FILE = new URL('../../../packages/core/fixtures/fasting.json', import.meta.url);

const rec = (hijriYear: number, hijriMonth: number, startDate: string): MoonSightingRecord => ({
  id: `BD-${hijriYear}-${hijriMonth}`,
  country: 'BD',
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
const LATE = rec(1448, 5, '2026-10-13');
const auto = (name: string, records: MoonSightingRecord[]): Case => ({
  name,
  manual: false,
  userOffset: 0,
  country: 'BD',
  records,
});
const CASES: Case[] = [
  auto('Umm al-Qura alone', []),
  auto('a late record carried forward', [LATE]),
  auto('Ramadan announced late, Shawwal not yet', [LATE, rec(1448, 9, '2027-02-09')]),
  auto('Ramadan of 30 days announced', [
    LATE,
    rec(1448, 9, '2027-02-09'),
    rec(1448, 10, '2027-03-11'),
  ]),
  { name: 'user -1', manual: true, userOffset: -1, country: 'BD', records: [LATE] },
];
const RAMADAN_FROM = '2026-12-15';
const RAMADAN_TO = '2027-04-15';

// A neutral week: 15 Mar 2026 is a Sunday. The Hijri date is given, so only the weekday matters.
const weekdayDate = (weekday: number) => new Date(2026, 2, 15 + weekday, 12);
const hijri = (month: number, day: number): HijriDate => ({
  year: 1448,
  month,
  day,
  monthName: '',
  weekday: 0,
});
const nextDay = (d: string) =>
  new Date(Date.parse(`${d}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);

let store: MemoryStorage;
beforeEach(() => {
  store = new MemoryStorage();
  vi.stubGlobal('localStorage', store);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function store_(c: Case) {
  store.clear();
  store.setItem('bustandeen_hijri_offset', String(c.userOffset));
  store.setItem('bustandeen_hijri_manual', c.manual ? '1' : '0');
  if (c.country) store.setItem(HIJRI_COUNTRY_KEY, c.country);
  store.setItem(MOON_SIGHTING_KEY, JSON.stringify(c.records));
}

function record() {
  const grid: [number | null, number | null][] = [[null, null]];
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= 30; d++) grid.push([m, d]);

  const day: unknown[] = [];
  const special: unknown[] = [];
  for (const [m, d] of grid) {
    const h = m === null || d === null ? null : hijri(m, d);
    for (let weekday = 0; weekday < 7; weekday++) {
      const r = getDayRuling(weekdayDate(weekday), h);
      day.push([
        m,
        d,
        weekday,
        r.level,
        r.haram?.id ?? null,
        r.recommended.map((x) => x.id),
        r.cautions.map((x) => x.id),
      ]);
      special.push([m, d, weekday, specialDayIds(h, weekday)]);
    }
  }

  const ramadan = CASES.map((c) => {
    const rows: unknown[] = [];
    for (let today = RAMADAN_FROM; today <= RAMADAN_TO; today = nextDay(today)) {
      store_(c);
      vi.useFakeTimers({ now: new Date(`${today}T12:00:00`) });
      const w = getRamadanWindow();
      vi.useRealTimers();
      // The days are consecutive and numbered from 1 (checked here, recorded as first date and length).
      w.days.forEach((x, i) => {
        expect(x.dayNumber).toBe(i + 1);
        expect(x.isOdd).toBe((i + 1) % 2 === 1);
        expect(x.isLastTen).toBe(i + 1 >= 21);
        if (i > 0) expect(x.date).toBe(nextDay(w.days[i - 1]!.date));
      });
      rows.push([
        today,
        w.active,
        w.todayNumber,
        w.days[0]?.date ?? null,
        w.days.length,
        w.daysUntil,
        w.hijriYear,
      ]);
    }
    return { ...c, rows };
  });

  const certain = CASES.map((c) => {
    const rows: unknown[] = [];
    for (let day = '2027-02-01'; day <= '2027-03-15'; day = nextDay(day)) {
      const s = resolveHijriDay({ ...c, day });
      rows.push([day, s.hijri.year, s.hijri.month, s.hijri.day, s.certain]);
    }
    return { name: c.name, rows };
  });

  return {
    about:
      'Golden vectors for the fasting day, the special days and the Ramadan window (@bustandeen/core fasting.ts and ' +
      'specialDays.ts), recorded from the website v5.208.0 on Node in Asia/Dhaka. day: [hijriMonth, hijriDay, weekday ' +
      '(0 = Sunday), level, haram id, recommended ids, caution ids] from fastingDay; null Hijri = unknown. special: ' +
      '[hijriMonth, hijriDay, weekday, ids] from specialDayIds. ramadan: rows = [fast date, active, day number, first ' +
      "date, number of days, days until, Hijri year] from ramadanWindow with each case's Hijri inputs. Records are " +
      'fixtures, not real committee decisions. certain (core 0.12.0): rows = [day, hijriYear, hijriMonth, hijriDay, ' +
      "certain] from resolveHijriDay with each ramadan case's inputs (same order).",
    zone: 'Asia/Dhaka',
    day,
    special,
    ramadan,
    certain,
  };
}

describe('the fasting day, special days and Ramadan window, as recorded', () => {
  it('gives every recorded answer', { timeout: 120_000 }, () => {
    const now = record();
    if (process.env.RECORD === '1') writeFileSync(FILE, JSON.stringify(now) + '\n');
    const recorded = JSON.parse(readFileSync(FILE, 'utf8')) as typeof now;
    expect(recorded.ramadan).toHaveLength(CASES.length);
    expect(now).toEqual(recorded);
  });
});
