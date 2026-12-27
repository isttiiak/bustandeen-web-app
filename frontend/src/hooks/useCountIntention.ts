import { useEffect, useRef } from 'react';
import { isFastQueued, type FastingLog, type UpsertFastingVars } from './useFasting.js';
import { useCycleActive } from './useCycle.js';
import { activeExcuses } from '../utils/rayhanahState.js';
import { useExcusedDates, useExcusedOn } from './useExcusedDays.js';

/**
 * Counts today's intended fast as completed once Maghrib has passed. Past days are counted by the
 * server when the summary loads; today's needs the local Maghrib, which only the client knows.
 *
 * Never on a day of her Rayhanah, its first and last day included, nor before her days have
 * arrived: whether that fast stood is hers to say, with "I completed it!".
 *
 * Only from a log the server gave after Maghrib. An older copy may miss that the fast was broken or
 * removed on another device, and this save would write over that. So an older copy is read again
 * first; offline nothing is counted, and "I completed it!" is there.
 */
export function useCountIntention(
  day: {
    data: FastingLog | null | undefined;
    /** When the server last gave the log; 0 for a tap that is still being saved. */
    dataUpdatedAt: number;
    refetch: (options: { cancelRefetch: boolean }) => unknown;
  },
  today: string,
  maghrib: Date | null,
  save: (vars: UpsertFastingVars) => void
): void {
  const { data: log, dataUpdatedAt: readAt, refetch } = day;
  const active = useCycleActive();
  const { known } = useExcusedDates();
  const hers = useExcusedOn(today).prayers.length > 0 || activeExcuses(active, today);
  const counted = useRef<string | null>(null);
  const asked = useRef<string | null>(null);
  useEffect(() => {
    if (counted.current === today || !known || hers) return;
    if (!log || log.status !== 'intended' || log.date !== today) return;
    if (!maghrib || new Date() <= maghrib) return;
    if (readAt <= maghrib.getTime()) {
      // A tap being saved is read again by its own save.
      if (readAt > 0 && asked.current !== today) {
        asked.current = today;
        void refetch({ cancelRefetch: false });
      }
      return;
    }
    // A change made offline is newer than what the server just said.
    if (isFastQueued(today)) return;
    counted.current = today;
    save({
      date: log.date,
      category: log.category,
      voluntaryKind: log.voluntaryKind,
      vowId: log.vowId,
      status: 'completed',
      hijri: log.hijri,
    });
  }, [log, readAt, refetch, today, maghrib, known, hers, save]);
}
