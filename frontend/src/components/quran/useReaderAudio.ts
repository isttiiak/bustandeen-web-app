import { useCallback, useEffect, useRef } from 'react';
import type { AyahText } from '../../utils/quranData.js';
import { autoNextAyah, autoPlayAyat } from '../../utils/quranPrefs.js';
import type { AyahPlayer } from './useAyahPlayer.js';

/**
 * Reciting in the one-āyah view (`enabled`); the scrolling views have their own
 * (scroll/useScrollAudio.ts).
 *
 * By default one tap recites one ayah. With "Auto-play āyāt" on (Quran
 * settings), every ayah that comes on screen is recited, until the user
 * pauses. With "Move to the next āyah" on too (the default), the end of an
 * ayah moves the reader on by itself, until the last ayah in view ends; off,
 * the reader stays put and the next ayah plays when the user opens it.
 * `onAyahEnded` returns true when it moved on (false at the end of the view).
 */
export function useReaderAudio(
  player: AyahPlayer,
  enabled: boolean,
  surahNo: number,
  current: AyahText | null,
  idx: number,
  onAyahEnded: () => boolean
) {
  const { start: startAudio, stop, isActive } = player;
  // A listening run: started by the play button, ended by pause, an error or
  // the end of the view. While it lasts (and auto-play is on), every ayah
  // that comes on screen is recited.
  const runningRef = useRef(false);
  const onEndedRef = useRef(onAyahEnded);
  onEndedRef.current = onAyahEnded;

  const start = useCallback(
    (ayah: AyahText) =>
      startAudio(surahNo, ayah, {
        ended: () => {
          // The settings are read at this moment, so a change applies to the
          // very next ayah.
          if (!runningRef.current || !autoPlayAyat()) {
            runningRef.current = false;
            return;
          }
          // Auto next off: stay on this ayah. The run goes on, so the next
          // ayah the reader opens is recited by itself.
          if (!autoNextAyah()) return;
          if (!onEndedRef.current()) runningRef.current = false;
        },
        failed: () => {
          runningRef.current = false;
        },
      }),
    [startAudio, surahNo]
  );

  const playAyah = useCallback(() => {
    if (!current) return;
    if (isActive()) {
      runningRef.current = false;
      stop();
      return;
    }
    runningRef.current = true;
    start(current);
  }, [current, isActive, stop, start]);

  // A new ayah on screen: stop the old recitation; during a run with
  // auto-play on, recite the new one (also after a manual next/prev).
  // Keyed on the ayah number, so swapping translations in place does not
  // restart the sound.
  const currentRef = useRef(current);
  currentRef.current = current;
  const currentNumber = current?.number;
  useEffect(() => {
    if (!enabled) {
      runningRef.current = false;
      return;
    }
    stop();
    const ayah = currentRef.current;
    if (!ayah) return;
    if (runningRef.current && autoPlayAyat()) start(ayah);
    else runningRef.current = false;
  }, [enabled, idx, currentNumber, start, stop]);

  return { playAyah };
}
