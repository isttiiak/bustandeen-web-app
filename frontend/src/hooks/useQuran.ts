import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';
import { OfflineQueuedError, sendOrQueue } from '../utils/syncOutbox.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { getTrackingDay, placeClockOffsetMin } from '@bustandeen/core';
import { notifyIfBookmarkLimit } from '../utils/bookmarkLimit.js';
import { khatamAfter } from '../utils/ayahRanges.js';
import type { ReadingReach } from '../utils/surahReading.js';
import { surahStartIndex } from '../utils/surahAyahCounts.js';
import type {
  QuranSessionMode,
  QuranSessionNote,
  QuranSessionPart,
  QuranSessionTafsir,
} from '../utils/quranSession.js';

export const QURAN_TOTAL_AYAT = 6236;

/** The three ways āyāt are counted. They share the daily goal and nothing else. */
export type QuranTrack = 'khatam' | 'read' | 'listen';

export interface QuranBookmark {
  surah: number;
  ayah: number;
}

export interface QuranSummary {
  profile: {
    dailyGoalPages: number;
    currentPage: number;
    khatmCount: number;
    totalPages: number;
    dailyGoalAyat: number;
    currentAyah: number;
    totalAyat: number;
    /** null = khatam journey not started (opt-in) */
    khatamStartedAt: string | null;
    /** Per-surah reader resume positions (cross-device) */
    readerPos: Record<string, number>;
    /** [first, furthest] āyah of the reading each position belongs to */
    readerReach?: Record<string, number[]>;
    /** Saved curated dua ids */
    savedDuas: string[];
    /** Display/reading preferences — cross-device (see quranPrefs.ts) */
    arabicFont: 'clean' | 'naskh' | 'uthmani';
    fontArabicPx: number;
    fontTranslationPx: number;
    fontTranslitPx: number;
    fontTafsirPx: number;
    translitEnabled: boolean;
    listenCountsAsAyat: boolean;
    reciterId: string;
    translations: string[];
    /** False until any display pref above has ever been saved from a device */
    displayPrefsSet: boolean;
    /** Keep which surahs, āyāt and tafsir each session held */
    sessionDetails?: boolean;
  };
  todayPages: number;
  /** Today's ayat-equivalents (ayat + pages·10) — the v4 goal/streak unit */
  todayAyat: number;
  // The three below are missing in a copy saved on the device before v5.205.0.
  todayByTrack?: Record<QuranTrack, number>;
  /** The khatam's own numbers: nothing read or heard elsewhere is in them */
  khatam?: { last30Ayat: number; activeDays30: number; pace: number | null };
  goalMet: boolean;
  streak: number;
  bestStreak: number;
  last7: Array<{ date: string; pages: number; units: number }>;
  stats: { last30Pages: number; allTimePages: number; last30Units: number; allTimeUnits: number };
  pace: number | null;
  /** At the khatam's own pace */
  estDaysToKhatm: number | null;
  topSurahs: Array<{ surah: number; completions: number }>;
  /** Fresh-start day streak, best, all-time and top surahs count from (U7). */
  since?: string | null;
  bookmarks: QuranBookmark[];
}

export function useQuranSummary() {
  const user = useAuthStore((s) => s.user);
  const today = getTrackingDay();
  return useQuery({
    queryKey: ['quran', 'summary', today],
    queryFn: async () => {
      const { data } = await api.get<QuranSummary & { ok: boolean }>(
        `/api/quran/summary?today=${today}`
      );
      return data;
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}

export function useUpdateQuranProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      dailyGoalPages?: number;
      currentPage?: number;
      dailyGoalAyat?: number;
      currentAyah?: number;
      arabicFont?: 'clean' | 'naskh' | 'uthmani';
      fontArabicPx?: number;
      fontTranslationPx?: number;
      fontTranslitPx?: number;
      fontTafsirPx?: number;
      translitEnabled?: boolean;
      listenCountsAsAyat?: boolean;
      reciterId?: string;
      translations?: string[];
      sessionDetails?: boolean;
    }) => {
      const { data } = await api.patch('/api/quran/profile', vars);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['quran', 'summary'] });
    },
  });
}

// ── v4 ayah engine ────────────────────────────────────────────────────────────

/** Log āyāt read or heard. The caller sends each āyah once per reading
 * (utils/surahReading.ts); the khatam bookmark moves over them in order. */
