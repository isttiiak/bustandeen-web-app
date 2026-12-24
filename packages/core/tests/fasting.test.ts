import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { announcedHaramDays, fastingDay, haramFast, ramadanWindow } from '../src/fasting.js';
import { specialDayIds } from '../src/specialDays.js';
import { resolveHijriDay, type MoonSightingRecord } from '../src/hijriOffset.js';

// The golden vectors (fixtures/fasting.json), recorded from the website v5.208.0 before the fasting rules moved here
// (frontend/src/utils/fasting.recorded.test.ts, which also rewrites them with RECORD=1). The native app replays the
// same file on Hermes.
interface Inputs {
  name: string;
  manual: boolean;
  userOffset: number;
  country: string | null;
  records: MoonSightingRecord[];
}
type DayRow = [number | null, number | null, number, string, string | null, string[], string[]];
type SpecialRow = [number | null, number | null, number, string[]];
type RamadanRow = [string, boolean, number | null, string | null, number, number, number | null];
interface Fixture {
  zone: string;
  day: DayRow[];
  special: SpecialRow[];
  ramadan: (Inputs & { rows: RamadanRow[] })[];
  certain: { name: string; rows: [string, number, number, number, boolean][] }[];
}
const fixture = JSON.parse(
  readFileSync(new URL('../fixtures/fasting.json', import.meta.url), 'utf8')
) as Fixture;

const hijriOf = (m: number | null, d: number | null) =>
  m === null || d === null ? null : { month: m, day: d };

describe('the fasting day, special days and Ramadan window, as recorded on the website', () => {
  it('gives every recorded fasting day', () => {
    expect(fixture.day).toHaveLength(361 * 7);
    for (const [m, d, weekday, ...recorded] of fixture.day) {
      const r = fastingDay(hijriOf(m, d), weekday);
      expect([r.level, r.haram, r.recommended, r.cautions], `${m}/${d} ${weekday}`).toEqual(
        recorded
      );
    }
  });

  it('gives every recorded special day', () => {
    expect(fixture.special).toHaveLength(361 * 7);
    for (const [m, d, weekday, ids] of fixture.special) {
      expect(specialDayIds(hijriOf(m, d), weekday), `${m}/${d} ${weekday}`).toEqual(ids);
    }
  });

  it('gives every recorded Ramadan window', () => {
    expect(fixture.ramadan).toHaveLength(5);
    for (const c of fixture.ramadan) {
      const of = (day: string) => resolveHijriDay({ ...c, day }).hijri;
      for (const [today, ...recorded] of c.rows) {
        const w = ramadanWindow(today, of);
        w.days.forEach((x, i) => {
          expect(x.dayNumber).toBe(i + 1);
          expect(x.isOdd).toBe((i + 1) % 2 === 1);
          expect(x.isLastTen).toBe(i + 1 >= 21);
        });
        expect(
          [
            w.active,
            w.todayNumber,
            w.days[0]?.date ?? null,
            w.days.length,
            w.daysUntil,
            w.hijriYear,
          ],
          `${c.name} ${today}`
        ).toEqual(recorded);
      }
    }
  });
});

describe('known or forecast (core 0.12.0)', () => {
  it('gives every recorded answer', () => {
    expect(fixture.certain.map((c) => c.name)).toEqual(fixture.ramadan.map((c) => c.name));
    fixture.certain.forEach((c, i) => {
      const inputs = fixture.ramadan[i]!;
      for (const [day, ...recorded] of c.rows) {
        const s = resolveHijriDay({ ...inputs, day });
        expect([s.hijri.year, s.hijri.month, s.hijri.day, s.certain], `${c.name} ${day}`).toEqual(
          recorded
        );
      }
    });
  });

  it('the own offset is known; Umm al-Qura alone and a carried shift are forecasts', () => {
    const base = { userOffset: 0, country: 'BD', records: [], day: '2027-03-10' };
    expect(resolveHijriDay({ ...base, manual: true, userOffset: -1 }).certain).toBe(true);
    expect(resolveHijriDay({ ...base, manual: false }).certain).toBe(false);
    expect(resolveHijriDay({ ...base, manual: false, country: null }).certain).toBe(false);
  });
});

