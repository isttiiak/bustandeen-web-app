import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/useAuthStore.js';
import {
  useQuranSummary,
  useReadAyat,
  useToggleBookmark,
  useSetResume,
} from '../../hooks/useQuran.js';
import { useQuranReadingSession } from '../../hooks/useQuranReadingSession.js';
import { QURANIC_DUAS } from '../../utils/quranMeta.js';
import { locateGlobalAyah } from '../../utils/quranData.js';
import { useReaderAudio } from './useReaderAudio.js';
import { useReaderFullscreen } from './useReaderFullscreen.js';
import { useReaderNavigation } from './useReaderNavigation.js';
import { useReaderPrefs } from './useReaderPrefs.js';
import { SurahReading } from '../../utils/surahReading.js';
import { useReaderTafsir } from './useReaderTafsir.js';
import { readerMode, useReaderText } from './useReaderText.js';

/**
 * Everything the reading room needs: the route (surah, mode, bounds), the
 * summary and its writes, the reader's own state split by concern (prefs, text,
 * audio, navigation, fullscreen, tafsir), and the values derived from them.
 */
export function useQuranReader() {
  const { surah: surahParam } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  const { t, i18n } = useTranslation();

  const surahNo = Math.min(114, Math.max(1, Number(surahParam) || 1));
  const mode = readerMode(params.get('mode'));
  // When opened from "Duas from the Quran": carries the story/evidence panel
  const dua = useMemo(() => {
    const id = params.get('dua');
    return id ? (QURANIC_DUAS.find((d) => d.id === id) ?? null) : null;
  }, [params]);
  const [contextOpen, setContextOpen] = useState(false);
  const hasStart = params.get('start') != null;
  const startAyah = Number(params.get('start')) || 1;
  const endAyah = Number(params.get('end')) || null; // bundle bound

  const { data: summary } = useQuranSummary();
  const { mutate: readAyat } = useReadAyat();
  const toggleBookmark = useToggleBookmark();
  const { mutate: setResumeServer } = useSetResume();
  const [tafsirOpen, setTafsirOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const { arabicFont, showTranslit, zoom, changeZoom, fs, editions, editionLabel, reloadPrefs } =
    useReaderPrefs();
  // The Quran settings drawer, opened from the reader's top bar.
  const [settingsOpen, setSettingsOpen] = useState(false);

  // free/single reads track a resume position; khatam uses the server bookmark,
  // bundles are bounded — neither uses local resume.
  const usesResume = mode === 'free' || mode === 'single';
  const countsGoal = mode !== 'bundle';
  // Which āyāt of this reading of the surah were already counted
  const [reading] = useState(() => new SurahReading());
  const suppressSaveRef = useRef(false);

  const {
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
  } = useReaderText({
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
    t,
  });

  // Auto-play: when an ayah's recitation ends, move to the next one (the
  // audio hook then recites it). Set once navigation exists, below.
  const advanceRef = useRef<() => boolean>(() => false);
  const { playing, wordIdx, volume, stopAudio, playAyah, changeVolume } = useReaderAudio(
    surahNo,
    current,
    idx,
    t,
    () => advanceRef.current()
  );

  const words = useMemo(() => (current ? current.arabic.split(' ') : []), [current]);

  const {
    fullscreen,
    splitTafsir,
    setSplitTafsir,
    splitPct,
    cardRef,
    toggleFullscreen,
    onDragStart,
  } = useReaderFullscreen();

  const { tafsirEdition, changeTafsirEdition, tafsir, tafsirTextStyle, ayahNo } = useReaderTafsir({
    surahNo,
    current,
    tafsirOpen,
    splitTafsir,
    fs,
  });

  // The clock starts when the āyāt are on screen: a surah that takes 10 seconds
  // to load must not count as reading (Istiak, 2026-11-28).
  // Fullscreen covers the panel under the card: there only the split shows it.
  const tafsirShown = fullscreen ? splitTafsir : tafsirOpen;
  const readingSession = useQuranReadingSession({
    mode,
    // Designing a share card isn't reading time either.
    paused: shareOpen || loading,
    enabled: !!user && !isDemoMode,
    screen: current && {
      surah: surahNo,
      ayah: current.numberInSurah,
      words: words.length,
      tafsir:
        tafsirShown && tafsir.data?.text
          ? { edition: tafsirEdition, chars: tafsir.data.text.length }
          : null,
      reciting: playing,
    },
  });

  const { pendingRef, syncResume, jumpTo, goNext, goPrev } = useReaderNavigation({
    user,
    surahNo,
    mode,
    countsGoal,
    usesResume,
    readAyat,
    setResumeServer,
    ayat,
    summary,
    addAyat: readingSession.addAyat,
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
  });

  // Within the view only: the last ayah's end stops the run rather than
  // finishing the surah (and its redirect or next-surah jump) on its own.
  advanceRef.current = () => {
    if (idx >= lastIdx) return false;
    goNext();
    return true;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (settingsOpen) return; // the drawer is on top: keys belong to it
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      }
      // Esc exits fullscreen natively
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev, toggleFullscreen, settingsOpen]);

  const isBookmarked = !!summary?.bookmarks?.some(
    (b) => b.surah === surahNo && b.ayah === (current?.numberInSurah ?? 0)
  );
  const todayCount = (summary?.todayAyat ?? 0) + pendingRef.current;
  const khatamPos =
    mode === 'khatam' && summary && surahs.length
      ? locateGlobalAyah(summary.profile.currentAyah, surahs)
      : null;

  return {
    user,
    isDemoMode,
    mode,
    surahNo,
    dua,
    contextOpen,
    setContextOpen,
    summary,
    toggleBookmark,
    tafsirOpen,
    setTafsirOpen,
    shareOpen,
    setShareOpen,
    readingSession,
    arabicFont,
    showTranslit,
    zoom,
    changeZoom,
    fs,
    editions,
    editionLabel,
    settingsOpen,
    openSettings: () => {
      setSettingsOpen(true);
    },
    closeSettings: () => {
      setSettingsOpen(false);
      reloadPrefs();
    },
    countsGoal,
    surahs,
    ayat,
    loading,
    idx,
    resumeAyah,
    setResumeAyah,
    surahMeta,
    current,
    lastIdx,
    firstIdx,
    playing,
    wordIdx,
    volume,
    playAyah,
    changeVolume,
    syncResume,
    jumpTo,
    reading,
    setIdx,
    goNext,
    goPrev,
    fullscreen,
    splitTafsir,
    setSplitTafsir,
    splitPct,
    cardRef,
    toggleFullscreen,
    onDragStart,
    tafsirEdition,
    changeTafsirEdition,
    tafsir,
    tafsirTextStyle,
    ayahNo,
    isBookmarked,
    todayCount,
    khatamPos,
    words,
  };
}

export type QuranReaderState = ReturnType<typeof useQuranReader>;
