import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { API_BASE, getIdToken } from '../lib/api.js';
import { getTrackingDay } from '@bustandeen/core';
import {
  QuranSessionRecorder,
  stillnessAllowedMs,
  type QuranSessionBody,
  type QuranSessionMode,
} from '../utils/quranSession.js';
import { enqueueSyncOp, newOpId } from '../utils/syncOutbox.js';
import { isRetryableStatus } from '../utils/outboxRetry.js';

const TICK_MS = 1000;
const SAVE_INTERVAL_MS = 20_000;
/** Working out the day reads the place's prayer times: not on every tick. */
const DAY_CHECK_MS = 20_000;
/** A tick that comes later than this means the page slept: only this much of it
 * counts. While a recitation plays in the background ticks are merely slower. */
const MAX_TICK_SEC = 2;
const MAX_TICK_RECITING_SEC = 60;

/** Keeps a session that could not be delivered, to be sent with the other
 * offline writes. Its id makes a repeat harmless, and the server ignores an
 * older copy that arrives after a newer one. */
function storeForLater(body: QuranSessionBody): void {
  enqueueSyncOp({
    tracker: 'quran',
    method: 'post',
    url: '/api/quran/session',
    body: { ...body },
    key: `quran:session:${body.clientSessionId}`,
    coalesce: 'replace',
  });
}

/** Mirrors useZikrStore's flush(): a plain `fetch` (not the axios instance)
 * so `keepalive` can survive page unload, with the cached token as a fallback
 * when there's no time left for Firebase's async refresh. */
