// @vitest-environment jsdom
import { createElement } from 'react';
import { MemoryRouter } from 'react-router';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { FastingLog } from '../hooks/useFasting.js';

// A fast logged on a day that later became certain Eid: the Fasting page shows the ruling and still lets the
// person take the fast off, and it is never counted. Fixture records, not real committee decisions.
const h = vi.hoisted(() => ({
  log: null as unknown,
  clear: vi.fn(),
  upsert: vi.fn(),
  refetch: vi.fn(),
}));
vi.mock('../hooks/useFasting.js', () => {
  const none = () => ({ data: undefined });
  const act = () => ({ mutate: vi.fn(), isPending: false });
  return {
    useFastingLog: () => ({ data: h.log, dataUpdatedAt: Date.now(), refetch: h.refetch }),
    useFastingSummary: none,
    useFastingHistory: none,
    useUpsertFastingLog: () => ({ mutate: h.upsert, isPending: false }),
    useClearFastingLog: () => ({ mutate: h.clear, isPending: false }),
    useUpdateFastingProfile: act,
    useAddVow: act,
    useDeleteVow: act,
    isFastQueued: () => false,
  };
});
vi.mock('../hooks/useCycle.js', () => ({
  useCycleActive: () => null,
  useIsFemale: () => false,
  useCycleSummary: () => ({ data: undefined }),
}));
vi.mock('../components/ExcusedCard.js', () => ({ default: () => null }));
vi.mock('../components/AnimatedBackground.js', () => ({
  default: ({ children }: { children: unknown }) => children,
}));
vi.mock('../components/Seo.js', () => ({ default: () => null }));

const { default: FastingTracker } = await import('./FastingTracker.js');
const { useAuthStore } = await import('../store/useAuthStore.js');
const { MOON_SIGHTING_KEY, HIJRI_COUNTRY_KEY } = await import('../utils/islamicCalendar.js');

const EID = '2027-03-11';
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
const REMOVE = 'Remove this fast log';
const open = (log: Partial<FastingLog> | null) => {
  h.log = log;
  render(createElement(MemoryRouter, null, createElement(FastingTracker)));
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(`${EID}T20:00:00+06:00`));
  localStorage.setItem(HIJRI_COUNTRY_KEY, 'BD');
  localStorage.setItem(MOON_SIGHTING_KEY, JSON.stringify([rec(9, '2027-02-09'), rec(10, EID)]));
  localStorage.setItem('bustandeen_location', JSON.stringify({ latitude: 23.8, longitude: 90.4 }));
  useAuthStore.setState({ user: { uid: 'u1' } as never });
  h.clear.mockReset();
  h.upsert.mockReset();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

it.each(['intended', 'completed'] as const)('a fast %s on Eid can be removed', (status) => {
  open({ date: EID, category: 'voluntary', voluntaryKind: 'general', status });
  expect(screen.getByText(/Today is Eid al-Fiṭr/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: REMOVE }));
  expect(h.clear).toHaveBeenCalledWith(EID);
  expect(h.upsert).not.toHaveBeenCalled(); // after Maghrib, yet not counted
});

it('with nothing logged there is nothing to remove', () => {
  open(null);
  expect(screen.getByText(/Today is Eid al-Fiṭr/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: REMOVE })).toBeNull();
});
