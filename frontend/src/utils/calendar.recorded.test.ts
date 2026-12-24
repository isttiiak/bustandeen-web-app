import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BD_HOLIDAY_YEARS, BD_NATIONAL_DAYS } from '../data/calendar/bd.js';
import { NATIONAL_DAYS } from '../data/calendar/nationalDays.js';
import { bengaliDate, bengaliMonthLength } from './bengaliCalendar.js';
import {
  dayEvents,
  upcomingEvents,
  type CalendarEvent,
  type EventFilters,
} from './calendarEvents.js';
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
  type HijriInputs,
} from './calendarMonth.js';
import { addDays, type MoonSightingRecord } from './hijriOffset.js';

// Every answer of v5.210.0 for the calendar's months, the Bengali date and the events of a day, recorded before the
// rules move to packages/core (P7-11). Golden vectors: packages/core/fixtures/calendar.json, which core replays and the
// native app replays on Hermes. RECORD=1 writes the file (then run prettier on it; the test compares parsed JSON).
// What each part holds is written in the file's `about`. Records are fixtures, not real committee decisions (the first
// has the shape of Bangladesh's Jumada al-Ula 1448).
const FILE = new URL('../../../packages/core/fixtures/calendar.json', import.meta.url);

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
const LATE = rec(1448, 5, '2026-10-13');
const auto = (name: string, records: MoonSightingRecord[]) => ({
  name,
  manual: false,
  userOffset: 0,
  country: 'BD',
  records,
});
const CASES: (HijriInputs & { name: string })[] = [
  auto('Umm al-Qura alone', []),
  auto('a late record carried forward', [LATE]),
  auto('Ramadan of 30 days announced', [
    LATE,
    rec(1448, 9, '2027-02-09'),
    rec(1448, 10, '2027-03-11'),
  ]),
  { name: 'user -1', manual: true, userOffset: -1, country: 'BD', records: [LATE] },
  { name: 'user +2', manual: true, userOffset: 2, country: 'BD', records: [LATE] },
];

const ALL: EventFilters = { country: 'BD', islamic: true, holidays: true, national: true };
const FILTERS: { name: string; filters: EventFilters }[] = [
  { name: 'all', filters: ALL },
  { name: 'weekly days too', filters: { ...ALL, fridays: true, monThu: true } },
  { name: 'no White Days', filters: { ...ALL, whiteDays: false } },
  { name: 'Islamic only', filters: { ...ALL, holidays: false, national: false } },
  { name: 'holidays only', filters: { ...ALL, islamic: false, national: false } },
  { name: 'national only', filters: { ...ALL, islamic: false, holidays: false } },
  { name: 'no country', filters: { ...ALL, country: null } },
  { name: 'no holiday list', filters: { ...ALL, country: 'PK' } },
];

const span = (from: string, to: string) => {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};
const label = (e: CalendarEvent): string =>
  e.type === 'islamic'
    ? `islamic:${e.id}${e.night ? ':night' : ''}${e.recurring ? ':recurring' : ''}`
    : e.type === 'holiday'
      ? `holiday:${e.holiday.en}`
      : `national:${e.day.en}`;

// Only the 2026 holiday list is recorded, so adding a later year's list on the website changes nothing here. A corrected
// 2026 holiday or national day does: record again.
const listed = (e: CalendarEvent) => e.type !== 'holiday' || e.holiday.date.startsWith('2026-');

/** Each month from the one `from` is in, until one starts after `to`. */
function months(kind: CalendarKind, from: string, to: string, day: DayResolver) {
  const w = calendarWindow('2026-10-15');
  const rows: unknown[] = [];
  let first = monthDays(from, kind, day)[0]!.ymd;
  while (first <= to) {
    // Asked from its 11th day: any day of a month gives the whole month.
    const m = monthDays(addDays(first, 10), kind, day);
    expect(m[0]!.ymd).toBe(first);
    m.forEach((d, i) => expect(d.ymd).toBe(addDays(first, i)));
    const next = stepMonth(first, kind, 1, day);
    rows.push([first, m.length, stepMonth(first, kind, -1, day), next, monthInWindow(m, w)]);
    first = next;
  }
  return rows;
}

