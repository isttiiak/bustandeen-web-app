import { useEffect, useRef } from 'react';
import type { FastingLog, UpsertFastingVars } from './useFasting.js';
import { useCycleActive } from './useCycle.js';
import { useExcusedDates, useExcusedOn } from './useExcusedDays.js';

/**
 * Counts today's intended fast as completed once Maghrib has passed. Past days are counted by the
 * server when the summary loads; today's needs the local Maghrib, which only the client knows.
 *
 * Never on a day of her Rayhanah, its first and last day included, nor before her days have
 * arrived: whether that fast stood is hers to say, with "I completed it!".
 */
export function useCountIntention(
  log: FastingLog | null | undefined,
  today: string,
  maghrib: Date | null,
  save: (vars: UpsertFastingVars) => void
): void {
  const active = useCycleActive();
  const { known } = useExcusedDates();
  const hers =
    useExcusedOn(today).prayers.length > 0 || (active !== null && today >= active.startDate);
  const counted = useRef(false);
  useEffect(() => {
    if (counted.current || !known || hers) return;
    if (!log || log.status !== 'intended' || log.date !== today) return;
    if (!maghrib || new Date() <= maghrib) return;
    counted.current = true;
    save({
      date: log.date,
      category: log.category,
      voluntaryKind: log.voluntaryKind,
      vowId: log.vowId,
      status: 'completed',
      hijri: log.hijri,
    });
  }, [log, today, maghrib, known, hers, save]);
}
