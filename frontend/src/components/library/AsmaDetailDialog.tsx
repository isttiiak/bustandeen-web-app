import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, m as motion } from 'framer-motion';
import { BookOpenIcon, HeartIcon, SparklesIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { PlayIcon, StopIcon } from '@heroicons/react/24/solid';
import { BTN_PRIMARY, BTN_SECONDARY, DIALOG } from '../bustanStyles.js';
import { ARABIC_STYLE } from './libraryParts.js';
import { hasAsmaAudio } from '../../utils/asmaAudio.js';
import { useEscapeKey } from '../../hooks/useEscapeKey.js';
import type { AsmaEntry } from '../../seo/content/asmaUlHusna.js';

interface AsmaDetailDialogProps {
  entry: AsmaEntry | null;
  lang: 'en' | 'bn';
  isAudioActive: boolean;
  onPlayAudio: (entry: AsmaEntry) => void;
  onClose: () => void;
}

/**
 * Pop-up detail window for a single Name of Allah.
 * Placeholder sections are structured so detailed explanation, Quran verses,
 * and reflection prompts can be wired in later without redoing the layout.
 */
export default function AsmaDetailDialog({
  entry,
  lang,
  isAudioActive,
  onPlayAudio,
  onClose,
}: AsmaDetailDialogProps) {
  const { t } = useTranslation();
  useEscapeKey(onClose, !!entry);

  if (typeof document === 'undefined') return null;

  const audioAvailable = entry ? hasAsmaAudio(entry.id) : false;

  return createPortal(
    <AnimatePresence>
      {entry && (
        <motion.div
          key="asma-detail-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[90] grid place-items-center p-4"
        >
          <button
            type="button"
            aria-label={t('library.asmaCloseDialog')}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 cursor-default"
          />

          <motion.div
            key={entry.id}
            role="dialog"
            aria-modal="true"
            aria-labelledby="asma-detail-title"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className={`${DIALOG} relative z-10 w-full max-w-md max-h-[85vh] overflow-y-auto p-5 space-y-4`}
          >
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                aria-label={t('library.asmaCloseDialog')}
                className="w-8 h-8 rounded-full grid place-items-center text-white/70 hover:text-white hover:bg-brand-surface transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-emerald"
              >
                <XMarkIcon className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="text-center space-y-2 py-2">
              <p dir="rtl" lang="ar" className="text-4xl text-white" style={ARABIC_STYLE}>
                {entry.arabic}
              </p>
              <h2 id="asma-detail-title" className="font-display text-2xl font-bold text-white">
                {entry.transliteration}
              </h2>
              <p className="text-sm text-brand-gold font-semibold">{entry.meaning[lang]}</p>
            </div>

            {audioAvailable && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => onPlayAudio(entry)}
                  aria-pressed={isAudioActive}
                  className={isAudioActive ? BTN_PRIMARY : BTN_SECONDARY}
                >
                  {isAudioActive ? (
                    <StopIcon className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <PlayIcon className="w-4 h-4" aria-hidden="true" />
                  )}
                  {isAudioActive ? t('library.asmaStopAudio') : t('library.asmaPlayAudio')}
                </button>
              </div>
            )}

            <div className="space-y-2.5 pt-2 border-t border-brand-border">
              <div className="rounded-control border border-brand-border bg-brand-surface/50 p-3 space-y-1">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <SparklesIcon className="w-4 h-4 text-brand-gold" aria-hidden="true" />
                  {t('library.asmaDetailMeaningLabel')}
                </p>
                <p className="text-xs text-white/70 leading-relaxed">
                  {t('library.asmaDetailPlaceholder')}
                </p>
              </div>

              <div className="rounded-control border border-brand-border bg-brand-surface/50 p-3 space-y-1">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <BookOpenIcon className="w-4 h-4 text-brand-emerald" aria-hidden="true" />
                  {t('library.asmaDetailQuranLabel')}
                </p>
                <p className="text-xs text-white/70 leading-relaxed">
                  {t('library.asmaDetailPlaceholder')}
                </p>
              </div>

              <div className="rounded-control border border-brand-border bg-brand-surface/50 p-3 space-y-1">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <HeartIcon className="w-4 h-4 text-brand-gold" aria-hidden="true" />
                  {t('library.asmaDetailReflectionLabel')}
                </p>
                <p className="text-xs text-white/70 leading-relaxed">
                  {t('library.asmaDetailPlaceholder')}
                </p>
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <button type="button" onClick={onClose} className={BTN_SECONDARY}>
                {t('library.asmaCloseDialog')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
