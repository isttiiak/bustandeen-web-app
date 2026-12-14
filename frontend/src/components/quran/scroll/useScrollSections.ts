import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadSurahArabic, type AyahText } from '../../../utils/quranData.js';
import type { QuranReaderState } from '../useQuranReader.js';

/** One surah (or the chosen part of it) laid out in a scrolling view. */
export interface ScrollSection {
  surah: number;
  /** The whole surah's text; an āyah's place in it is its `idx` everywhere */
  ayat: AyahText[];
  /** What is shown of it */
  from: number;
  to: number;
}

/**
 * List shows one surah. Page goes on: the next surah's Arabic is added below
 * before the reader gets there. A selection (duʿā, a few āyāt) stays itself.
 */
export function useScrollSections(reader: QuranReaderState) {
  const { view, mode, surahNo, ayat, loading, firstIdx, lastIdx, readingOf } = reader;
  const endless = view === 'page' && mode !== 'bundle';
  const ready = !loading && ayat.length > 0;

  const single = useMemo<ScrollSection[]>(
    () => (ready ? [{ surah: surahNo, ayat, from: firstIdx, to: lastIdx }] : []),
    [ready, surahNo, ayat, firstIdx, lastIdx]
  );

  const [flow, setFlow] = useState<ScrollSection[]>([]);
  const [failed, setFailed] = useState(false);
  const loadingRef = useRef(false);

  // Opened on a surah that is not on the page yet: the page starts there.
  const onPage = flow.some((s) => s.surah === surahNo);
  useEffect(() => {
    if (!endless) setFlow([]);
    else if (ready && !onPage) {
      setFlow([{ surah: surahNo, ayat, from: 0, to: ayat.length - 1 }]);
      setFailed(false);
    }
  }, [endless, ready, onPage, surahNo, ayat]);

  const lastSurah = flow[flow.length - 1]?.surah ?? 114;
  const loadNext = useCallback(() => {
    if (!endless || loadingRef.current || lastSurah >= 114) return;
    const next = lastSurah + 1;
    loadingRef.current = true;
    loadSurahArabic(next)
      .then((text) => {
        readingOf(next).restart(); // reached again, it is a new reading
        setFailed(false);
        setFlow((prev) =>
          prev[prev.length - 1]?.surah === lastSurah
            ? [...prev, { surah: next, ayat: text, from: 0, to: text.length - 1 }]
            : prev
        );
      })
      .catch(() => setFailed(true))
      .finally(() => {
        loadingRef.current = false;
      });
  }, [endless, lastSurah, readingOf]);

  return {
    sections: endless ? flow : single,
    endless,
    hasMore: endless && lastSurah < 114,
    failed,
    loadNext,
  };
}
