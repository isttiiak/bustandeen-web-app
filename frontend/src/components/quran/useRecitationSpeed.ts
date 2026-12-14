import { useEffect, useRef, type RefObject } from 'react';
import { applyRecitationSpeed, SPEED_EVENT } from '../../utils/quranPrefs.js';

/** A speed chosen in Quran settings applies at once to what is playing.
 * `beforeChange` runs first: time heard until now was heard at the old speed. */
export function useRecitationSpeed(
  audioRef: RefObject<HTMLAudioElement | null>,
  beforeChange?: () => void
): void {
  const before = useRef(beforeChange);
  before.current = beforeChange;
  useEffect(() => {
    const onSpeed = () => {
      before.current?.();
      if (audioRef.current) applyRecitationSpeed(audioRef.current);
    };
    window.addEventListener(SPEED_EVENT, onSpeed);
    return () => window.removeEventListener(SPEED_EVENT, onSpeed);
  }, [audioRef]);
}
