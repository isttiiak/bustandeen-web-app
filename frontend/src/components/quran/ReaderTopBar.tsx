import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Cog6ToothIcon } from '@heroicons/react/24/outline';
import type { ReaderMode } from './useReaderText.js';

/** Back, the mode badges, the keyboard hint and the Quran settings button. */
export function ReaderTopBar({
  mode,
  onOpenSettings,
}: {
  mode: ReaderMode;
  onOpenSettings: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-between text-xs">
      <button
        className="text-white/60 hover:text-white"
        onClick={() => {
          // Go back to wherever the reader was opened from; fall back to
          // the section home when the reader was the entry point.
          if (window.history.length > 1) navigate(-1);
          else navigate(mode === 'khatam' ? '/quran/khatam' : '/quran');
        }}
      >
        {t('quranReader.back', '← Back')}
      </button>
      <div className="flex items-center gap-2 text-white/60">
        {mode === 'khatam' && (
          <span className="px-2 py-0.5 rounded-full bg-brand-emerald/15 text-brand-emerald border border-brand-emerald/30 font-bold">
            {t('quranReader.khatamJourney', 'Khatam journey')}
          </span>
        )}
        {(mode === 'bundle' || mode === 'single') && (
          <span className="px-2 py-0.5 rounded-full bg-brand-gold/15 text-brand-gold border border-brand-gold/30 font-bold">
            {t('quranReader.specialSelection', 'Special selection')}
          </span>
        )}
        <span className="hidden sm:inline">
          {t('quranReader.keyboardHint', 'Keys: ← → · F fullscreen')}
        </span>
        <button
          type="button"
          aria-label={t('quranSettings.title', 'Quran settings')}
          title={t('quranSettings.title', 'Quran settings')}
          onClick={onOpenSettings}
          className="w-11 h-11 -my-2 -mr-2 grid place-items-center rounded-control text-white/70 hover:text-white hover:bg-brand-surface"
        >
          <Cog6ToothIcon className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
