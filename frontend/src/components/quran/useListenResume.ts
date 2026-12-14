import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import {
  LISTEN_RESUME_MIN_SEC,
  clearListenPos,
  saveListenPos,
  savedListenPos,
} from '../../utils/listenResume.js';

/** Continue a little before the saved second, so the word that was cut off
 * is heard whole. */
export const REWIND_SEC = 2;
const SAVE_EVERY_MS = 1000;

/**
 * Listen page: remember where the listener stopped in each surah and offer to
 * continue from there or start over.
 *
 * The position is saved about once a second while playing, and at once on
 * pause, on leaving the surah or the page, and when the tab is hidden. So a
 * tab the phone kills loses at most about a second.
 */
export function useListenResume(
  audioRef: RefObject<HTMLAudioElement | null>,
  surahNo: number,
  reciter: string,
  src: string
) {
  // The saved second on offer for this surah, or null (no prompt).
  const [offer, setOffer] = useState<number | null>(() => savedListenPos(surahNo, reciter));
  // A continue waiting for the file's metadata before it can seek.
  const pendingSeekRef = useRef<number | null>(null);
  const lastSaveRef = useRef(0);
  const heardRef = useRef<{ surahNo: number; reciter: string; t: number } | null>(null);
  const keyRef = useRef({ surahNo, reciter, src, offer });
  keyRef.current = { surahNo, reciter, src, offer };

  useEffect(() => {
    pendingSeekRef.current = null;
    heardRef.current = null;
    setOffer(savedListenPos(surahNo, reciter));
  }, [surahNo, reciter]);

  /** Note the heard position, and save it now (force) or at most once a
   * second. */
  const record = useCallback(
    (force: boolean) => {
      const a = audioRef.current;
      const k = keyRef.current;
      // Only this surah's file (not one whose src just changed), with no
      // prompt open and no continue still waiting to seek.
      if (
        a &&
        !a.ended && // a finished surah has nothing to continue
        k.offer === null &&
        pendingSeekRef.current === null &&
        a.getAttribute('src') === k.src &&
        a.currentTime >= LISTEN_RESUME_MIN_SEC
      ) {
        heardRef.current = { surahNo: k.surahNo, reciter: k.reciter, t: a.currentTime };
      }
      // Kept in a ref: on leaving the page the audio element is already gone.
      const h = heardRef.current;
      if (!h) return;
      const now = Date.now();
      if (!force && now - lastSaveRef.current < SAVE_EVERY_MS) return;
      lastSaveRef.current = now;
      saveListenPos(h.surahNo, h.reciter, h.t);
    },
    [audioRef]
  );

  // Hidden tab, closed tab, or leaving the page: save at once.
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) record(true);
    };
    const onPagehide = () => record(true);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPagehide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPagehide);
      record(true);
    };
  }, [record]);

  /** Continue: play from just before the saved second. Call from a tap. */
  const continueListening = useCallback(
    (play: () => void) => {
      const k = keyRef.current;
      if (k.offer === null) return;
      const a = audioRef.current;
      const target = Math.max(0, k.offer - REWIND_SEC);
      setOffer(null);
      keyRef.current = { ...k, offer: null };
      if (a && a.readyState >= 1) a.currentTime = target;
      else pendingSeekRef.current = target;
      play();
    },
    [audioRef]
  );

  /** Start over: forget the position; the surah waits at 0:00 for play. */
  const startOver = useCallback(() => {
    clearListenPos(keyRef.current.surahNo);
    heardRef.current = null;
    setOffer(null);
    keyRef.current = { ...keyRef.current, offer: null };
    const a = audioRef.current;
    if (a && a.readyState >= 1) a.currentTime = 0;
  }, [audioRef]);

  /** For `loadedmetadata`: apply a waiting continue. Returns the second sought
   * to, so the caller does not count the jump as listening. */
  const applyPendingSeek = useCallback((): number | null => {
    const a = audioRef.current;
    const target = pendingSeekRef.current;
    if (!a || target === null) return null;
    pendingSeekRef.current = null;
    a.currentTime = Math.min(target, Number.isFinite(a.duration) ? a.duration : target);
    return a.currentTime;
  }, [audioRef]);

  /** A manual seek near the start forgets the old position. */
  const onSeek = useCallback((sec: number) => {
    if (sec >= LISTEN_RESUME_MIN_SEC) return;
    heardRef.current = null;
    clearListenPos(keyRef.current.surahNo);
  }, []);

  /** The surah ended: nothing to continue. */
  const onEnded = useCallback(() => {
    heardRef.current = null;
    clearListenPos(keyRef.current.surahNo);
  }, []);

  return { offer, record, continueListening, startOver, applyPendingSeek, onSeek, onEnded };
}
