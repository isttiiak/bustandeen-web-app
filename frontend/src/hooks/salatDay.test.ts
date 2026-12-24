import { describe, expect, it } from 'vitest';
import hook from './useSalatLog.ts?raw';
import naflHook from './useNafl.ts?raw';
import trackerPage from '../pages/SalatTracker.tsx?raw';
// The tracker's state and handlers moved into these hooks (audit P4-1, PR 16).
import trackerState from '../components/salat/useSalatTrackerState.ts?raw';
import trackerNaflDebt from '../components/salat/useSalatNaflDebt.ts?raw';
import trackerCredit from '../components/salat/useSalatDhikrCredit.tsx?raw';
import trackerHandlers from '../components/salat/useSalatPrayerHandlers.tsx?raw';
import timeline from '../components/home/TodayTimeline.tsx?raw';
import ramadanCard from '../components/RamadanSalatCard.tsx?raw';

// Time audit 2026-11-29: salat is dated by the PRAYER date (utils/salatDay.ts), never
// the civil date and no longer the day setting, so Isha at 1 AM belongs to the day
// before in every setting. The rules themselves are tested in utils/dayModel.test.ts;
// this keeps a civil date or the setting from creeping back into the salat hook or the
// screens that write prayers.

const tracker = [trackerPage, trackerState, trackerNaflDebt, trackerCredit, trackerHandlers].join(
  '\n'
);
const surfaces = { hook, naflHook, tracker, timeline, ramadanCard };

describe('salat is dated by the prayer date', () => {
  it.each(Object.entries(surfaces))('%s uses no civil "today"', (_name, src) => {
    expect(src).not.toMatch(/placeToday|localTodayStr/);
  });

  it('every prayer and nafl write must name its day', () => {
    expect(hook).toMatch(/interface UpdatePrayerVars \{[^}]*\n {2}date: string;/);
    expect(hook).toMatch(/interface UpdateNaflVars \{[^}]*\n {2}date: string;/);
  });

  it('the log is read for a day the caller names', () => {
    expect(hook).toMatch(/export function useSalatLog\(date: string\)/);
  });

  it('the tracker and the Home timeline take "today" from salatToday', () => {
    expect(timeline).toContain('date: salatToday(now)');
    expect(hook).not.toContain('getTrackingDay');
    // The dhikr credit alone also needs the counter day, which the counts go to.
    expect([trackerPage, trackerState, trackerNaflDebt, trackerHandlers].join('')).not.toContain(
      'getTrackingDay'
    );
    expect(tracker).toMatch(/return todayStr\(\)|useState\(\(\) =>[\s\S]{0,200}todayStr\(\)/);
  });
});
