// @vitest-environment jsdom
import { createElement } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PRAYER_META } from '@bustandeen/core';
import SalatPrayerRow from './SalatPrayerRow.js';
import { STATUS_STYLE } from './salatParts.js';
import type { PrayerStatus } from '../../hooks/useSalatLog.js';

// WEB-04: a Miss the app counted by itself says so, and a past prayer nobody marked says it
// is not logged. The person's own Miss reads as a plain Miss.

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (k: string, fallback?: unknown) => (typeof fallback === 'string' ? fallback : k),
  }),
}));

const row = (
  status: PrayerStatus,
  entry: Record<string, unknown>,
  isToday = false,
  willMarkAt: string | null = null
) =>
  render(
    createElement(SalatPrayerRow, {
      prayer: PRAYER_META[0]!,
      prayerId: 'fajr',
      entry: { status, ...entry } as never,
      status,
      style: STATUS_STYLE[status],
      isCurrent: false,
      isOverdue: false,
      isToday,
      isFuture: false,
      isJumuah: false,
      isQasrRow: false,
      rowTravel: false,
      joinedEarly: false,
      hasSubTag: false,
      prayerStartTime: null,
      prayerEndTime: null,
      ishaFinalEndTime: null,
      willMarkAt,
      handleStatus: () => {},
    })
  );

afterEach(cleanup);

describe('a prayer row on a past day', () => {
  it('an automatic Miss: "Not logged, counted as owed", Miss pressed with a dashed border', () => {
    row('missed', { auto: true });
    expect(screen.getByText('Not logged, counted as owed')).toBeTruthy();
    const miss = screen.getByRole('button', { name: /Miss/ });
    expect(miss.getAttribute('aria-pressed')).toBe('true');
    expect(miss.className).toContain('border-dashed');
  });

  it("the person's own Miss: no automatic label, a solid border", () => {
    row('missed', {});
    expect(screen.queryByText('Not logged, counted as owed')).toBeNull();
    expect(screen.getByRole('button', { name: /Miss/ }).className).not.toContain('border-dashed');
  });

  it('unmarked: "Not logged"', () => {
    row('pending', {});
    expect(screen.getByText('Not logged')).toBeTruthy();
  });

  it('today, unmarked: no label (the day is not over)', () => {
    row('pending', {}, true);
    expect(screen.queryByText('Not logged')).toBeNull();
  });
});

describe('"Auto-mark prayers" on a row', () => {
  it('a prayer the app marked Done says so, with its place only when there is one', () => {
    row('completed', { auto: true }, true);
    expect(screen.getByText('autoMark.marked')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Done/ }).className).toContain('border-dashed');
    cleanup();
    row('completed', { auto: true, location: 'mosque' }, true);
    expect(screen.getByText('autoMark.marked · salatTracker.locMosque')).toBeTruthy();
    cleanup();
    row('completed', { location: 'mosque' }, true);
    expect(screen.queryByText(/autoMark/)).toBeNull();
  });

  it('an open prayer says when it will be marked', () => {
    row('pending', {}, true, '6:31 AM');
    expect(screen.getByText('autoMark.willMark')).toBeTruthy();
  });
});
