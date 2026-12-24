// @vitest-environment jsdom
import { AxiosError } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { loadZoneLookup, nightDate, prayerDate, resetZoneLookupForTests } from '@bustandeen/core';
import { act, renderHook } from '@testing-library/react';

// P7-06: nafl count for Ramadan from Maghrib to Maghrib. Dhaka, 20 Feb 2027 (13 Ramadan 1448):
// Maghrib is about 17:57, Fajr about 05:10.

const patch = vi.hoisted(() => vi.fn());
const put = vi.hoisted(() => vi.fn());
vi.mock('../lib/api.js', () => ({ default: { patch, put, get: vi.fn() } }));
vi.mock('react-hot-toast', () => ({
  default: Object.assign(() => {}, { success: () => {}, error: () => {}, dismiss: () => {} }),
}));

const { useAuthStore } = await import('../store/useAuthStore.js');
const { carryTap, useUpdateNafl, useUpdateNaflDay } = await import('./useNafl.js');
const { replaySalatOutbox } = await import('./useSalatLog.js');
const { peekSalatOutbox } = await import('../utils/salatOutbox.js');

const offline = () => Promise.reject(new AxiosError('offline'));
const qc = new QueryClient();
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: qc }, children);

const DAY = '2027-02-20';
const NEXT = '2027-02-21';
const AFTERNOON = '2027-02-20T16:00:00+06:00';
const EVENING = '2027-02-20T19:00:00+06:00';
const NIGHT = '2027-02-21T02:00:00+06:00';

beforeEach(async () => {
  localStorage.clear();
  localStorage.setItem(
    'bustandeen_location',
    JSON.stringify({ latitude: 23.8103, longitude: 90.4125 })
  );
  await loadZoneLookup();
  patch.mockReset().mockImplementation(offline);
  put.mockReset().mockImplementation(offline);
  useAuthStore.setState({ user: { uid: 'u1', email: null, displayName: null } });
  vi.useFakeTimers({ toFake: ['Date'] });
});
afterEach(() => {
  vi.useRealTimers();
  resetZoneLookupForTests();
  qc.clear();
});

const tapAt = async (at: string, fn: () => Promise<unknown>) => {
  vi.setSystemTime(new Date(at));
  await act(async () => {
    await fn().catch(() => {});
  });
};

describe('the Salat page says the Hijri day of a tap', () => {
  it.each([
    [AFTERNOON, DAY],
    [EVENING, NEXT],
    [NIGHT, NEXT],
  ])('at %s it is %s', async (at, day) => {
    const { result } = renderHook(() => useUpdateNafl(), { wrapper });
    await tapAt(at, () =>
      result.current.mutateAsync({ completed: true, types: ['duha'], rakat: 2, date: DAY })
    );
    expect(patch.mock.calls[0]![1]).toMatchObject({ date: DAY, day });
  });

  it('a past date has none', async () => {
    const { result } = renderHook(() => useUpdateNafl(), { wrapper });
    await tapAt(AFTERNOON, () =>
      result.current.mutateAsync({ completed: true, types: [], rakat: 2, date: '2027-02-18' })
    );
    expect(patch.mock.calls[0]![1]).not.toHaveProperty('day');
  });
});

describe('offline', () => {
  it('a tap before Maghrib and one after are both sent, in order', async () => {
    const { result } = renderHook(() => ({ total: useUpdateNafl(), day: useUpdateNaflDay() }), {
      wrapper,
    });
    const tap = { completed: true, date: DAY } as const;
    await tapAt(AFTERNOON, () =>
      result.current.total.mutateAsync({ ...tap, types: ['duha'], rakat: 2 })
    );
    await tapAt(EVENING, () =>
      result.current.total.mutateAsync({ ...tap, types: ['duha', 'witr'], rakat: 5 })
    );
    await tapAt(EVENING, () =>
      result.current.day.mutateAsync({ ...tap, day: NEXT, types: ['witr'], rakat: 7 })
    );
    await tapAt(EVENING, () =>
      result.current.day.mutateAsync({ ...tap, day: NEXT, types: ['witr'], rakat: 9 })
    );
    const queue = peekSalatOutbox();
    expect(queue.map((o) => [o.kind, (o.vars as { day?: string }).day])).toEqual([
      ['nafl', DAY],
      ['nafl', NEXT],
      ['naflDay', NEXT],
    ]);

    patch.mockReset().mockResolvedValue({ data: {} });
    put.mockReset().mockResolvedValue({ data: {} });
    await replaySalatOutbox(qc);
    expect(patch).toHaveBeenCalledTimes(2);
    expect(put.mock.calls[0]).toMatchObject([
      '/api/salat/nafl/day',
      { day: NEXT, date: DAY, types: ['witr'], rakat: 9 },
      { headers: { 'X-Client-Op-Id': queue[2]!.id } },
    ]);
    expect(queue[2]!.id).toMatch(/^[A-Za-z0-9-]{8,64}$/); // what the server accepts
    expect(peekSalatOutbox()).toEqual([]);
  });
});