async function postSession(body: QuranSessionBody, keepalive: boolean): Promise<boolean> {
  try {
    const idToken = keepalive ? localStorage.getItem('bustandeen_idToken') : await getIdToken();
    if (!idToken) return false;
    const res = await fetch(`${API_BASE}/api/quran/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify(body),
      keepalive,
    });
    if (!res.ok && isRetryableStatus(res.status)) storeForLater(body);
    return res.ok;
  } catch {
    storeForLater(body);
    return false;
  }
}

export interface UseQuranReadingSessionOptions {
  /** Tag stored with the session so reading and listening stay apart. */
  source?: 'read' | 'listen';
  /** Where the reading came from (khatam, a free read, a duʿā...). A change of
   * mode is a new session. */
  mode?: QuranSessionMode;
  /** Set false to stop tracking entirely (guests, demo mode). */
  enabled?: boolean;
  /** Hard pause: time doesn't accrue while true, whatever else is going on
   * (e.g. the āyah share modal is open, so card-designing isn't counted as
   * reading, or the surah is still loading). */
  paused?: boolean;
  /** What the reader has on screen. Without it (Listen) nothing ticks: the
   * player reports what was heard with `addHeard`. */
  screen?: {
    surah: number;
    ayah: number;
    words: number;
    /** Set while the tafsir of this āyah is open and readable */
    tafsir: { edition: number; chars: number } | null;
    /** The āyah is being recited: the listener may sit still */
    reciting: boolean;
    /** The person's own note on this āyah is open */
    note?: boolean;
  } | null;
}

export interface QuranReadingSessionHandle {
  /** Active seconds of this visit that belong to today (idle time excluded). */
  activeSec: number;
  /** True while the reader's timer isn't advancing (tab hidden or idle). */
  isPaused: boolean;
  /** Āyāt read or heard in this visit, by their number in the surah. */
  addAyat: (surah: number, ayat: readonly number[]) => void;
  /** Listen: seconds of recitation heard, and when the last one was (ms). */
  addHeard: (heard: { surah: number; sec: number; until: number; ayah?: number }) => void;
  /** Saves what there is now (a pause, the end of a surah). */
  saveNow: () => void;
  /** Was this session recorded by this visit? `activeSec` already has it. */
  isOwnSession: (id: string) => boolean;
}

/**
 * Records one visit to the Reader or the Listen page as a session: only ACTIVE
 * time, which surahs and āyāt, the tafsir opened and the notes written. It is saved every few
 * seconds and on leaving, and kept for later when the network is down. A visit
 * is one session until a long break, a new day or a change of mode.
 */
export function useQuranReadingSession(
  options: UseQuranReadingSessionOptions = {}
): QuranReadingSessionHandle {
  const { source = 'read', mode, enabled = true, screen } = options;
  const ticks = source === 'read';
  const qc = useQueryClient();

  const [activeSec, setActiveSec] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const recorderRef = useRef<QuranSessionRecorder | null>(null);
  recorderRef.current ??= new QuranSessionRecorder(source, getTrackingDay(), newOpId);
  const recorder = recorderRef.current;
  const ownIdsRef = useRef<Set<string>>(new Set([recorder.sessionId]));

  const latest = useRef(options);
  latest.current = options;
  const todaySecRef = useRef(0);
  const lastInteractionRef = useRef(Date.now());
  const lastSavedRef = useRef('');
  const dayRef = useRef({ day: recorder.sessionDay, at: Date.now() });

  const deliver = useCallback(
    (body: QuranSessionBody | null, how: 'checkpoint' | 'final' | 'leaving') => {
      if (!body) return;
      const text = JSON.stringify(body);
      if (text === lastSavedRef.current) return;
      lastSavedRef.current = text;
      void postSession(body, how === 'leaving').then((ok) => {
        if (!ok) return;
        // The history and totals read before this save are out of date. A
        // checkpoint only marks them; nobody on this page is looking at them.
        const refetchType = how === 'checkpoint' ? 'none' : 'active';
        for (const part of ['sessions', 'range', 'time-of-day']) {
          void qc.invalidateQueries({ queryKey: ['quran', part], refetchType });
        }
      });
    },
    [qc]
  );

  /** Adds active seconds, starting a new session first when one is due. */
  const addTime = useCallback(
    (time: Parameters<QuranSessionRecorder['addTime']>[0]) => {
      if (!(time.sec > 0)) return;
      const now = Date.now();
      if (now - dayRef.current.at > DAY_CHECK_MS) {
        dayRef.current = { day: getTrackingDay(), at: now };
      }
      const { day } = dayRef.current;
      if (day !== recorder.sessionDay) todaySecRef.current = 0;
      const { rolled, finished } = recorder.rollover(time.until - time.sec * 1000, day);
      if (rolled) {
        deliver(finished, 'final');
        ownIdsRef.current.add(recorder.sessionId);
      }
      recorder.mode = latest.current.mode;
      recorder.addTime(time);
      todaySecRef.current += time.sec;
      setActiveSec(Math.floor(todaySecRef.current));
    },
    [recorder, deliver]
  );

  const addHeard = useCallback<QuranReadingSessionHandle['addHeard']>(
    (heard) => {
      if (latest.current.enabled !== false) addTime(heard);
    },
    [addTime]
  );
  const addAyat = useCallback<QuranReadingSessionHandle['addAyat']>(
    (surah, ayat) => recorder.addAyat(surah, ayat),
    [recorder]
  );
  const saveNow = useCallback(() => {
    if (latest.current.enabled !== false) deliver(recorder.body(), 'final');
  }, [recorder, deliver]);
  const isOwnSession = useCallback((id: string) => ownIdsRef.current.has(id), []);

  // Khatam and other reading are never one session.
  const modeRef = useRef(mode);
  useEffect(() => {
    if (modeRef.current === mode) return;
    modeRef.current = mode;
    deliver(recorder.restart(), 'final');
    ownIdsRef.current.add(recorder.sessionId);
  }, [mode, recorder, deliver]);

  // Touching, typing or scrolling means someone is there. `scroll` does not
  // bubble, so it is caught on the way down: the tafsir scrolls in its own box,
  // and reading a long one used to look like being away.
  useEffect(() => {
    if (!enabled || !ticks) return;
    const markActive = () => {
      lastInteractionRef.current = Date.now();
    };
    const opts = { passive: true, capture: true } as const;
    const events = ['pointerdown', 'scroll', 'keydown', 'input', 'touchmove'] as const;
    for (const e of events) window.addEventListener(e, markActive, opts);
    return () => {
      for (const e of events) window.removeEventListener(e, markActive, opts);
    };
  }, [enabled, ticks]);

  // So does a new āyah on screen (it may have moved on by itself), or opening
  // its tafsir.
  useEffect(() => {
    lastInteractionRef.current = Date.now();
  }, [screen?.surah, screen?.ayah, screen?.tafsir?.edition, screen?.note]);

  // The reader's clock: advances while someone is reading, or a recitation plays.
  useEffect(() => {
    if (!enabled || !ticks) return;
    let last = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const passed = (now - last) / 1000;
      last = now;
      const { paused, screen: on } = latest.current;
      let active = false;
      if (on && !paused) {
        const allowed = stillnessAllowedMs(
          on.note
            ? { writing: true }
            : on.tafsir
              ? { tafsirChars: on.tafsir.chars }
              : { words: on.words }
        );
        if (on.reciting) lastInteractionRef.current = now;
        active =
          on.reciting ||
          (document.visibilityState === 'visible' && now - lastInteractionRef.current <= allowed);
      }
      setIsPaused(!active);
      if (!active || !on) return;
      addTime({
        surah: on.surah,
        ayah: on.ayah,
        sec: Math.min(passed, on.reciting ? MAX_TICK_RECITING_SEC : MAX_TICK_SEC),
        until: now,
        ...(on.note ? { note: true } : {}),
        ...(on.tafsir ? { tafsirEdition: on.tafsir.edition } : {}),
      });
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [enabled, ticks, addTime]);

  // Periodic checkpoint + teardown flush (tab hidden, closed, or navigated away).
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => deliver(recorder.body(), 'checkpoint'), SAVE_INTERVAL_MS);
    const flushOnHide = () => {
      if (document.hidden) deliver(recorder.body(), 'leaving');
    };
    const flushOnPagehide = () => deliver(recorder.body(), 'leaving');
    document.addEventListener('visibilitychange', flushOnHide);
    window.addEventListener('pagehide', flushOnPagehide);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', flushOnHide);
      window.removeEventListener('pagehide', flushOnPagehide);
      // Leaving the Reader for another in-app page is a normal unmount, not
      // a pagehide — flush here so that case is saved too.
      deliver(recorder.body(), 'final');
    };
  }, [enabled, recorder, deliver]);

  return { activeSec, isPaused, addAyat, addHeard, saveNow, isOwnSession };
}
