import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bengaliDate, bengaliMonthLength } from '../src/bengaliCalendar.js';
import {
  dayEvents,
  upcomingEvents,
  type CalendarEvent,
  type CalendarEventFilters,
  type CountryDays,
  type HolidayDate,
  type NationalDate,
} from '../src/calendarEvents.js';
import {
  calendarDays,
  calendarWindow,
  leadingBlanks,
  monthDays,
  monthInWindow,
  stepMonth,
  weekdayOrder,
  type CalendarKind,
  type DayResolver,
} from '../src/calendarMonth.js';
import { addDays, type HijriInputs, type MoonSightingRecord } from '../src/hijriOffset.js';

// The golden vectors (fixtures/calendar.json), recorded from the website v5.210.0 before the calendar rules moved here
// (frontend/src/utils/calendar.recorded.test.ts, which also rewrites them with RECORD=1). The native app replays the
// same file on Hermes. The website keeps its own tests of the curated holidays and of the Bangla script.
type MonthRow = [string, number, string, string, boolean];
type Named = { en: string };
type Local = CountryDays<HolidayDate & Named, NationalDate & Named>;
interface Fixture {
  bengali: [string, number, number, number][];
  bengaliLengths: [number, number[]][];
  cases: (HijriInputs & {
    name: string;
    days: [string, number, number, number, number, string, string | null][];
    hijriMonths: MonthRow[];
  })[];
  months: { greg: MonthRow[]; bn: MonthRow[] };
  weekdayOrder: number[][];
  leadingBlanks: number[][];
  window: [string, string, string][];
  local: Record<string, Local>;
  events: {
    case: string;
    filters: {
      name: string;
      filters: CalendarEventFilters & { country: string | null };
      rows: [string, string[]][];
    }[];
    upcoming: [string, string[]][];
  }[];
}
const fixture = JSON.parse(
  readFileSync(new URL('../fixtures/calendar.json', import.meta.url), 'utf8')
) as Fixture;

const label = (e: CalendarEvent<HolidayDate & Named, NationalDate & Named>): string =>
  e.type === 'islamic'
    ? `islamic:${e.id}${e.night ? ':night' : ''}${e.recurring ? ':recurring' : ''}`
    : e.type === 'holiday'
      ? `holiday:${e.holiday.en}`
      : `national:${e.day.en}`;
const localOf = (country: string | null) => (country && fixture.local[country]) || null;

function expectMonths(rows: MonthRow[], kind: CalendarKind, day: DayResolver) {
  const w = calendarWindow('2026-10-15');
  for (const [first, length, before, after, inWindow] of rows) {
    const last = addDays(first, length - 1);
    // Any day of a month gives the whole month: its first, a middle one and its last.
    for (const anchor of [first, addDays(first, 10), last]) {
      const m = monthDays(anchor, kind, day);
      expect(
        m.map((d) => d.ymd),
        `${kind} ${anchor}`
      ).toEqual(Array.from({ length }, (_, i) => addDays(first, i)));
      expect(stepMonth(anchor, kind, -1, day)).toBe(before);
      expect(stepMonth(anchor, kind, 1, day)).toBe(after);
      expect(monthInWindow(m, w)).toBe(inWindow);
    }
  }
}

describe('the calendar, as recorded on the website', () => {
  it('gives every recorded Bengali date and month length', () => {
    expect(fixture.bengali).toHaveLength(862);
    for (const [ymd, year, month, day] of fixture.bengali) {
      expect(bengaliDate(ymd), ymd).toEqual({ year, month, day });
    }
    expect(fixture.bengaliLengths).toHaveLength(18);
    for (const [year, lengths] of fixture.bengaliLengths) {
      expect(
        lengths.map((_, i) => bengaliMonthLength(year, i + 1)),
        `${year}`
      ).toEqual(lengths);
    }
  });

  it('gives every recorded day and Hijri month in every Hijri setting', () => {
    expect(fixture.cases).toHaveLength(5);
    for (const c of fixture.cases) {
      const day = calendarDays(c);
      expect(c.days).toHaveLength(212);
      for (const [ymd, ...recorded] of c.days) {
        const d = day(ymd);
        expect(
          [
            d.weekday,
            d.hijri.year,
            d.hijri.month,
            d.hijri.day,
            d.hijriSource,
            d.record?.id ?? null,
          ],
          `${c.name} ${ymd}`
        ).toEqual(recorded);
        expect(d.bengali).toEqual(bengaliDate(ymd));
      }
      expect(c.hijriMonths.length).toBeGreaterThan(24);
      expectMonths(c.hijriMonths, 'hijri', day);
    }
  });

  it('gives every recorded Gregorian and Bengali month, and the grid helpers', () => {
    const day = calendarDays(fixture.cases[0]!);
    expect(fixture.months.greg).toHaveLength(41);
    expect(fixture.months.bn.length).toBeGreaterThan(40);
    expectMonths(fixture.months.greg, 'greg', day);
    expectMonths(fixture.months.bn, 'bn', day);
    expect(fixture.weekdayOrder.map((_, s) => weekdayOrder(s))).toEqual(fixture.weekdayOrder);
    expect(fixture.leadingBlanks.map((r, f) => r.map((_, s) => leadingBlanks(f, s)))).toEqual(
      fixture.leadingBlanks
    );
    for (const [today, from, to] of fixture.window) {
      expect(calendarWindow(today)).toEqual({ from, to });
    }
  });

  it('gives every recorded event, and none on the other days', () => {
    expect(fixture.events).toHaveLength(2);
    for (const e of fixture.events) {
      const day = calendarDays(fixture.cases.find((c) => c.name === e.case)!);
      expect(e.filters).toHaveLength(8);
      for (const { name, filters, rows } of e.filters) {
        const now: [string, string[]][] = [];
        for (let d = '2026-01-01'; d <= '2027-12-31'; d = addDays(d, 1)) {
          const events = dayEvents(day(d), filters, localOf(filters.country)).map(label);
          if (events.length) now.push([d, events]);
        }
        expect(now, `${e.case}, ${name}`).toEqual(rows);
      }
      const all = e.filters[0]!.filters;
      for (const [from, recorded] of e.upcoming) {
        const next = Array.from({ length: 30 }, (_, n) => day(addDays(from, n + 1)));
        expect(
          upcomingEvents(next, all, localOf(all.country)).map(
            (x) => `${x.day.ymd} ${label(x.event)}`
          ),
          `${e.case} from ${from}`
        ).toEqual(recorded);
      }
    }
  });
});

