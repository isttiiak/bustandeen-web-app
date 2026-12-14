import { useCallback, useRef } from 'react';
import type { useQuranSummary, useReadAyat } from '../../hooks/useQuran.js';
import type { useQuranReadingSession } from '../../hooks/useQuranReadingSession.js';
import type { AyahText } from '../../utils/quranData.js';
import { celebrateGoal, celebrateKhatm } from '../../utils/celebrate.js';
import type { ReaderMode } from './useReaderText.js';

/** Sends what was read, in small batches per surah, whatever the view. */
export function useReadingLog({
  user,
  mode,
  countsGoal,
  readAyat,
  summary,
  addAyat,
}: {
  user: unknown;
  mode: ReaderMode;
  countsGoal: boolean;
  readAyat: ReturnType<typeof useReadAyat>['mutate'];
  summary: ReturnType<typeof useQuranSummary>['data'];
  addAyat: ReturnType<typeof useQuranReadingSession>['addAyat'];
}) {
  // Āyāt read but not yet sent, by their number in their surah
  const unsentRef = useRef(new Map<number, number[]>());
  // How many of them the day's count does not have yet
  const pendingRef = useRef(0);

  const flush = useCallback(
    (surah: number, completedSurah = false) => {
      const unsent = unsentRef.current.get(surah) ?? [];
      // Khatam is its own journey: its surahs never count toward "top surahs".
      const credit = completedSurah && mode !== 'khatam';
      if ((!unsent.length && !credit) || !user || !countsGoal) return;
      unsentRef.current.delete(surah);
      pendingRef.current -= unsent.length;
      readAyat(
        {
          surah,
          track: mode === 'khatam' ? 'khatam' : 'read',
          ayat: unsent,
          completedSurah: credit,
        },
        {
          onSuccess: (r) => {
            if (r.khatmCompleted) celebrateKhatm();
          },
        }
      );
    },
    [user, mode, countsGoal, readAyat]
  );
  const flushAll = useCallback(() => {
    for (const surah of [...unsentRef.current.keys()]) flush(surah);
  }, [flush]);

  /** An āyah that is new reading (utils/surahReading.ts). */
  const log = useCallback(
    (surah: number, a: AyahText) => {
      if (!countsGoal) return; // bundles/duas don't count toward the goal
      // In a khatam nothing behind its bookmark is new.
      if (mode === 'khatam' && summary && a.number - 1 < summary.profile.currentAyah) return;
      const unsent = unsentRef.current.get(surah) ?? [];
      unsent.push(a.numberInSurah);
      unsentRef.current.set(surah, unsent);
      addAyat(surah, [a.numberInSurah]);
      pendingRef.current += 1;
      const before = (summary?.todayAyat ?? 0) + pendingRef.current - 1;
      const goal = summary?.profile.dailyGoalAyat ?? 1;
      if (before < goal && before + 1 >= goal) celebrateGoal();
      if (unsent.length >= 5) flush(surah);
    },
    [flush, summary, countsGoal, addAyat, mode]
  );

  return { pendingRef, log, flush, flushAll };
}
