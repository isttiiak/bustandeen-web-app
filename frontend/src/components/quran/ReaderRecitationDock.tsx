import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { surahDisplayName } from '../../utils/quranData.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import { RecitationBar } from './scroll/RecitationBar.js';
import type { QuranReaderState } from './useQuranReader.js';

/** Between two āyāt of a run the sound is gone for a moment: the bar stays. */
const LINGER_MS = 1500;

/** One āyah: pause, volume, speed and stop come up while an āyah is recited, the
 * same bar as in List and Page, and go with the sound. */
export function ReaderRecitationDock({ reader }: { reader: QuranReaderState }) {
  const { i18n } = useTranslation();
  const { player, playAyah, surahMeta, current } = reader;
  // The word index stays through a pause and is cleared by a stop.
  const active = player.playing || player.wordIdx >= 0;
  const [shown, setShown] = useState(active);
  useEffect(() => {
    if (active) {
      setShown(true);
      return;
    }
    const id = setTimeout(() => setShown(false), LINGER_MS);
    return () => clearTimeout(id);
  }, [active]);
  if (!shown || !current) return null;
  return (
    <div className="sticky bottom-3 z-30 rounded-card border border-brand-border bg-brand-deep/80 backdrop-blur-md backdrop-saturate-150 shadow-elev-3 px-3 py-2 animate-[dock-up_220ms_ease-out] motion-reduce:animate-none">
      <RecitationBar
        player={player}
        title={`${surahMeta ? surahDisplayName(surahMeta, i18n.language) : ''} · ${formatLocaleNumber(current.numberInSurah)}`}
        onStop={() => {
          setShown(false);
          if (player.isActive()) playAyah(); // a tap on a running āyah ends the run
        }}
      />
    </div>
  );
}
