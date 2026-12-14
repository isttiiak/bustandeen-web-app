import { describe, expect, it } from 'vitest';
import { editKey, tapCell, toChanges, viewCheckIn, type Edits } from './autoCheckIn.js';
import type { CheckIn, CheckInCell } from '../hooks/useSalatAuto.js';

const day = (date: string, cells: CheckInCell[]) => {
  const [fajr, dhuhr, asr, maghrib, isha] = cells as [
    CheckInCell,
    CheckInCell,
    CheckInCell,
    CheckInCell,
    CheckInCell,
  ];
  return { date, prayers: { fajr, dhuhr, asr, maghrib, isha } };
};
const five = (c: CheckInCell) => Array<CheckInCell>(5).fill(c);
const CHECK: CheckIn = {
  due: '2026-03-04',
  days: [
    day('2026-03-02', ['pending', 'missed', 'completed', 'auto', 'auto']),
    day('2026-03-03', five('pending')),
    day('2026-03-04', five('waiting')),
  ],
};
const NONE = new Map();
const PERIOD = new Map([
  ['2026-03-03', ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const],
  ['2026-03-04', ['fajr', 'dhuhr'] as const],
]);

describe('viewCheckIn', () => {
  it('asks only about what the app marked or left waiting', () => {
    const v = viewCheckIn(CHECK, NONE, false);
    expect(Object.values(v.days[0]!.cells)).toEqual(['open', 'missed', 'done', 'ask', 'ask']);
    expect([v.marked, v.waiting, v.empty]).toEqual([2, 5, false]);
  });

  it('excused prayers are not asked about', () => {
    const v = viewCheckIn(CHECK, PERIOD, false);
    expect(v.days[2]!.cells).toMatchObject({ fajr: 'excused', dhuhr: 'excused', asr: 'ask' });
    expect([v.marked, v.waiting]).toEqual([2, 3]);
  });

  it('discreet mode: they look and count like any other, and cannot be changed', () => {
    const v = viewCheckIn(CHECK, PERIOD, true);
    expect(JSON.stringify(v)).not.toContain('excused');
    expect(v.days[2]!.cells.fajr).toBe('done');
    expect([v.marked, v.waiting]).toEqual([7, 5]);
  });

  it('is empty when nothing needs an answer', () => {
    const own = { due: '2026-03-04', days: [day('2026-03-03', five('completed'))] };
    expect(viewCheckIn(own, NONE, false).empty).toBe(true);
    const rest = { due: '2026-03-04', days: [day('2026-03-03', five('pending'))] };
    expect(viewCheckIn(rest, PERIOD, true).empty).toBe(true);
  });
});

it('a tap goes Done, Kaza, Miss, Done', () => {
  const key = editKey('2026-03-04', 'asr');
  let e: Edits = new Map();
  e = tapCell(e, key);
  expect(toChanges(e)).toEqual([{ date: '2026-03-04', prayer: 'asr', status: 'kaza' }]);
  e = tapCell(e, key);
  expect(toChanges(e)[0]!.status).toBe('missed');
  expect(toChanges(tapCell(e, key))).toEqual([]);
});
