import { useSyncExternalStore } from 'react';
import { useAuthStore } from '../store/useAuthStore.js';
import { useUiStore } from '../store/useUiStore.js';
import { prefsPulled, subscribePrefsPulled } from '../utils/prefsPulled.js';
import { prayersDue, salatToday } from '../utils/salatDay.js';
import { useIsFemale } from './useCycle.js';
import { useExcusedDates, useExcusedOn } from './useExcusedDays.js';

// Discreet mode is for a shared phone: nothing outside her own Rayhanah pages may say or
// hint that she has her period. An excused prayer looks like an ordinary one that is done,
// from the moment its time begins (five of them done at noon would be a hint too).
//
// This is only how it is drawn. Nothing is saved as prayed: the record stays the cycle's own
// dates, and the statistics leave those days out. A FAST is never drawn as done: the fasts of
// Ramadan are made up later, so such a day looks like any day with nothing logged.

const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const useDiscreet = (): boolean => useUiStore((s) => s.discreetMode);

/** Discreet mode for the prayer rows: only a sister has excused prayers to keep unseen. */
export function useDiscreetRows(): boolean {
  const isFemale = useIsFemale();
  return useDiscreet() && isFemale;
}

/** Discreet mode for the statistics, where a number of days or a blank weekday would tell. For
 * a sister it counts as on until her days and the setting itself (it follows her account) are
 * known; never for anyone else. */
export function useDiscreetStats(): boolean {
  const discreet = useDiscreet();
  const isFemale = useIsFemale();
  const { known } = useExcusedDates();
  const isDemo = useAuthStore((s) => s.isDemoMode);
  const settingKnown = useSyncExternalStore(subscribePrefsPulled, prefsPulled, prefsPulled);
  return isFemale && (discreet || !known || !(settingKnown || isDemo));
}

/** Whether the prayer calendar marks her excused days with a flower (her choice, off at first,
 * so the calendar can be shown to others). Discreet mode always hides them. */
export const useCalendarFlowers = (): boolean =>
  useUiStore((s) => s.salatCalendarFlowers && !s.discreetMode);

/** How many of a wholly excused day's five prayers are drawn as done: those that have begun. */
function excusedDoneCount(date: string, now: Date = new Date()): number {
  return date === salatToday(now) ? (prayersDue(now) ?? 5) : 5;
}

/** How to draw a prayer that is excused on `date`. */
export function excusedShownAs(
  id: string,
  date: string,
  discreet: boolean,
  now: Date = new Date()
): 'excused' | 'completed' | 'pending' {
  if (!discreet) return 'excused';
  return FIVE.indexOf(id) < excusedDoneCount(date, now) ? 'completed' : 'pending';
}

/** A day's number of settled prayers as it may be shown to others. The server leaves a wholly
 * excused day at what she logged (nothing), so it is five here; on a day with only some excused
 * it counts those from the start of the day, so here one whose time has not begun is left out. */
export function useShownDone(): (date: string, completed: number) => number {
  const today = salatToday();
  const { whole } = useExcusedDates();
  const { prayers } = useExcusedOn(today);
  return (date, completed) => {
    if (whole.has(date)) return excusedDoneCount(date);
    if (date !== today) return completed;
    return completed - prayers.filter((p) => excusedShownAs(p, today, true) === 'pending').length;
  };
}
