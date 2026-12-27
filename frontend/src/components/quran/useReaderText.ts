import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import toast from 'react-hot-toast';
import type { TFunction } from 'i18next';
import type { useQuranSummary } from '../../hooks/useQuran.js';
import { getReach, getResume, saveResume } from '../../utils/quranReaderResume.js';
import type { SurahReading } from '../../utils/surahReading.js';
import {
  loadSurahList,
  loadSurahText,
  selectedTranslations,
  type AyahText,
  type SurahMeta,
} from '../../utils/quranData.js';

const READER_MODES = ['free', 'khatam', 'bundle', 'single'] as const;
export type ReaderMode = (typeof READER_MODES)[number];

/** The `mode` of a reader link; anything unknown is a free read. */
export function readerMode(raw: string | null): ReaderMode {
  return READER_MODES.find((m) => m === raw) ?? 'free';
}

export interface CarriedSurah {
  surah: number;
  ayat: AyahText[];
  idx: number;
}

/** The surah's text, the position in it, and the "continue where you left off?" offer. */
export function useReaderText({
  surahNo,
  startAyah,
  endAyah,
  hasStart,
  mode,
  usesResume,
  showTranslit,
  user,
  summary,
  reading,
  suppressSaveRef,
  carriedRef,
  t,
}: {
  surahNo: number;
  startAyah: number;
  endAyah: number | null;
  hasStart: boolean;
  mode: ReaderMode;
  usesResume: boolean;
  showTranslit: boolean;
  user: unknown;
  summary: ReturnType<typeof useQuranSummary>['data'];
  reading: SurahReading;
  suppressSaveRef: MutableRefObject<boolean>;
  /** The surah the Page view has just scrolled into: its text is on screen. */
  carriedRef: MutableRefObject<CarriedSurah | null>;
  t: TFunction;
}) {
  const resumePromptDoneRef = useRef(false);
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [ayat, setAyat] = useState<AyahText[]>([]);
  const [loading, setLoading] = useState(true);
  const [idx, setIdx] = useState(0); // index within `ayat`
  const [resumeAyah, setResumeAyah] = useState<number | null>(null); // continue-or-restart prompt
  // Which translations (and transliteration) the loaded text carries, to
  // notice a language switch or a change made in the settings drawer.
  const loadedEditionsRef = useRef<string | null>(null);
  // Read on every render (a small storage read): the app re-renders when the
  // language changes, and that is when the default translation changes.
  const editionsKey = `${selectedTranslations().join(',')}|${showTranslit ? 'tr' : ''}`;

  const surahMeta = useMemo(
    () => surahs.find((s) => s.number === surahNo) ?? null,
    [surahs, surahNo]
  );

  const current = ayat[idx] ?? null;
  const lastIdx = endAyah ? Math.min(ayat.length - 1, endAyah - 1) : ayat.length - 1;
  const firstIdx = mode === 'bundle' ? startAyah - 1 : 0;

  // ── data ──
  useEffect(() => {
    const carried = carriedRef.current;
    carriedRef.current = null;
    if (carried?.surah === surahNo) {
      setAyat(carried.ayat);
      setIdx(carried.idx);
      setLoading(false);
      setResumeAyah(null);
      resumePromptDoneRef.current = true;
      suppressSaveRef.current = false;
      // Arabic only so far: the effect below adds the translations.
      loadedEditionsRef.current = '';
      return;
    }
    let alive = true;
    setLoading(true);
    // The surah before must not stand in for this one when it cannot be loaded.
    setAyat([]);
    setIdx(0);
    setResumeAyah(null);
    resumePromptDoneRef.current = false;
    suppressSaveRef.current = false;
    const key = `${selectedTranslations().join(',')}|${showTranslit ? 'tr' : ''}`;
    loadedEditionsRef.current = key;
    // The lines that came after the Arabic, perhaps before the list
    let late: AyahText[] | undefined;
    // The surah list is only the header (name, ayah count); the Arabic is
    // bundled, so a failed list (offline before it was ever cached) must not
    // stop the surah from opening.
    Promise.all([
      loadSurahList().catch((): SurahMeta[] => []),
      loadSurahText(surahNo, undefined, showTranslit, (text) => {
        late = text;
        // Not over a translation chosen in the meantime
        if (alive && loadedEditionsRef.current === key) setAyat(text);
      }),
    ])
      .then(([list, text]) => {
        if (!alive) return;
        setSurahs(list);
        setAyat(late ?? text);
        const initialIdx = Math.min(text.length - 1, Math.max(0, startAyah - 1));
        setIdx(initialIdx);
        reading.restart(initialIdx);
        setLoading(false);
      })
      .catch(() => {
        if (alive) {
          setLoading(false);
          toast.error(
            t('quranReader.loadError', 'Could not load the surah. Check your connection.'),
            { id: 'quran-load' }
          );
        }
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload the surah text only when the surah number changes; showTranslit, startAyah and t are read at that moment, so a language or option change must not reload it and reset the reading position
  }, [surahNo]);

  // The language button changes the default translation, and the settings
  // drawer can change the translations or transliteration: swap them in place,
  // keeping the position. A translation the user chose in settings does not
  // follow the language, so a language switch alone then reloads nothing.
  useEffect(() => {
    if (loadedEditionsRef.current === null || loadedEditionsRef.current === editionsKey) return;
    let alive = true;
    loadSurahText(surahNo, undefined, showTranslit, (text) => {
      if (alive) setAyat(text);
    })
      .then((text) => {
        if (!alive) return;
        loadedEditionsRef.current = editionsKey;
        setAyat(text);
      })
      .catch(() => {
        /* keep the translations already on screen */
      });
    return () => {
      alive = false;
    };
  }, [editionsKey, surahNo, showTranslit]);

  // Offer "continue where you left off?" once text (and, when signed in, the
  // server summary) is available. Server position wins over the local cache.
  useEffect(() => {
    if (loading || !usesResume || resumePromptDoneRef.current) return;
    if (user && !summary) return; // wait for the authoritative copy
    resumePromptDoneRef.current = true;
    const serverPos = Number(summary?.profile.readerPos?.[String(surahNo)] ?? 0);
    const saved = serverPos > 0 ? serverPos : getResume(surahNo);
    const reach =
      serverPos > 0 ? summary?.profile.readerReach?.[String(surahNo)] : getReach(surahNo);
    if (hasStart) {
      // Home's "Continue" opens the saved place itself: the same reading goes
      // on. Any other place (a saved āyah) begins one of its own.
      if (saved > 1 && saved === startAyah && idx === startAyah - 1) {
        reading.resume(idx, reach);
      }
      return;
    }
    if (saved > 1 && saved <= ayat.length) {
      saveResume(surahNo, saved, reach); // refresh the local cache from the server
      setResumeAyah(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- offer the resume prompt once the text and the server summary are ready (resumePromptDoneRef stops repeats); ayat.length is read at that moment
  }, [loading, summary, surahNo, usesResume, hasStart, user]);

  return {
    surahs,
    ayat,
    loading,
    idx,
    setIdx,
    resumeAyah,
    setResumeAyah,
    surahMeta,
    current,
    lastIdx,
    firstIdx,
  };
}
