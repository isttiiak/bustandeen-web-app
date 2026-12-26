// @vitest-environment jsdom
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// The summary tells the server which days the country announced as Eid, and nothing else about the person.
// Fixture records, not real committee decisions.
const get = vi.hoisted(() => vi.fn());
vi.mock('../lib/api.js', () => ({ default: { get } }));
vi.mock('../store/useAuthStore.js', () => {
  const state = { user: { uid: 'u1' } };
  return { useAuthStore: (pick: (s: typeof state) => unknown) => pick(state) };
});

import { useFastingSummary } from './useFasting.js';
import { HIJRI_COUNTRY_KEY, MOON_SIGHTING_KEY } from '../utils/islamicCalendar.js';

const rec = (hijriMonth: number, startDate: string) => ({
  id: `f${hijriMonth}`,
  country: 'BD',
  hijriYear: 1448,
  hijriMonth,
  startDate,
  effectiveFrom: startDate,
  offset: -1,
  note: 'fixture',
});
const asked = async (records: unknown[]) => {
  localStorage.setItem(HIJRI_COUNTRY_KEY, 'BD');
  localStorage.setItem(MOON_SIGHTING_KEY, JSON.stringify(records));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  renderHook(() => useFastingSummary(), {
    wrapper: ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children),
  });
  await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
  return get.mock.calls[0]![0] as string;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2027-03-12T10:00:00+06:00'));
  get.mockReset().mockResolvedValue({ data: {} });
});
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

it('sends the announced Eid', async () => {
  expect(await asked([rec(9, '2027-02-09'), rec(10, '2027-03-11')])).toBe(
    '/api/fasting/summary?today=2027-03-12&haram=2027-03-11'
  );
});

it('sends nothing for a forecast Eid', async () => {
  expect(await asked([rec(9, '2027-02-09')])).toBe('/api/fasting/summary?today=2027-03-12');
});