export function useReadAyat() {
  const qc = useQueryClient();
  const today = getTrackingDay();
  return useMutation({
    // Offline, the āyāt read are queued (utils/syncOutbox.ts) with an op id the
    // server dedupes, so a replay after a lost response never counts twice.
    networkMode: 'always',
    mutationFn: async ({
      ayat,
      ...vars
    }: {
      surah: number;
      track: QuranTrack;
      /** Numbers in the surah; empty for a pure completion */
      ayat: number[];
      completedSurah?: boolean;
    }) =>
      sendOrQueue<{
        ok: boolean;
        khatmCompleted: boolean;
        currentAyah: number;
        todayAyat: number;
      }>({
        tracker: 'quran',
        method: 'post',
        url: '/api/quran/read-ayat',
        body: {
          date: today,
          count: ayat.length,
          ...vars,
          ...(ayat.length ? { ayat } : {}),
        },
      }),
    onMutate: async (vars) => {
      const key = ['quran', 'summary', today];
      await qc.cancelQueries({ queryKey: key });
      qc.setQueryData<QuranSummary>(key, (old) => {
        if (!old) return old;
        const start = surahStartIndex(vars.surah);
        const indexes = vars.ayat.map((a) => start + a - 1);
        // The caller sends each āyah once per reading (utils/surahReading.ts).
        const added = indexes.length;
        const todayAyat = old.todayAyat + added;
        const bookmark = old.profile.currentAyah;
        const khatamPos = vars.track === 'khatam' ? khatamAfter(bookmark, indexes) : bookmark;
        const byTrack = old.todayByTrack ?? { khatam: 0, read: 0, listen: 0 };
        return {
          ...old,
          todayAyat,
          todayByTrack: {
            ...byTrack,
            [vars.track]:
              byTrack[vars.track] + (vars.track === 'khatam' ? khatamPos - bookmark : added),
          },
          goalMet: old.profile.dailyGoalAyat > 0 && todayAyat >= old.profile.dailyGoalAyat,
          profile: { ...old.profile, currentAyah: khatamPos % QURAN_TOTAL_AYAT },
        };
      });
    },
    // Offline: keep the optimistic count; the replay refreshes it.
    onSettled: (_d, e) => {
      if (e instanceof OfflineQueuedError) return;
      void qc.invalidateQueries({ queryKey: ['quran'] });
    },
  });
}

export function useToggleBookmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { surah: number; ayah: number }) => {
      const { data } = await api.post<{ ok: boolean; bookmarks: QuranBookmark[] }>(
        '/api/quran/bookmark',
        vars
      );
      return data.bookmarks;
    },
    onError: notifyIfBookmarkLimit,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['quran', 'summary'] }),
  });
}

/** Save (ayah 0 clears) the per-surah resume position on the server. */
/** Where a surah was left (āyah 0 clears it), and what that reading had covered. */
interface SavedPlace {
  surah: number;
  ayah: number;
  reach?: ReadingReach;
}

export function useSetResume() {
  const qc = useQueryClient();
  // The summary on this device says the same at once: opening the surah again
  // must offer this place, not the one known when the summary was last read.
  const remember = ({ surah, ayah, reach }: SavedPlace) =>
    qc.setQueriesData<QuranSummary>({ queryKey: ['quran', 'summary'] }, (old) => {
      if (!old) return old;
      const readerPos = { ...old.profile.readerPos };
      const readerReach = { ...old.profile.readerReach };
      delete readerPos[String(surah)];
      delete readerReach[String(surah)];
      if (ayah > 0) {
        readerPos[String(surah)] = ayah;
        if (reach) readerReach[String(surah)] = reach;
      }
      return { ...old, profile: { ...old.profile, readerPos, readerReach } };
    });
  return useMutation({
    networkMode: 'always',
    onMutate: remember,
    onSuccess: (_d, vars) => {
      remember(vars);
      // A summary asked for before this was stored may still bring the old place.
      if (qc.isFetching({ queryKey: ['quran', 'summary'] })) {
        void qc.invalidateQueries({ queryKey: ['quran', 'summary'] });
      }
    },
    mutationFn: async (vars: SavedPlace) => {
      await sendOrQueue({
        tracker: 'quran',
        method: 'put',
        url: '/api/quran/resume',
        body: { ...vars },
        key: `quran:resume:${vars.surah}`,
        coalesce: 'replace',
      });
    },
    // Queued offline is fine: the position syncs later, nothing to tell the user.
    onError: () => {},
  });
}

