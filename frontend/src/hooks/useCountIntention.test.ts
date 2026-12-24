// @vitest-environment jsdom
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  female: false,
  summary: undefined as unknown,
  get: vi.fn(),
  request: vi.fn(),
}));
vi.mock('../lib/api.js', () => ({ default: { get: h.get, request: h.request } }));
vi.mock('../store/useAuthStore.js', () => {
  const state = { user: { uid: 'u1' } };
  return {
    useAuthStore: Object.assign((pick: (s: typeof state) => unknown) => pick(state), {
      getState: () => state,
    }),
  };
});
vi.mock('react-hot-toast', () => ({ default: Object.assign(vi.fn(), { error: vi.fn() }) }));
vi.mock('./useCycle.js', () => ({
  useIsFemale: () => h.female,
  useCycleSummary: () => ({ data: h.summary }),
  useCycleActive: () => (h.summary as { active?: unknown } | undefined)?.active ?? null,
}));

import { useCountIntention } from './useCountIntention.js';
import { useFastingLog, useUpsertFastingLog, type FastingLog } from './useFasting.js';
import { clearSyncOutbox, enqueueSyncOp } from '../utils/syncOutbox.js';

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
  const day = { data: l, dataUpdatedAt: Date.now(), refetch: vi.fn() };
  const hook = renderHook(() => useCountIntention(day, TODAY, maghrib, save));
  hook.rerender();
  return save;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  h.female = false;
  h.summary = undefined;
  h.get.mockReset();
  h.request.mockReset();
  clearSyncOutbox();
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

// The page as it is: the day's log in the query cache, read at 16:00 as "intended".
const at = (time: string) => new Date(`2026-12-15T${time}:00+06:00`);
const page = (now: string) => {
  vi.setSystemTime(at(now));
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  qc.setQueryData(['fasting', 'log', TODAY], log, { updatedAt: at('16:00').getTime() });
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children);
  const hook = renderHook(
    () => {
      const day = useFastingLog(TODAY);
      const upsert = useUpsertFastingLog();
      useCountIntention(day, TODAY, MAGHRIB, upsert.mutate);
      return { day, upsert };
    },
    { wrapper }
  );
  return hook.result;
};
const serverSays = (l: FastingLog | null) => h.get.mockResolvedValue({ data: { log: l } });
const settle = () => act(() => new Promise((r) => setTimeout(r, 30)));

it.each([
  ['broken', { ...log, status: 'broken' } as FastingLog],
  ['removed', null],
])('a fast %s on another device is read first, and never written over', async (_what, there) => {
  serverSays(there);
  const result = page('17:30');
  await waitFor(() => expect(result.current.day.data).toEqual(there));
  await settle();
  expect(h.request).not.toHaveBeenCalled();
});

it('an old copy is counted once the server still says intended', async () => {
  serverSays(log);
  h.request.mockResolvedValue({ data: { ok: true, log } });
  page('17:30');
  await waitFor(() => expect(h.request).toHaveBeenCalledTimes(1));
  expect(h.get).toHaveBeenCalled();
  expect(h.request.mock.calls[0]![0]).toMatchObject({ data: { status: 'completed', vowId: 'v1' } });
});

it('without an answer nothing is counted: "I completed it" is there', async () => {
  h.get.mockRejectedValue(new Error('offline'));
  const result = page('17:30');
  await waitFor(() => expect(result.current.day.isError).toBe(true));
  await settle();
  expect(result.current.day.data).toEqual(log);
  expect(h.request).not.toHaveBeenCalled();
});

it('asks for the log again when Maghrib passes with the page open', () => {
  vi.setSystemTime(at('17:14'));
  const save = vi.fn();
  const day = { data: log, dataUpdatedAt: at('17:14').getTime(), refetch: vi.fn() };
  const hook = renderHook(() => useCountIntention({ ...day }, TODAY, new Date(MAGHRIB), save));
  expect(day.refetch).not.toHaveBeenCalled();
  vi.setSystemTime(at('17:16'));
  hook.rerender();
  hook.rerender();
  expect(day.refetch).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
  day.dataUpdatedAt = at('17:16').getTime();
  hook.rerender();
  expect(save).toHaveBeenCalledTimes(1);
});

it('the roll-back of a save that failed is not a fresh read', async () => {
  h.get.mockRejectedValue(new Error('offline'));
  h.request.mockRejectedValue(new Error('500'));
  const result = page('17:30');
  await waitFor(() => expect(result.current.day.isError).toBe(true));
  act(() => result.current.upsert.mutate({ date: TODAY, category: 'nadhr', status: 'broken' }));
  await waitFor(() => expect(result.current.upsert.isError).toBe(true));
  await settle();
  expect(result.current.day.data).toEqual(log);
  expect(h.request).toHaveBeenCalledTimes(1); // the tap only
});

it('nothing is counted while an offline change to the day is waiting', () => {
  enqueueSyncOp({
    tracker: 'fasting',
    method: 'put',
    url: '/api/fasting/log',
    key: `fasting:log:${TODAY}`,
  });
  expect(run('17:30')).not.toHaveBeenCalled();
});
