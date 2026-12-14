import { useCallback, useEffect, useRef, useState } from 'react';
import { autoNextAyah, autoPlayAyat } from '../../../utils/quranPrefs.js';
import type { AyahPlayer } from '../useAyahPlayer.js';
import type { ScrollSection } from './useScrollSections.js';
import type { ScrollSpot } from './useScrollPlace.js';

/**
 * Reciting in a scrolling view. A tap recites that āyah. In the List view,
 * "Auto-play āyāt" (Quran settings) goes on to the next ones until the end of
 * the surah; the Page view stays quiet after the āyah that was asked for.
 */
export function useScrollAudio({
  player,
  view,
  sections,
  onStart,
  onHeard,
}: {
  player: AyahPlayer;
  view: 'list' | 'page';
  sections: ScrollSection[];
  /** An āyah begins: the page follows it. `asked`: by a tap, not by itself */
  onStart: (spot: ScrollSpot, asked: boolean) => void;
  /** Heard to its end, and the recitation goes on */
  onHeard: (spot: ScrollSpot) => void;
}) {
  const { start, stop } = player;
  const [reciting, setReciting] = useState<ScrollSpot | null>(null);
  const latest = useRef({ sections, view, onStart, onHeard });
  latest.current = { sections, view, onStart, onHeard };

  const recite = useCallback(
    (spot: ScrollSpot, asked: boolean) => {
      const section = latest.current.sections.find((s) => s.surah === spot.surah);
      const ayah = section?.ayat[spot.idx];
      if (!section || !ayah) return;
      setReciting(spot);
      latest.current.onStart(spot, asked);
      start(spot.surah, ayah, {
        ended: () => {
          const goesOn = latest.current.view === 'list' && autoPlayAyat() && autoNextAyah();
          if (!goesOn || spot.idx >= section.to) {
            setReciting(null);
            return;
          }
          latest.current.onHeard(spot);
          recite({ surah: spot.surah, idx: spot.idx + 1 }, false);
        },
        failed: () => setReciting(null),
      });
    },
    [start]
  );

  const stopReciting = useCallback(() => {
    stop();
    setReciting(null);
  }, [stop]);

  const toggle = useCallback(
    (spot: ScrollSpot) => {
      if (reciting?.surah === spot.surah && reciting.idx === spot.idx) stopReciting();
      else recite(spot, true);
    },
    [reciting, recite, stopReciting]
  );

  // Another surah in the List, or another view: the sound does not follow.
  const first = sections[0]?.surah;
  useEffect(() => stopReciting, [first, view, stopReciting]);

  return { reciting, toggle, stopReciting };
}
