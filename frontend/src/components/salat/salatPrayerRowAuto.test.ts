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
  useTranslation: () => ({ t: (_k: string, fallback: string) => fallback }),
}));

const row = (status: PrayerStatus, entry: Record<string, unknown>, isToday = false) =>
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
