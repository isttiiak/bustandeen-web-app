import { useMemo } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { useCycleSummary, useIsFemale, type FardId } from './useCycle.js';
import { activeExcuses } from '../utils/rayhanahState.js';

// The one place every screen asks "is this prayer excused by Rayhanah?". The answer comes
// from the cycle summary, for past episodes as well as the running one: the server works
// it out from her answers and her school.
//
// Privacy: that summary is never saved on the device (utils/persistPolicy.ts), while the
// salat answers are. So the excused dates are joined to the salat data here, on screen,
// and must never be put in a salat response or in storage.

const NONE: FardId[] = [];

interface ExcusedOn {
  /** All five are excused: nothing to log, owe or make up that day. */
  whole: boolean;
  /** The prayers excused that day; on a start or end day only some of the five. */
  prayers: FardId[];
}

export function useExcusedOn(date: string): ExcusedOn {
  const data = useCycleSummary().data;
  return useMemo(() => {
    const days = data?.excusedDays ?? data?.partialDays;
    const prayers = days?.find((d) => d.date === date)?.excused ?? NONE;
    // A server that does not send `excusedDays` yet: the running episode only.
    const whole = data?.excusedDays ? prayers.length === 5 : activeExcuses(data?.active, date);
    return { whole, prayers };
  }, [data, date]);
}

/** The whole excused days, for calendars and lists. `known` is false for a sister until they
 * have arrived: do not call a day missed or offer its kaza before that. */
export function useExcusedDates(): { whole: ReadonlySet<string>; known: boolean } {
  const isFemale = useIsFemale();
  const data = useCycleSummary().data;
  return useMemo(
    () => ({
      whole: new Set(
        (data?.excusedDays ?? []).filter((d) => d.excused.length === 5).map((d) => d.date)
      ),
      known: !isFemale || !!data,
    }),
    [data, isFemale]
  );
}

/** An episode was added, changed or removed: the kaza, the analytics and the streaks that
 * step over its days are out of date too, not only the cycle screens. */
export function refreshAfterCycleChange(qc: QueryClient): void {
  for (const key of [['cycle'], ['salat'], ['fasting', 'summary'], ['quran', 'summary'], ['hifz']])
    void qc.invalidateQueries({ queryKey: key });
}