describe('a tap offline shows on both pages, so the next one keeps it', () => {
  const n = (types: string[], rakat: number) =>
    ({ completed: true, types, rakat }) as Parameters<typeof carryTap>[0];
  const none = { completed: false, types: [], rakat: 2 };

  it('the Ramadan page then the Salat page, and back', async () => {
    const log = { date: DAY, prayers: {}, nafl: n(['duha'], 2) };
    qc.setQueryData(['salat', 'log', DAY], log);
    qc.setQueryData(['salat', 'naflDay', NEXT], none);
    const { result } = renderHook(() => ({ total: useUpdateNafl(), day: useUpdateNaflDay() }), {
      wrapper,
    });
    const tap = { completed: true, date: DAY } as const;
    await tapAt(EVENING, () =>
      result.current.day.mutateAsync({ ...tap, day: NEXT, types: ['witr'], rakat: 3 })
    );
    expect(qc.getQueryData(['salat', 'log', DAY])).toMatchObject({
      nafl: { completed: true, types: ['duha', 'witr'], rakat: 5 },
    });
    await tapAt(EVENING, () =>
      result.current.total.mutateAsync({ ...tap, types: ['duha', 'witr', 'hajat'], rakat: 7 })
    );
    expect(qc.getQueryData(['salat', 'naflDay', NEXT])).toMatchObject({
      completed: true,
      types: ['witr', 'hajat'],
      rakat: 5,
    });
  });

  it('a refused tap is undone on both', async () => {
    const log = { date: DAY, prayers: {}, nafl: n(['duha'], 2) };
    qc.setQueryData(['salat', 'log', DAY], log);
    put.mockReset().mockRejectedValue(new Error('refused'));
    const { result } = renderHook(() => useUpdateNaflDay(), { wrapper });
    await tapAt(EVENING, () =>
      result.current.mutateAsync({ completed: true, date: DAY, day: NEXT, types: [], rakat: 2 })
    );
    expect(qc.getQueryData(['salat', 'log', DAY])).toEqual(log);
    expect(qc.getQueryData(['salat', 'naflDay', NEXT])).toEqual(none);
  });

  it('a kind already listed is not added twice, and clearing keeps the rest', () => {
    expect(carryTap(n(['duha'], 2), none, n(['duha'], 2))).toMatchObject({ rakat: 2 });
    expect(carryTap(n(['duha', 'witr'], 5), n(['witr'], 3), none)).toMatchObject({
      completed: true,
      types: ['duha'],
      rakat: 2,
    });
    expect(carryTap(n(['witr'], 3), n(['duha', 'witr'], 5), none)).toEqual(none);
  });
});

describe('the Hijri day is always the prayer date or the next (the server refuses others)', () => {
  it.each([
    ['Dhaka', { latitude: 23.8103, longitude: 90.4125 }],
    ['London', { latitude: 51.5, longitude: -0.12 }],
    ['Oslo', { latitude: 59.91, longitude: 10.75 }],
    ['Tromsø', { latitude: 69.65, longitude: 18.96 }],
    ['Auckland', { latitude: -36.85, longitude: 174.76 }],
    ['no place', null],
  ])('%s, every 30 minutes on days across a year', (_name, place) => {
    localStorage.clear();
    if (place) localStorage.setItem('bustandeen_location', JSON.stringify(place));
    const odd: string[] = [];
    for (let d = 0; d < 365; d += 26)
      for (let m = 0; m < 1440; m += 30) {
        const now = new Date(Date.UTC(2027, 0, 1 + d, 0, m));
        const gap = (Date.parse(nightDate(now)) - Date.parse(prayerDate(now))) / 86_400_000;
        if (gap !== 0 && gap !== 1) odd.push(`${now.toISOString()} ${gap}`);
      }
    expect(odd).toEqual([]);
  });
});
