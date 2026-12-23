// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ female: false, summary: undefined as unknown }));
vi.mock('./useCycle.js', () => ({
  useIsFemale: () => h.female,
  useCycleSummary: () => ({ data: h.summary }),
  useCycleActive: () => (h.summary as { active?: unknown } | undefined)?.active ?? null,
}));

import { useCountIntention } from './useCountIntention.js';
import type { FastingLog } from './useFasting.js';

const TODAY = '2026-12-15';
const MAGHRIB = new Date('2026-12-15T17:15:00+06:00');
const log = {
  date: TODAY,
  category: 'nadhr',
  vowId: 'v1',
  status: 'intended',
} as FastingLog;
const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

const run = (time: string, l: FastingLog | null = log, maghrib: Date | null = MAGHRIB) => {
  vi.setSystemTime(new Date(`2026-12-15T${time}:00+06:00`));
  const save = vi.fn();
  const hook = renderHook(() => useCountIntention(l, TODAY, maghrib, save));
  hook.rerender();
  return save;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  h.female = false;
  h.summary = undefined;
});
afterEach(() => vi.useRealTimers());

it('counts it once after Maghrib, as the same fast', () => {
  const save = run('17:16');
  expect(save).toHaveBeenCalledTimes(1);
  expect(save.mock.calls[0]![0]).toMatchObject({
    date: TODAY,
    category: 'nadhr',
    vowId: 'v1',
    status: 'completed',
  });
});

it('not before Maghrib, without a place, or for another day or status', () => {
  expect(run('17:14')).not.toHaveBeenCalled();
  expect(run('18:00', log, null)).not.toHaveBeenCalled();
  expect(run('18:00', null)).not.toHaveBeenCalled();
  expect(run('18:00', { ...log, date: '2026-12-16' })).not.toHaveBeenCalled();
  expect(run('18:00', { ...log, status: 'broken' })).not.toHaveBeenCalled();
});

it('never on her days, the last one too, nor before they are known', () => {
  h.female = true;
  expect(run('18:00')).not.toHaveBeenCalled(); // not known yet
  h.summary = { active: { startDate: TODAY }, excusedDays: [{ date: TODAY, excused: ['isha'] }] };
  expect(run('18:00')).not.toHaveBeenCalled();
  h.summary = { active: null, excusedDays: [{ date: TODAY, excused: ['fajr', 'dhuhr'] }] };
  expect(run('18:00')).not.toHaveBeenCalled();
  h.summary = { active: null, excusedDays: [{ date: '2026-12-14', excused: FIVE }] };
  expect(run('18:00')).toHaveBeenCalledTimes(1);
});
