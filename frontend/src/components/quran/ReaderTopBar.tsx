import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Cog6ToothIcon } from '@heroicons/react/24/outline';
import type { ReaderView } from '../../utils/quranPrefs.js';
import { ReaderViewSwitch } from './ReaderViewSwitch.js';
import type { ReaderMode } from './useReaderText.js';

/** Back to wherever the reader was opened from; the section home when the
 * reader was the entry point. */
export function useReaderBack(mode: ReaderMode) {
  const navigate = useNavigate();
  return () => {
    if (window.history.length > 1) navigate(-1);
    else navigate(mode === 'khatam' ? '/quran/khatam' : '/quran');
  };
}

/** Back, the mode badges, the three views and the Quran settings button (its drawer lists the
 * keyboard shortcuts). */
export function ReaderTopBar({
  mode,
  view,
  onChangeView,
  onOpenSettings,
}: {
  mode: ReaderMode;
  view: ReaderView;
  onChangeView: (view: ReaderView) => void;
  onOpenSettings: () => void;
}) {
  const { t } = useTranslation();
  const back = useReaderBack(mode);
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <button className="shrink-0 text-white/60 hover:text-white" onClick={back}>
        {t('quranReader.back', '← Back')}
      </button>
      <div className="flex items-center gap-2 min-w-0 text-white/60">
        {mode === 'khatam' && (
          <span className="truncate px-2 py-0.5 rounded-full bg-brand-emerald/15 text-brand-emerald border border-brand-emerald/30 font-bold">
            {t('quranReader.khatamJourney', 'Khatam journey')}
          </span>
        )}
        {(mode === 'bundle' || mode === 'single') && (
          <span className="truncate px-2 py-0.5 rounded-full bg-brand-gold/15 text-brand-gold border border-brand-gold/30 font-bold">
            {t('quranReader.specialSelection', 'Special selection')}
          </span>
        )}
        <ReaderViewSwitch view={view} onChange={onChangeView} />
        <button
          type="button"
          aria-label={t('quranSettings.title', 'Quran settings')}
          title={t('quranSettings.title', 'Quran settings')}
          onClick={onOpenSettings}
          className="w-11 h-11 -mr-2 shrink-0 grid place-items-center rounded-control text-white/70 hover:text-white hover:bg-brand-surface"
        >
          <Cog6ToothIcon className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
