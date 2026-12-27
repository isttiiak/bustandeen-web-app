import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadSurahArabic, type AyahText } from '../../../utils/quranData.js';
import {
  loadMushafIndex,
  loadMushafPage,
  MUSHAF_PAGES,
  pageOf,
  partsOf,
  type MushafLine,
} from '../../../utils/mushaf.js';
import { loadMushafFont, type MushafLook } from '../../../utils/mushafFont.js';
import { SURAH_AYAH_COUNTS } from '../../../utils/surahAyahCounts.js';
import type { QuranReaderState } from '../useQuranReader.js';
import type { ScrollSection } from './useScrollSections.js';

interface MushafPageData {
  page: number;
  lines: MushafLine[];
}
interface Flow {
  /** The page it was opened at */
  origin: number;
  pages: MushafPageData[];
  texts: Map<number, AyahText[]>;
}

/** The number of a surah's first āyah in the whole Quran */
const firstNumberOf = (surah: number): number =>
  SURAH_AYAH_COUNTS.slice(0, surah).reduce((sum, n) => sum + n, 1);

/** A page is shown only when all of it is here: its lines, its font, and our own text of its
 * āyāt, for screen readers and for what is done with an āyah. */
async function loadWhole(page: number, look: MushafLook) {
  const [lines] = await Promise.all([loadMushafPage(page), loadMushafFont(page, look)]);
  // The basmala above a surah is drawn with the font of page 1, where it is an āyah.
  if (lines.some((line) => 'basmala' in line)) await loadMushafFont(1, look);
  const surahs = [...new Set(partsOf(lines).map((part) => part.surah))];
  const texts = await Promise.all(
    surahs.map(async (surah) => [surah, await loadSurahArabic(surah)] as const)
  );
  return { lines, texts };
}

/** The pages of the muṣḥaf from the reader's place on, and the ones before when asked for. */
export function useMushafPages(reader: QuranReaderState, active: boolean, look: MushafLook) {
  const { surahNo, idx, current, loading, readingOf } = reader;
  // Scrolled into another surah, the reader has its number a moment before its text and place.
  const isSettled = current?.number === firstNumberOf(surahNo) + idx;
  const hasText = !!current;
  const [flow, setFlow] = useState<Flow | null>(null);
  const [failed, setFailed] = useState(false);
  const busyRef = useRef(false);
  const lookRef = useRef(look);
  lookRef.current = look;

  const isHere = useMemo(
    () =>
      !!flow?.pages.some(({ lines }) =>
        partsOf(lines).some((p) => p.begins && p.surah === surahNo && p.ayah === idx + 1)
      ),
    [flow, surahNo, idx]
  );

  // Opened, or taken to an āyah that is not on these pages: they begin at its page.
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    // Without a text yet, or because it cannot be loaded: never the pages of another surah.
    if (!active || !hasText) {
      setFlow(null);
      setFailed(false);
      return;
    }
    if (loading || !isSettled || isHere) return;
    let alive = true;
    setFlow(null);
    setFailed(false);
    loadMushafIndex()
      .then(async (index) => {
        const page = pageOf(index, surahNo, idx + 1);
        const { lines, texts } = await loadWhole(page, lookRef.current);
        if (alive) setFlow({ origin: page, pages: [{ page, lines }], texts: new Map(texts) });
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [active, loading, hasText, isSettled, isHere, surahNo, idx, attempt]);

  const firstPage = flow?.pages[0]?.page ?? 1;
  const lastPage = flow?.pages[flow.pages.length - 1]?.page ?? MUSHAF_PAGES;
  const origin = flow?.origin;

  const add = useCallback(
    (page: number) => {
      if (origin === undefined || busyRef.current || page < 1 || page > MUSHAF_PAGES) return;
      busyRef.current = true;
      loadWhole(page, lookRef.current)
        .then(({ lines, texts }) => {
          setFailed(false);
          setFlow((prev) => {
            // Taken elsewhere in the meantime
            const first = prev?.pages[0]?.page ?? 0;
            const last = prev?.pages[prev.pages.length - 1]?.page ?? 0;
            if (prev?.origin !== origin || (page !== last + 1 && page !== first - 1)) return prev;
            const own = { page, lines };
            return {
              origin,
              pages: page > last ? [...prev.pages, own] : [own, ...prev.pages],
              texts: new Map([...prev.texts, ...texts]),
            };
          });
        })
        .catch(() => setFailed(true))
        .finally(() => {
          busyRef.current = false;
        });
    },
    [origin]
  );
  const loadNext = useCallback(() => add(lastPage + 1), [add, lastPage]);
  const loadBefore = useCallback(() => add(firstPage - 1), [add, firstPage]);
  const retry = useCallback(() => {
    if (origin === undefined) setAttempt((n) => n + 1);
    else loadNext();
  }, [origin, loadNext]);

  // A surah that begins further on is a new reading of it.
  const begunRef = useRef<{ origin?: number; surahs: Set<number> }>({ surahs: new Set() });
  const sections = useMemo<ScrollSection[]>(() => {
    const bounds = new Map<number, { from: number; to: number }>();
    for (const { surah, ayah } of flow ? flow.pages.flatMap((p) => partsOf(p.lines)) : []) {
      const known = bounds.get(surah);
      bounds.set(surah, { from: known?.from ?? ayah - 1, to: ayah - 1 });
    }
    return [...bounds].map(([surah, at]) => ({ surah, ayat: flow?.texts.get(surah) ?? [], ...at }));
  }, [flow]);
  useEffect(() => {
    const begun = begunRef.current;
    if (begun.origin !== origin) {
      begunRef.current = { origin, surahs: new Set(sections.map((s) => s.surah)) };
      return;
    }
    const known = Math.max(0, ...begun.surahs);
    for (const { surah } of sections) {
      if (surah > known) readingOf(surah).restart();
      begun.surahs.add(surah);
    }
  }, [sections, origin, readingOf]);

  return {
    pages: flow?.pages ?? [],
    origin,
    sections,
    hasMore: !!flow && lastPage < MUSHAF_PAGES,
    pageBefore: flow && firstPage > 1 ? firstPage - 1 : null,
    failed,
    loadNext,
    loadBefore,
    retry,
  };
}
export type MushafPagesState = ReturnType<typeof useMushafPages>;