describe('the fasting day: exact cases', () => {
  it('ḥarām on 1 Shawwāl, 10 Dhul Ḥijjah and Tashrīq, with nothing recommended or cautioned', () => {
    for (const [m, d, id] of [
      [10, 1, 'eid_fitr'],
      [12, 10, 'eid_adha'],
      [12, 11, 'tashriq'],
      [12, 12, 'tashriq'],
      [12, 13, 'tashriq'],
    ] as const) {
      // A Monday and a Friday: neither Mon/Thu nor the Friday caution on a ḥarām day.
      for (const weekday of [1, 5]) {
        expect(fastingDay({ month: m, day: d }, weekday)).toEqual({
          level: 'haram',
          haram: id,
          recommended: [],
          cautions: [],
        });
      }
      expect(haramFast({ month: m, day: d })).toBe(id);
    }
    expect(haramFast({ month: 12, day: 14 })).toBeNull();
    expect(fastingDay({ month: 12, day: 14 }, 2).recommended).toEqual(['ayyam_bid']);
  });

  it('disliked days are cautions, never ḥarām', () => {
    expect(fastingDay({ month: 8, day: 30 }, 6)).toEqual({
      level: 'normal',
      haram: null,
      recommended: [],
      cautions: ['day_of_doubt', 'saturday_alone'],
    });
    expect(fastingDay({ month: 12, day: 9 }, 5)).toEqual({
      level: 'normal',
      haram: null,
      recommended: ['arafah'],
      cautions: ['friday_alone'],
    });
  });

  it('Ramaḍān 1448 in Bangladesh: a 30th day is Ramaḍān only once Shawwāl is announced for the next day', () => {
    const late: MoonSightingRecord = {
      id: 'BD-1448-9',
      country: 'BD',
      hijriYear: 1448,
      hijriMonth: 9,
      startDate: '2027-02-09',
      effectiveFrom: '2027-02-09',
      offset: 0,
      note: 'fixture',
    };
    const shawwal = { ...late, id: 'BD-1448-10', hijriMonth: 10, startDate: '2027-03-11' };
    const at = (records: MoonSightingRecord[], day: string) =>
      resolveHijriDay({ manual: false, userOffset: 0, country: 'BD', records, day }).hijri;
    // Umm al-Qura's Ramaḍān 1448 has 29 days: 1 Ramaḍān 8 Feb, 1 Shawwāl 9 Mar.
    expect(fastingDay(at([], '2027-03-09'), 2).haram).toBe('eid_fitr');
    // Ramaḍān began a day late: with no Shawwāl record yet, 10 Mar is forecast as Eid, so it is not certain.
    expect(fastingDay(at([late], '2027-03-10'), 3).haram).toBe('eid_fitr');
    const forecast = resolveHijriDay({
      manual: false,
      userOffset: 0,
      country: 'BD',
      records: [late],
      day: '2027-03-10',
    });
    expect(forecast.certain).toBe(false);
    // Announced: 10 Mar is the 30th fast.
    expect(at([late, shawwal], '2027-03-10')).toEqual({ year: 1448, month: 9, day: 30 });
    expect(fastingDay(at([late, shawwal], '2027-03-10'), 3).level).toBe('ramadan');
  });
});

describe('announcedHaramDays', () => {
  const rec = (hijriMonth: number, startDate: string, country = 'BD'): MoonSightingRecord => ({
    id: `${country}-${hijriMonth}`,
    country,
    hijriYear: 1448,
    hijriMonth,
    startDate,
    effectiveFrom: startDate,
    offset: -1,
    note: 'fixture',
  });
  const auto = (...records: MoonSightingRecord[]) => ({
    manual: false,
    userOffset: 0,
    country: 'BD',
    records,
  });
  const RAMADAN = rec(9, '2027-02-09');
  const EID = rec(10, '2027-03-11');

  it('is empty until Shawwal is announced, then holds its first day only', () => {
    expect(announcedHaramDays(auto(RAMADAN))).toEqual([]); // 10 March is a forecast Eid
    expect(announcedHaramDays(auto(RAMADAN, EID))).toEqual(['2027-03-11']); // 10 March is the 30th fast
  });

  it('holds 10 to 13 Dhul Hijjah of an announced Dhul Hijjah', () => {
    expect(announcedHaramDays(auto(rec(12, '2027-05-08')))).toEqual([
      '2027-05-17',
      '2027-05-18',
      '2027-05-19',
      '2027-05-20',
    ]);
  });

  it("ignores another country's announcement, a wrong record and the person's own offset", () => {
    expect(announcedHaramDays(auto(rec(10, '2027-03-10', 'SA')))).toEqual([]);
    expect(announcedHaramDays(auto(rec(10, '2027-04-11')))).toEqual([]);
    expect(announcedHaramDays({ ...auto(EID), manual: true })).toEqual([]);
    expect(announcedHaramDays({ ...auto(EID), country: null })).toEqual([]);
  });
});
