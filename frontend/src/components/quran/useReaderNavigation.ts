import { useCallback, useEffect, useRef, type MutableRefObject } from 'react';
import toast from 'react-hot-toast';
import type { TFunction, i18n as I18n } from 'i18next';
import type { NavigateFunction } from 'react-router';
import type { useSetResume } from '../../hooks/useQuran.js';
import type { QuranicDua } from '../../utils/quranMeta.js';
import { setLastRead } from '../../utils/quranLastRead.js';
import type { SurahReading } from '../../utils/surahReading.js';
import { clearResume, saveResume } from '../../utils/quranReaderResume.js';
import { surahDisplayName, type AyahText, type SurahMeta } from '../../utils/quranData.js';
import { celebrateKhatm, celebrateSmall } from '../../utils/celebrate.js';
import type { ReaderMode } from './useReaderText.js';
import type { useReadingLog } from './useReadingLog.js';

/** Deciding what was read, saving the place, and moving between ayat and surahs. */
export function useReaderNavigation({
  user,
  surahNo,
  mode,
  countsGoal,
  usesResume,
  readingLog,
  setResumeServer,
  ayat,
  stopAudio,
  idx,
  setIdx,
  lastIdx,
  firstIdx,
  surahMeta,
  dua,
  navigate,
  t,
  i18n,
  reading,
  suppressSaveRef,
}: {
  user: unknown;
  surahNo: number;
  mode: ReaderMode;
  countsGoal: boolean;
  usesResume: boolean;
  readingLog: ReturnType<typeof useReadingLog>;
  setResumeServer: ReturnType<typeof useSetResume>['mutate'];
  ayat: AyahText[];
  stopAudio: () => void;
  idx: number;
  setIdx: (idx: number) => void;
  lastIdx: number;
  firstIdx: number;
  surahMeta: SurahMeta | null;
  dua: QuranicDua | null;
  navigate: NavigateFunction;
  t: TFunction;
  i18n: I18n;
  reading: SurahReading;
  suppressSaveRef: MutableRefObject<boolean>;
}) {
  const { log, flush, flushAll } = readingLog;
  const resumeSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Jumped forward over āyāt: reaching the end is then not the whole surah
  const skippedRef = useRef(false);
  useEffect(() => {
    skippedRef.current = false;
  }, [surahNo]);

  // Push the resume position to the server, debounced — cheap and idempotent.
  const unsyncedRef = useRef<(() => void) | null>(null);
  const syncNow = useCallback(() => {
    if (resumeSyncTimerRef.current) clearTimeout(resumeSyncTimerRef.current);
    unsyncedRef.current?.();
    unsyncedRef.current = null;
  }, []);
  const syncResume = useCallback(
    (ayah: number) => {
      if (!user) return;
      if (resumeSyncTimerRef.current) clearTimeout(resumeSyncTimerRef.current);
      const reach = ayah > 0 ? reading.reach() : undefined;
      unsyncedRef.current = () =>
        setResumeServer({ surah: surahNo, ayah, ...(reach ? { reach } : {}) });
      resumeSyncTimerRef.current = setTimeout(syncNow, 1500);
    },
    [user, surahNo, setResumeServer, reading, syncNow]
  );

  // Leaving the surah: the place first, so a reload of the summary has it.
  useEffect(() => syncNow, [surahNo, syncNow]);
  useEffect(() => flushAll, [surahNo, flushAll]); // on unmount / surah change

  // A phone may close a page it put in the background: send what was read first.
  useEffect(() => {
    const onHide = () => {
      if (!document.hidden) return;
      syncNow();
      flushAll();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [syncNow, flushAll]);

  const markRead = useCallback(
    (ayahIdx: number) => {
      if (!countsGoal) return; // bundles/duas don't count toward the goal
      const a = ayat[ayahIdx];
      if (!a) return;
      // Stepping back to re-read for the meaning, then forward again, is not new
      // reading.
      if (reading.pass(ayahIdx)) log(surahNo, a);
    },
    [ayat, log, countsGoal, reading, surahNo]
  );

  // ── navigation ──
  /** Makes this āyah the place to come back to, in any view. */
  const placeAt = useCallback(
    (next: number) => {
      setIdx(next);
      // Home's Quran "Continue" (khatam off) goes to the last place read, in
      // any mode except a bounded bundle.
      const at = ayat[next];
      if (at && mode !== 'bundle') setLastRead({ surah: surahNo, ayah: at.numberInSurah });
      // A surah scrolled to its end is finished: it opens from the start again.
      if (usesResume && !suppressSaveRef.current && !reading.isWhole(ayat.length - 1)) {
        const a = ayat[next];
        if (a) {
          saveResume(surahNo, a.numberInSurah, reading.reach());
          syncResume(a.numberInSurah);
        }
      }
    },
    [usesResume, ayat, surahNo, syncResume, mode, setIdx, suppressSaveRef, reading]
  );
  const goToIdx = useCallback(
    (next: number) => {
      stopAudio();
      placeAt(next);
    },
    [stopAudio, placeAt]
  );

  /** The jump menu. Its first āyah starts the surah again, as a new reading. */
  const jumpTo = useCallback(
    (next: number) => {
      const skips = reading.jump(next);
      skippedRef.current = next > 0 && (skips || skippedRef.current);
      goToIdx(next);
    },
    [goToIdx, reading]
  );

  const finishAndRedirect = useCallback(
    (msg: string) => {
      suppressSaveRef.current = true;
      clearResume(surahNo);
      syncResume(0); // clear on the server too
      celebrateSmall();
      toast.success(msg, { id: 'reader-done', duration: 2200 });
      // Finishing a duʿā returns to the DUA SECTION of the Quran home, not the
      // top of the page (Istiak: landing mid-page felt wrong).
      setTimeout(() => navigate(dua ? '/quran#duas' : '/quran'), 850);
    },
    [surahNo, navigate, syncResume, dua, suppressSaveRef]
  );

  /** On from the end of the surah. `whole`: it was read to there, so it is done
   * (scrolling on from the middle is not). */
  const leaveSurah = useCallback(
    (whole: boolean) => {
      stopAudio();
      if (mode === 'bundle') {
        finishAndRedirect(
          t('quranReader.bundleComplete', 'Complete. May it protect and bless you')
        );
        return;
      }
      // Left from its end: there is no place in it to go back to.
      clearResume(surahNo);
      syncResume(0);
      if (mode === 'single' && !whole) navigate('/quran');
      else if (mode === 'single') {
        finishAndRedirect(
          t('quranReader.singleComplete', '{{name}} complete', {
            name: surahMeta
              ? surahDisplayName(surahMeta, i18n.language)
              : t('quranReader.surah', 'Surah'),
          })
        );
      } else if (surahNo < 114) {
        suppressSaveRef.current = true;
        if (whole) celebrateSmall();
        if (whole)
          toast.success(
            t('quranReader.surahDone', '{{name}} completed, alhamdulillah', {
              name: surahMeta
                ? surahDisplayName(surahMeta, i18n.language)
                : t('quranReader.surah', 'Surah'),
            }),
            { id: 'surah-done', duration: 2200 }
          );
        // REPLACE so Back returns to where you came from — not the finished surah
        // — and so you can't step back into the previous surah.
        navigate(`/quran/read/${surahNo + 1}?mode=${mode}`, { replace: true });
      } else if (!whole) navigate('/quran');
      else {
        finishAndRedirect(t('quranReader.khatmComplete', 'Khatm complete. Allahu akbar!'));
        celebrateKhatm();
      }
    },
    [
      stopAudio,
      mode,
      surahNo,
      surahMeta,
      navigate,
      finishAndRedirect,
      syncResume,
      t,
      i18n.language,
      suppressSaveRef,
    ]
  );

  const goNext = useCallback(() => {
    if (!ayat.length) return; // nothing on screen: nothing read, no surah finished
    if (idx < lastIdx) {
      markRead(idx); // moving past the current ayah = it was read
      goToIdx(idx + 1);
      return;
    }
    // free / khatam / single reached the surah's end
    if (mode !== 'bundle') {
      // Read whole in a scrolling view first: that one was credited already.
      const credited = reading.isWhole(lastIdx);
      markRead(idx);
      flush(surahNo, !skippedRef.current && !credited); // credits the surah completion
    }
    leaveSurah(true);
  }, [ayat.length, idx, lastIdx, markRead, goToIdx, flush, mode, surahNo, leaveSurah, reading]);

  /** The surah before this one, from its start (not inside a khatam or a selection). */
  const goPrevSurah = useCallback(() => {
    stopAudio();
    navigate(`/quran/read/${surahNo - 1}?mode=${mode}`, { replace: true });
  }, [stopAudio, navigate, surahNo, mode]);
  const hasPrevSurah = mode === 'free' && surahNo > 1;

  /** Āyāt of this or (in the Page view) another surah, read by scrolling. Once
   * the whole surah is, it is credited and has no place to go back to. */
  const markScrolled = useCallback(
    (surah: number, of: SurahReading, text: readonly AyahText[], indexes: readonly number[]) => {
      const before = of.isWhole(text.length - 1);
      for (const i of indexes) {
        const a = text[i];
        if (a && of.read(i)) log(surah, a);
      }
      if (mode === 'bundle' || before || !of.isWhole(text.length - 1)) return;
      flush(surah, true);
      if (!usesResume) return;
      clearResume(surah);
      if (surah === surahNo) syncResume(0);
      else if (user) setResumeServer({ surah, ayah: 0 });
    },
    [log, flush, mode, usesResume, surahNo, syncResume, user, setResumeServer]
  );

  const goPrev = useCallback(() => {
    if (idx > firstIdx) goToIdx(idx - 1);
  }, [idx, firstIdx, goToIdx]);

  return {
    syncResume,
    jumpTo,
    placeAt,
    goNext,
    goPrev,
    leaveSurah,
    goPrevSurah,
    hasPrevSurah,
    markScrolled,
  };
}
