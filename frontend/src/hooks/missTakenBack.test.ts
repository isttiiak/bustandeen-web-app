// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { createElement, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';

// A Miss taken back on a counted day is the server's automatic Miss again (kazaUnmark.e2e):
// the tracker reads it back after the tap, without a reload.

const api = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock('../lib/api.js', () => ({ default: api }));

const { useAuthStore } = await import('../store/useAuthStore.js');
const { useSalatLog, useUpdatePrayer } = await import('./useSalatLog.js');

it('shows the automatic Miss after the second tap', async () => {
  const date = '2026-12-20';
  const log = (fajr: object) => ({ data: { ok: true, log: { date, prayers: { fajr } } } });
  const debt = { totalOwed: 4 };
  useAuthStore.setState({ user: { uid: 'u1', email: null, displayName: null } });
  api.get.mockResolvedValue(log({ status: 'missed' }));
  const qc = new QueryClient();
  qc.setQueryData(['salat', 'debt'], debt);
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: qc }, children);
  const { result } = renderHook(() => ({ log: useSalatLog(date), tap: useUpdatePrayer() }), {
    wrapper,
  });
  await waitFor(() => expect(result.current.log.data?.prayers.fajr?.status).toBe('missed'));

  const automatic = log({ status: 'missed', auto: true });
  api.get.mockResolvedValue(automatic);
  api.patch.mockResolvedValue(automatic);
  await act(() => result.current.tap.mutateAsync({ prayer: 'fajr', status: 'pending', date }));
  await waitFor(() =>
    expect(result.current.log.data?.prayers.fajr).toEqual({ status: 'missed', auto: true })
  );
  // The optimistic step never guesses the count; it is read again.
  expect(qc.getQueryData(['salat', 'debt'])).toEqual(debt);
  expect(qc.getQueryState(['salat', 'debt'])?.isInvalidated).toBe(true);
});
