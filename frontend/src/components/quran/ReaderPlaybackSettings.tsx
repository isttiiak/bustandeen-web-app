import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  autoNextAyah,
  autoPlayAyat,
  getReaderView,
  setAutoNextAyah,
  setAutoPlayAyat,
  setReaderView,
} from '../../utils/quranPrefs.js';
import { ReaderViewSwitch } from './ReaderViewSwitch.js';
import { SettingsToggleCard } from './SettingsToggleCard.js';

/**
 * Quran settings: the view the reader opens in (also in its top bar), and how the reader recites. "Auto-play āyāt" recites every āyah
 * the reader opens; under it, "Move to the next āyah" decides whether the end
 * of one opens the next (on) or the reader stays to read its meaning (off).
 */
export function ReaderPlaybackSettings({ open }: { open: boolean }) {
  const { t } = useTranslation();
  const [view, setView] = useState(getReaderView);
  const [autoPlay, setAutoPlay] = useState(autoPlayAyat);
  const [autoNext, setAutoNext] = useState(autoNextAyah);

  // A choice made on another device may have arrived: re-read on open.
  useEffect(() => {
    if (!open) return;
    setView(getReaderView());
    setAutoPlay(autoPlayAyat());
    setAutoNext(autoNextAyah());
  }, [open]);

  return (
    <>
      <div className="space-y-2">
        <p className="text-white text-sm font-bold">{t('quranReader.viewTitle')}</p>
        <ReaderViewSwitch
          labelled
          view={view}
          onChange={(v) => {
            setView(v);
            setReaderView(v);
          }}
        />
        <p className="text-white/70 text-xs leading-relaxed">{t(`quranReader.viewHint.${view}`)}</p>
      </div>
      <SettingsToggleCard
        tone="info"
        title={t('quranSettings.autoPlayTitle', 'Auto-play āyāt')}
        description={t(
          'quranSettings.autoPlayDesc',
          'In the reader, after you press play, each āyah you open is recited by itself, until you pause.'
        )}
        checked={autoPlay}
        onChange={(on) => {
          setAutoPlay(on);
          setAutoPlayAyat(on);
        }}
      />
      {autoPlay && (
        <SettingsToggleCard
          tone="info"
          title={t('quranSettings.autoNextTitle', 'Move to the next āyah')}
          description={t(
            'quranSettings.autoNextDesc',
            'When an āyah ends, open the next one and recite it. Turn off to stay on the āyah and read its meaning or tafsir; the next one plays when you open it.'
          )}
          checked={autoNext}
          onChange={(on) => {
            setAutoNext(on);
            setAutoNextAyah(on);
          }}
        />
      )}
    </>
  );
}