function record() {
  const local = {
    BD: { holidays: BD_HOLIDAY_YEARS.filter((y) => y.year === 2026), national: BD_NATIONAL_DAYS },
    PK: { holidays: [], national: NATIONAL_DAYS.PK!.days },
  };
  const slim = (x: { en: string }) => ({ en: x.en });
  const resolvers = CASES.map((c) => calendarDays(c));
  // The two Hijri settings the events are recorded for: the events of a day depend on nothing else of a case.
  const EVENT_CASES = [0, 2];
  return {
    about:
      'Golden vectors for the calendar (@bustandeen/core calendarMonth.ts, bengaliCalendar.ts and calendarEvents.ts), ' +
      'recorded from the website v5.210.0 on Node in Asia/Dhaka. bengali: [day, Bengali year, month, day] from ' +
      'bengaliDate. bengaliLengths: [Bengali year, the days of its 12 months]. cases: Hijri inputs; days = [day, ' +
      'weekday (0 = Sunday), hijriYear, hijriMonth, hijriDay, source, record id] from calendarDays; hijriMonths as ' +
      'months. months (greg, bn): [first day, length, first day of the month before, of the month after, inside ' +
      "calendarWindow('2026-10-15')]. weekdayOrder: by week start 0 to 6. leadingBlanks: [first weekday][week start]. " +
      'window: [today, from, to]. local: the holiday and national days the events were recorded with (the names only ' +
      'tell them apart). events: by case and filter, [day, events] for the days of 2026 and 2027 that have any (a ' +
      'holiday list exists for 2026 only); upcoming: [day, events of the 30 days after it as "day event"]. An event is ' +
      'type:id or name, then :night and :recurring. Records are fixtures, not real committee decisions.',
    zone: 'Asia/Dhaka',
    bengali: [
      ...span('2026-01-01', '2028-04-30'),
      // Leap and common years by the century rule, and the days around 1 Boishakh.
      ...['2000-03-13', '2000-03-14', '2000-04-13', '2000-04-14', '2019-04-13', '2019-04-14'],
      ...['2100-03-13', '2100-03-14', '2100-03-15', '2100-04-13', '2100-04-14'],
    ].map((ymd) => {
      const b = bengaliDate(ymd);
      return [ymd, b.year, b.month, b.day];
    }),
    bengaliLengths: Array.from({ length: 16 }, (_, i) => 1425 + i)
      .concat(1406, 1506)
      .map((year) => [year, Array.from({ length: 12 }, (_, m) => bengaliMonthLength(year, m + 1))]),
    cases: CASES.map((c, i) => ({
      ...c,
      days: span('2026-10-01', '2027-04-30').map((ymd) => {
        const d = resolvers[i]!(ymd);
        // The Bengali date of a day is the one recorded above.
        expect(d.bengali).toEqual(bengaliDate(ymd));
        return [
          d.ymd,
          d.weekday,
          d.hijri.year,
          d.hijri.month,
          d.hijri.day,
          d.hijriSource,
          d.record?.id ?? null,
        ];
      }),
      hijriMonths: months('hijri', '2026-01-10', '2028-02-15', resolvers[i]!),
    })),
    months: {
      greg: months('greg', '2024-11-10', '2028-03-15', resolvers[0]!),
      bn: months('bn', '2024-11-10', '2028-04-20', resolvers[0]!),
    },
    weekdayOrder: [0, 1, 2, 3, 4, 5, 6].map((s) => weekdayOrder(s)),
    leadingBlanks: [0, 1, 2, 3, 4, 5, 6].map((f) =>
      [0, 1, 2, 3, 4, 5, 6].map((s) => leadingBlanks(f, s))
    ),
    window: ['2026-01-01', '2026-10-15', '2026-12-31', '2027-01-01'].map((t) => {
      const w = calendarWindow(t);
      return [t, w.from, w.to];
    }),
    local: Object.fromEntries(
      Object.entries(local).map(([country, l]) => [
        country,
        {
          holidays: l.holidays.map((y) => ({
            year: y.year,
            holidays: y.holidays.map((h) => ({ date: h.date, ...slim(h) })),
          })),
          national: l.national.map((n) => ({ monthDay: n.monthDay, ...slim(n) })),
        },
      ])
    ),
    events: EVENT_CASES.map((i) => {
      const day = resolvers[i]!;
      return {
        case: CASES[i]!.name,
        filters: FILTERS.map(({ name, filters }) => ({
          name,
          filters,
          rows: span('2026-01-01', '2027-12-31')
            .map((ymd) => [ymd, dayEvents(day(ymd), filters).filter(listed).map(label)] as const)
            .filter(([, events]) => events.length > 0),
        })),
        upcoming: months('greg', '2026-01-01', '2027-11-01', day).map((m) => {
          const from = (m as [string])[0];
          const next = Array.from({ length: 30 }, (_, n) => day(addDays(from, n + 1)));
          const events = upcomingEvents(next, ALL).filter((x) => listed(x.event));
          return [from, events.map((x) => `${x.day.ymd} ${label(x.event)}`)];
        }),
      };
    }),
  };
}

describe('the calendar, as recorded', () => {
  it('gives every recorded answer', { timeout: 60_000 }, () => {
    const now = JSON.parse(JSON.stringify(record())) as ReturnType<typeof record>;
    if (process.env.RECORD === '1') writeFileSync(FILE, JSON.stringify(now) + '\n');
    const recorded = JSON.parse(readFileSync(FILE, 'utf8')) as typeof now;
    expect(recorded.cases).toHaveLength(CASES.length);
    expect(now).toEqual(recorded);
  });
});
