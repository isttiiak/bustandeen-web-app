// @vitest-environment jsdom
import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AutoMarkGate from './AutoMarkGate.js';

// The check-in of "Auto-mark prayers": what covers the app, and what an answer sends.

const { get, post, put, refresh } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock('../../lib/api.js', () => ({ default: { get, post, put } }));
vi.mock('../../utils/refreshZikrCounts.js', () => ({ refreshZikrCounts: refresh }));
vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (k: string, o?: { n?: string }) => (typeof o === 'object' && o.n ? `${k}:${o.n}` : k),
  }),
}));
const user = { uid: 'u', gender: 'male' };
vi.mock('../../store/useAuthStore.js', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ user }),
}));

const AUTO = {
  on: true,
  place: null,
  tasbeeh: false,
  ayatulKursi: false,
  every: 3,
  due: '2026-03-04',
  checkInDue: true,
  rev: 1,
  handled: null,
};
const five = (c: string) => ({ fajr: c, dhuhr: c, asr: c, maghrib: c, isha: c });
const DAYS = [
  { date: '2026-03-03', prayers: five('auto') },
  { date: '2026-03-04', prayers: five('waiting') },
];
const reply = (autoMark: object, days: unknown[] | null) => ({
  data: { ok: true, autoMark, checkIn: days && { due: '2026-03-04', days } },
});
const open = (seed?: object) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (seed) client.setQueryData(['salat', 'auto'], seed);
  render(createElement(QueryClientProvider, { client }, createElement(AutoMarkGate)));
};
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  vi.resetAllMocks();
  user.gender = 'male';
  document.body.innerHTML = '<div id="root"></div>';
});
afterEach(cleanup);

describe('the check-in', () => {
  it('covers the app, sends the corrections, and opens it again', async () => {
    get.mockResolvedValue(reply(AUTO, DAYS));
    post.mockResolvedValue(reply({ ...AUTO, checkInDue: false, due: '2026-03-08' }, null));
    open();
    await screen.findByTestId('auto-check-in');
    expect(document.getElementById('root')!.hasAttribute('inert')).toBe(true);
    expect(screen.getByText('autoMark.checkIn.markedOn:5')).toBeTruthy();
    expect(screen.getByText('autoMark.checkIn.waiting:5')).toBeTruthy();

    press('autoMark.checkIn.some');
    const asr = () => screen.getAllByRole('button', { name: /asr/i })[1]!;
    fireEvent.click(asr());
    fireEvent.click(asr());
    expect(asr().getAttribute('aria-label')).toContain('salatTracker.miss');
    get.mockResolvedValue(reply({ ...AUTO, checkInDue: false }, null));
    press('autoMark.checkIn.save:1');
    await waitFor(() => expect(screen.queryByTestId('auto-check-in')).toBeNull());
    expect(post.mock.calls[0]![1]).toEqual({
      due: '2026-03-04',
      changes: [{ date: '2026-03-04', prayer: 'asr', status: 'missed' }],
    });
    expect(document.getElementById('root')!.hasAttribute('inert')).toBe(false);
  });

  it('a save that fails never locks the app', async () => {
    get.mockResolvedValue(reply(AUTO, DAYS));
    post.mockRejectedValue(new Error('offline'));
    open();
    await screen.findByTestId('auto-check-in');
    press('autoMark.checkIn.yes');
    fireEvent.click(await screen.findByRole('button', { name: 'autoMark.checkIn.later' }));
    expect(screen.queryByTestId('auto-check-in')).toBeNull();
  });

  it('a kept answer does not cover the app; only a fresh one does', async () => {
    get.mockRejectedValue(new Error('offline'));
    open(reply(AUTO, DAYS).data);
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(screen.queryByTestId('auto-check-in')).toBeNull();
  });

  it('a sister: not shown before her excused prayers are known, nor when all are excused', async () => {
    user.gender = 'female';
    let cycle: (v: unknown) => void = () => {};
    get.mockImplementation((url: string) =>
      url.includes('/cycle/')
        ? new Promise((r) => (cycle = r))
        : Promise.resolve(reply(AUTO, [DAYS[1]]))
    );
    post.mockResolvedValue(reply({ ...AUTO, checkInDue: false }, null));
    open();
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
    expect(screen.queryByTestId('auto-check-in')).toBeNull();
    const excused = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    cycle({ data: { excusedDays: [{ date: '2026-03-04', excused }] } });
    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(post.mock.calls[0]![1]).toEqual({ due: '2026-03-04', changes: [] });
    expect(screen.queryByTestId('auto-check-in')).toBeNull();
  });
});

describe('the zikr counter', () => {
  it('is read again when the mode adds to it, and left alone otherwise', async () => {
    get.mockResolvedValue(reply({ ...AUTO, checkInDue: false }, null));
    open();
    await waitFor(() => expect(get).toHaveBeenCalled());
    expect(refresh).not.toHaveBeenCalled();
    cleanup();
    get.mockResolvedValue(reply({ ...AUTO, checkInDue: false, tasbeeh: true }, null));
    open();
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  });
});