export function useToggleDuaBookmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (duaId: string) => {
      const { data } = await api.post<{ ok: boolean; savedDuas: string[] }>(
        '/api/quran/dua-bookmark',
        { duaId }
      );
      return data.savedDuas;
    },
    onError: notifyIfBookmarkLimit,
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['quran', 'summary'] }),
  });
}

export function useStartKhatam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post<{ ok: boolean; khatamStartedAt: string }>(
        '/api/quran/khatam/start'
      );
      return data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['quran', 'summary'] }),
  });
}

export function useResetKhatam() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always', // the settings screen shows its own "could not reset" when offline
    mutationFn: async () => {
      await api.post('/api/quran/khatam/reset');
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['quran'] }),
  });
}

export interface TafsirResult {
  /** The whole text, paragraphs separated by an empty line; the server never cuts it */
  text: string;
  resourceName: string;
  editionId: number;
  language: 'en' | 'bn';
  url: string;
  /** False when this edition has no text for the āyah */
  available?: boolean;
  /** Which paragraphs of `text` are headings */
  headings?: number[];
}

/** Authentic tafsir for an āyah (Quran Foundation, through our server). */
export function useTafsir(surah: number, ayah: number, editionId: number, enabled = true) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['quran', 'tafsir', surah, ayah, editionId],
    queryFn: async () => {
      const { data } = await api.get<TafsirResult & { ok: boolean }>(
        `/api/quran/tafsir?surah=${surah}&ayah=${ayah}&editionId=${editionId}`
      );
      return data;
    },
    enabled: !!user && enabled && surah > 0 && ayah > 0,
    staleTime: 24 * 60 * 60_000, // tafsir text never changes
  });
}

export interface QuranRange {
  /** The track counts are missing on days before v5.205.0 (they read as 0) */
  history: Array<
    { date: string; ayat: number; pages: number; units: number } & Partial<
      Record<QuranTrack, number>
    >
  >;
  stats: {
    /** Reading time without the tafsir, which has its own total */
    readSec: number;
    tafsirSec?: number;
    notesSec?: number;
    listenSec: number;
    readSessions: number;
    listenSessions: number;
    activeDays: number;
    totalUnits: number;
    khatamAyat?: number;
    readAyat?: number;
    listenAyat?: number;
  };
}

/** Daily units + reading/listening time totals for an explicit date window
 * (inclusive), e.g. a calendar month, the last 30 days, or all time. */
export function useQuranRange(from: string, to: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['quran', 'range', from, to],
    queryFn: async () => {
      const { data } = await api.get<QuranRange & { ok: boolean }>('/api/quran/range', {
        params: { from, to },
      });
      return { history: data.history, stats: data.stats } as QuranRange;
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}

// ── Reading sessions (live timer + session history) ────────────────────────

export interface QuranSession {
  id?: string;
  start: string;
  end: string;
  activeDurationSec: number;
  ayahCount: number;
  pagesRead: number;
  surahs: number[];
  source: 'read' | 'listen';
  // Empty for sessions before v5.205.0, or with session details off.
  mode?: QuranSessionMode | null;
  tafsirSec?: number;
  parts?: QuranSessionPart[];
  tafsir?: QuranSessionTafsir[];
  notesSec?: number;
  notes?: QuranSessionNote[];
}

/** Forget which surahs, āyāt and tafsir past sessions held; their times stay. */
export function useClearSessionDetails() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always', // the drawer shows its own error when offline
    mutationFn: async () => {
      await api.delete('/api/quran/session-details');
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['quran', 'sessions'] }),
  });
}

/** Sessions logged for a given tracking day — mirrors useZikrSessions. */
export function useQuranSessions(dateStr: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['quran', 'sessions', dateStr],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; sessions: QuranSession[] }>(
        '/api/quran/sessions',
        { params: { date: dateStr } }
      );
      return data.sessions;
    },
    enabled: !!user && !!dateStr,
    staleTime: 30_000,
  });
}

/** When during the day time is spent with the Quran (read + listen combined)
 * over the last `days` — mirrors useZikrTimeOfDay. */
export function useQuranTimeOfDay(days = 30) {
  const user = useAuthStore((s) => s.user);
  // Hours on the saved place's clock (a far-zone phone saw them shifted)
  const timezoneOffset = placeClockOffsetMin();
  return useQuery({
    queryKey: ['quran', 'time-of-day', days, timezoneOffset],
    queryFn: async () => {
      const { data } = await api.get<{
        ok: boolean;
        hours: Array<{ hour: number; total: number }>;
      }>('/api/quran/time-of-day', { params: { days, timezoneOffset } });
      return data.hours;
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}