const BD_JUMADA: MoonSightingRecord = {
  id: 'bd-1448-5',
  country: 'BD',
  hijriYear: 1448,
  hijriMonth: 5,
  startDate: '2026-10-13',
  effectiveFrom: '2026-10-12',
  offset: -1,
  note: 'fixture',
};
const BD = calendarDays({ manual: false, userOffset: 0, country: 'BD', records: [BD_JUMADA] });
const span = (anchor: string, kind: CalendarKind) => {
  const m = monthDays(anchor, kind, BD);
  return [m[0]!.ymd, m[m.length - 1]!.ymd, m.length];
};

describe('the calendar: exact cases', () => {
  it("Jumada al-Ula 1448 follows Bangladesh's record: 13 Oct to 11 Nov 2026", () => {
    expect(span('2026-10-20', 'hijri')).toEqual(['2026-10-13', '2026-11-11', 30]);
  });

  it('Kartik 1433 is 17 Oct to 15 Nov 2026', () => {
    expect(span('2026-11-01', 'bn')).toEqual(['2026-10-17', '2026-11-15', 30]);
  });

  it('a day carries all three dates: 15 Oct 2026 in Bangladesh', () => {
    const d = BD('2026-10-15');
    expect(d.weekday).toBe(4); // Thursday
    expect(d.hijri).toEqual({ year: 1448, month: 5, day: 3 });
    expect(d.hijriSource).toBe('country');
    expect(d.record?.id).toBe('bd-1448-5');
    expect(d.bengali).toEqual({ year: 1433, month: 6, day: 30 });
  });

  it('a 30th is certain only once the next month is announced: 11 Nov 2026 in Bangladesh', () => {
    const thirtieth = { year: 1448, month: 5, day: 30 };
    expect(BD('2026-11-10')).toMatchObject({ hijri: { day: 29 }, certain: true });
    // Its month's own record, yet a forecast: the month may end on the 29th.
    expect(BD('2026-11-11')).toMatchObject({
      hijri: thirtieth,
      record: { id: 'bd-1448-5' },
      certain: false,
    });
    const next = { ...BD_JUMADA, id: 'bd-1448-6', hijriMonth: 6, startDate: '2026-11-12' };
    const announced = calendarDays({
      manual: false,
      userOffset: 0,
      country: 'BD',
      records: [BD_JUMADA, next],
    });
    expect(announced('2026-11-11')).toMatchObject({ hijri: thirtieth, certain: true });
  });

  it('12 Hijri months forward and back land on the same month', () => {
    let a = '2026-10-15';
    for (let i = 0; i < 12; i++) a = stepMonth(a, 'hijri', 1, BD);
    for (let i = 0; i < 12; i++) a = stepMonth(a, 'hijri', -1, BD);
    expect(a).toBe('2026-10-13');
  });

  it('1 Boishakh is 14 April; Falgun has 30 days in a leap year', () => {
    for (let y = 2019; y <= 2031; y++) {
      expect(bengaliDate(`${y}-04-14`)).toEqual({ year: y - 593, month: 1, day: 1 });
    }
    expect(bengaliMonthLength(1434, 11)).toBe(30); // Feb-Mar 2028
    expect(bengaliMonthLength(1433, 11)).toBe(29); // Feb-Mar 2027
    // National days the 2019 revision fixed: 1 Poush, 8 Falgun, 12 Chaitra.
    expect(bengaliDate('2026-12-16')).toEqual({ year: 1433, month: 9, day: 1 });
    expect(bengaliDate('2027-02-21')).toEqual({ year: 1433, month: 11, day: 8 });
    expect(bengaliDate('2027-03-26')).toEqual({ year: 1433, month: 12, day: 12 });
  });

  it('no Bengali day is skipped or repeated, 2019 to 2030', () => {
    let prev = bengaliDate('2019-04-13');
    for (let d = '2019-04-14'; d < '2031-01-01'; d = addDays(d, 1)) {
      const b = bengaliDate(d);
      if (b.day === 1) {
        expect(prev.day).toBe(bengaliMonthLength(prev.year, prev.month));
        expect(b.month).toBe((prev.month % 12) + 1);
        expect(b.year).toBe(b.month === 1 ? prev.year + 1 : prev.year);
      } else {
        expect(b).toEqual({ ...prev, day: prev.day + 1 });
      }
      prev = b;
    }
  });

  it('an empty month is in no window', () => {
    expect(monthInWindow([], calendarWindow('2026-10-15'))).toBe(false);
  });

  it('without curated days there are only Islamic events', () => {
    const all = { islamic: true, holidays: true, national: true };
    expect(dayEvents(BD('2026-12-16'), all, null)).toEqual([]);
    // 25 Dec 2026 = 15 Rajab in Bangladesh: a White Day
    expect(dayEvents(BD('2026-12-25'), all, null)).toEqual([
      { type: 'islamic', id: 'ayyam_al_bid', night: false, recurring: true },
    ]);
  });
});
