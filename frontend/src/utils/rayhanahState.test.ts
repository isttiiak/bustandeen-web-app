import { describe, expect, it } from 'vitest';
import type { CycleSummary } from '../hooks/useCycle.js';
import {
  activeExcuses,
  asksStillGoing,
  lastDayQuestion,
  lastDayUnanswered,
  restsFromFast,
  takesFast,
  usualLength,
} from './rayhanahState.js';

const day = (start: string, n: number) => {
  const d = new Date(`${start}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const PAST = { _id: 'p', type: 'hayd' as const, startDate: '2026-09-07', endDate: '2026-09-12' };

/** A period since 5 October, on its `dayCount`th day, with one finished period of 6 days before it. */
const on = (dayCount: number, over: Record<string, unknown> = {}, log = {}) => {
  const today = day('2026-10-05', dayCount - 1);
  const maxDays = over.madhab === 'majority' ? 15 : 10;
  const open = { _id: 'a', type: 'hayd', startDate: '2026-10-05', endDate: null, ...log };
  const summary = {
    active: {
      type: open.type,
      startDate: open.startDate,
      dayCount,
      maxDays,
      beyondMax: dayCount > maxDays,
      ...log,
    },
    prediction: { nextStart: null, avgCycleDays: 28, avgPeriodDays: 7, basedOnCycles: 0 },
    madhab: 'hanafi',
    logs: [open, PAST],
    ...over,
  } as unknown as CycleSummary;
  return [summary, today] as const;
};

describe('A1: the last excused day', () => {
  it('is asked on day 11 (Hanafi), not on day 10', () => {
    expect(lastDayQuestion(...on(10))).toBeNull();
    const q = lastDayQuestion(...on(11));
    expect(q).toMatchObject({ dayCount: 11, maxDays: 10, usual: 6, latest: '2026-10-15' });
    expect(lastDayUnanswered(q)).toBe(true);
  });

  it('is asked on day 16 for the majority', () => {
    expect(lastDayQuestion(...on(15, { madhab: 'majority' }))).toBeNull();
    expect(lastDayQuestion(...on(16, { madhab: 'majority' }))).not.toBeNull();
  });

  it('offers no usual length without a finished period, nor one as long as the longest', () => {
    const [none, today] = on(11);
    expect(lastDayQuestion({ ...none, logs: [none.logs[0]!] }, today)?.usual).toBeNull();
    const long = { ...PAST, endDate: '2026-09-16' };
    expect(lastDayQuestion({ ...none, logs: [none.logs[0]!, long] }, today)?.usual).toBeNull();
  });

  it('can be changed once answered, and also asks about a period that has just ended', () => {
    const answered = lastDayQuestion(...on(11, {}, { lastExcusedDay: '2026-10-14' }));
    expect(answered).not.toBeNull();
    expect(lastDayUnanswered(answered)).toBe(false);
    const [s] = on(11);
    const ended = { ...s, active: null, logs: [{ ...s.logs[0]!, endDate: '2026-10-16' }, PAST] };
    expect(lastDayQuestion(ended, '2026-10-20')).toMatchObject({ dayCount: 12, usual: 6 });
    expect(lastDayQuestion(ended, '2026-12-20')).toBeNull();
  });

  it('opens the days after it, and only those', () => {
    const [s] = on(11, {}, { lastExcusedDay: '2026-10-14' });
    expect(activeExcuses(s.active, '2026-10-14')).toBe(true);
    expect(activeExcuses(s.active, '2026-10-15')).toBe(false);
    expect(activeExcuses(on(11)[0].active, '2026-10-15')).toBe(true);
    expect(activeExcuses(s.active, '2026-10-04')).toBe(false);
  });
});

describe('A6: is it still going?', () => {
  it('waits until two days past her usual length', () => {
    expect(asksStillGoing(...on(7))).toBe(false);
    expect(asksStillGoing(...on(8))).toBe(true);
  });

  it('"yes" is good for two days', () => {
    expect(asksStillGoing(...on(8, {}, { stillGoingOn: '2026-10-12' }))).toBe(false);
    expect(asksStillGoing(...on(9, {}, { stillGoingOn: '2026-10-12' }))).toBe(false);
    expect(asksStillGoing(...on(10, {}, { stillGoingOn: '2026-10-12' }))).toBe(true);
  });

  it('gives way to the question about the last excused day', () => {
    expect(asksStillGoing(...on(11))).toBe(false);
  });

  it('without a finished period it goes by the usual figure', () => {
    const [s, today] = on(8);
    expect(asksStillGoing({ ...s, logs: [s.logs[0]!] }, today)).toBe(false);
    const [later, then] = on(9);
    expect(asksStillGoing({ ...later, logs: [later.logs[0]!] }, then)).toBe(true);
    expect(usualLength({ ...later, logs: [later.logs[0]!] })).toBeNull();
  });
});

describe('B5: the fast of the day it began', () => {
  it('stays hers when the period began after Maghrib', () => {
    const [s] = on(2, { fastEpisodes: [{ from: '2026-10-06', to: null }] });
    expect(takesFast(s, '2026-10-05', '2026-10-06')).toBe(false);
    expect(takesFast(s, '2026-10-06', '2026-10-06')).toBe(true);
    expect(takesFast(s, '2026-10-07', '2026-10-06')).toBe(false);
  });

  it('a server that does not send the list yet: the whole period', () => {
    expect(takesFast(on(2)[0], '2026-10-05', '2026-10-06')).toBe(true);
  });

  it('the rest card is for the days the running period takes', () => {
    const [s] = on(3, { fastEpisodes: [{ from: '2026-10-06', to: null }] });
    expect(restsFromFast(s, '2026-10-05')).toBe(false); // it began after Maghrib
    expect(restsFromFast(s, '2026-10-06')).toBe(true);
    expect(restsFromFast(s, '2026-10-08')).toBe(true); // tomorrow, while it goes on
    expect(restsFromFast({ ...s, active: null }, '2026-10-06')).toBe(false);
  });

  it('a fast is open again after her last excused day', () => {
    const [s] = on(12, {}, { lastExcusedDay: '2026-10-10' });
    expect(restsFromFast(s, '2026-10-10')).toBe(true);
    expect(restsFromFast(s, '2026-10-11')).toBe(false);
  });
});
