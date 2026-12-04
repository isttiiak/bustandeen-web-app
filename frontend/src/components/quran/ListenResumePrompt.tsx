import { useTranslation } from 'react-i18next';
import { m as motion, AnimatePresence } from 'framer-motion';
import { SpeakerWaveIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_SECONDARY } from '../bustanStyles.js';

function clock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** "Continue listening?": pick up where the listener stopped, or start over. */
export function ListenResumePrompt({
  offer,
  surahName,
  onContinue,
  onStartOver,
}: {
  offer: number | null;
  surahName: string;
  onContinue: () => void;
  onStartOver: () => void;
}) {
  const { t } = useTranslation();
  return (
    <AnimatePresence>
      {offer !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm grid place-items-center p-4"
        >
          <motion.div
            initial={{ scale: 0.94, y: 8 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 8 }}
            transition={{ type: 'spring', damping: 24 }}
            className="w-full max-w-xs rounded-card bg-brand-deep border border-brand-border shadow-elev-3 p-5 text-center"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="listen-resume-title"
          >
            <SpeakerWaveIcon
              className="w-8 h-8 mx-auto mb-2 text-brand-emerald"
              aria-hidden="true"
            />
            <h3 id="listen-resume-title" className="font-display text-white font-bold text-base">
              {t('quranAudioPlayer.continueListening', 'Continue listening?')}
            </h3>
            <p className="text-white/70 text-xs mt-1.5 leading-relaxed">
              {t('quranAudioPlayer.leftOffAt', 'You stopped {{name}} at {{time}}.', {
                name: surahName,
                time: clock(offer),
              })}{' '}
              {t(
                'quranAudioPlayer.pickUpOrRestart',
                'Pick up from there, or start over from the beginning.'
              )}
            </p>
            <div className="flex gap-2 mt-4">
              <button className={`flex-1 !py-2 ${BTN_SECONDARY}`} onClick={onStartOver}>
                {t('quranAudioPlayer.startOver', 'Start over')}
              </button>
              <button className={`flex-1 !py-2 ${BTN_PRIMARY}`} onClick={onContinue}>
                {t('quranAudioPlayer.continue', 'Continue')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
