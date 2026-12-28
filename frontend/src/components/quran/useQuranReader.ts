import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { locateGlobalAyah, type AyahText } from '../../utils/quranData.js';
import { getReaderView, setReaderView, type ReaderView } from '../../utils/quranPrefs.js';
import { clearResume, saveResume } from '../../utils/quranReaderResume.js';
import { setLastRead } from '../../utils/quranLastRead.js';
import { useAyahPlayer } from './useAyahPlayer.js';
import { useReadingLog } from './useReadingLog.js';
import { useReaderAudio } from './useReaderAudio.js';
import { useReaderFullscreen } from './useReaderFullscreen.js';
import { useReaderNavigation } from './useReaderNavigation.js';
import { useReaderPrefs } from './useReaderPrefs.js';
import { SurahReading } from '../../utils/surahReading.js';
import { useReaderTafsir } from './useReaderTafsir.js';
import { readerMode, useReaderText, type CarriedSurah } from './useReaderText.js';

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
  const [noteOpen, setNoteOpen] = useState(false);
  // The āyah a sheet (share, note, tafsir) is about, when a scrolling view
  // opened it: there it need not be the one at the reading line.
  const [target, setTarget] = useState<{ surah: number; ayah: AyahText } | null>(null);
  // Counts the times the reader is taken to an āyah other than by scrolling
  const [moves, setMoves] = useState(0);
  // How the āyāt are laid out; the place in the surah is the same in each view.
  const [view, setView] = useState<ReaderView>(getReaderView);
  const scrolls = view !== 'one';
  const {
    arabicFont,
    showTranslit,
    canZoom,
    zoom,
    changeZoom,
    fs,
    editions,
    editionLabel,
    reloadPrefs,
  } = useReaderPrefs();
  // The Quran settings drawer, opened from the reader's top bar.
  const [settingsOpen, setSettingsOpen] = useState(false);

  // free/single reads track a resume position; khatam uses the server bookmark,
  // bundles are bounded — neither uses local resume.
  const usesResume = mode === 'free' || mode === 'single';
  const countsGoal = mode !== 'bundle';
  // Which āyāt of this reading of the surah were already counted
  const [readings] = useState(() => new Map<number, SurahReading>());
  const readingOf = useCallback(
    (n: number) => {
      const known = readings.get(n);
      if (known) return known;
      const fresh = new SurahReading();
      readings.set(n, fresh);
      return fresh;
    },
    [readings]
  );
  const reading = readingOf(surahNo);
  const carriedRef = useRef<CarriedSurah | null>(null);
  // Words on screen in a scrolling view, for how long the page may lie still
  const wordsOnScreenRef = useRef(0);
  // A scrolling view with nothing to read on it: its page is loading, or cannot be had
  const [pageEmpty, setPageEmpty] = useState(false);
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
    carriedRef,
    t,
  });

  // Auto-play: when an ayah's recitation ends, move to the next one (the
  // audio hook then recites it). Set once navigation exists, below.
  const advanceRef = useRef<() => boolean>(() => false);
  const player = useAyahPlayer(t);
  const { playing, wordIdx, volume, changeVolume, stop: stopAudio } = player;
  const { playAyah } = useReaderAudio(player, !scrolls, surahNo, current, idx, () =>
    advanceRef.current()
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

  const focus = scrolls && target ? target : current && { surah: surahNo, ayah: current };
  const { tafsirEdition, changeTafsirEdition, tafsir, tafsirTextStyle, ayahNo } = useReaderTafsir({
    surahNo: focus?.surah ?? surahNo,
    current: focus?.ayah ?? null,
    tafsirOpen,
    splitTafsir,
    fs,
  });

  // The clock starts when the āyāt are on screen: a surah that takes 10 seconds
  // to load must not count as reading (Istiak, 2026-11-28).
  // Fullscreen covers the panel under the card: there only the split shows it.
  const tafsirShown = fullscreen ? splitTafsir : tafsirOpen;
  // With a sheet open, the time is that āyah's.
  const onScreen = tafsirOpen || noteOpen ? focus : current && { surah: surahNo, ayah: current };
  const readingSession = useQuranReadingSession({
    mode,
    // Designing a share card isn't reading time either.
    paused: shareOpen || loading || pageEmpty,
    enabled: !!user && !isDemoMode,
    screen: onScreen && {
      surah: onScreen.surah,
      ayah: onScreen.ayah.numberInSurah,
      words: (scrolls && wordsOnScreenRef.current) || words.length,
      tafsir:
        tafsirShown && tafsir.data?.text
          ? { edition: tafsirEdition, chars: tafsir.data.text.length }
          : null,
      reciting: playing,
      note: noteOpen,
    },
  });

  const readingLog = useReadingLog({
    user,
    mode,
    countsGoal,
    readAyat,
    summary,
    addAyat: readingSession.addAyat,
  });
  const navigation = useReaderNavigation({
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
  });

  const { syncResume, goNext, goPrev } = navigation;
  const jumpTo = (next: number) => {
    navigation.jumpTo(next);
    setMoves((n) => n + 1);
  };
  /** "Continue" and "Start over" */
  const moveTo = (next: number) => {
    setIdx(next);
    setMoves((n) => n + 1);
  };

  /** The Page view has scrolled into another surah, whose text is on screen. */
  const enterSurah = useCallback(
    (surah: number, text: CarriedSurah['ayat'], at: number) => {
      if (carriedRef.current?.surah === surah) {
        carriedRef.current.idx = at; // already on the way there
        return;
      }
      carriedRef.current = { surah, ayat: text, idx: at };
      const ayah = at + 1;
      setLastRead({ surah, ayah });
      // On past the end of this one: no place in it to go back to.
      if (usesResume && surah > surahNo) {
        clearResume(surahNo);
        syncResume(0);
      }
      const of = readingOf(surah);
      if (usesResume && !of.isWhole(text.length - 1)) saveResume(surah, ayah, of.reach());
      navigate(`/quran/read/${surah}?mode=${mode}`, { replace: true });
    },
    [navigate, mode, usesResume, readingOf, surahNo, syncResume]
  );

  const changeView = useCallback(
    (next: ReaderView) => {
      setReaderView(next);
      setView(next);
      stopAudio();
      setTafsirOpen(false);
      setTarget(null);
      wordsOnScreenRef.current = 0;
    },
    [stopAudio]
  );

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
      if (settingsOpen || noteOpen) return; // a drawer or sheet is on top: keys belong to it
      if (scrolls) return; // arrows scroll the page there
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
  }, [goNext, goPrev, toggleFullscreen, settingsOpen, noteOpen, scrolls]);

  const isBookmarked = !!summary?.bookmarks?.some(
    (b) => b.surah === surahNo && b.ayah === (current?.numberInSurah ?? 0)
  );
  const todayCount = (summary?.todayAyat ?? 0) + readingLog.pendingRef.current;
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
    noteOpen,
    setNoteOpen,
    focus,
    setTarget,
    moves,
    moveTo,
    view,
    changeView,
    readingOf,
    enterSurah,
    wordsOnScreenRef,
    setPageEmpty,
    player,
    navigation,
    readingSession,
    arabicFont,
    showTranslit,
    canZoom,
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
      const chosen = getReaderView();
      if (chosen !== view) changeView(chosen);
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
