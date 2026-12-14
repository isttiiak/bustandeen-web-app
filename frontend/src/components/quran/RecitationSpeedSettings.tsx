import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OPTION_OFF, OPTION_ON } from '../bustanStyles.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';
import {
  getRecitationSpeed,
  RECITATION_SPEEDS,
  setRecitationSpeed,
} from '../../utils/quranPrefs.js';

/** Quran settings: how fast the recitation plays, in the reader and in Listen. */
export function RecitationSpeedSettings({ open }: { open: boolean }) {
  const { t } = useTranslation();
  const [speed, setSpeed] = useState(getRecitationSpeed);

  // A choice made on another device may have arrived: re-read on open.
  useEffect(() => {
    if (open) setSpeed(getRecitationSpeed());
  }, [open]);

  return (
    <div className="rounded-card border border-brand-border bg-brand-surface/50 shadow-elev-1 p-4">
      <p id="q-speed" className="text-white text-sm font-bold">
        {t('quranSettings.speedTitle', 'Recitation speed')}
      </p>
      <p className="text-white/70 text-[11px] mt-0.5">
        {t(
          'quranSettings.speedDesc',
          'For the reader and Listen. The voice keeps its natural pitch.'
        )}
      </p>
      <div role="group" aria-labelledby="q-speed" className="grid grid-cols-5 gap-1.5 mt-3">
        {RECITATION_SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={s === speed}
            onClick={() => {
              setSpeed(s);
              setRecitationSpeed(s);
            }}
            className={`min-h-[44px] rounded-control border text-xs font-bold tabular-nums transition-colors ${s === speed ? OPTION_ON : OPTION_OFF}`}
          >
            {t('quranSettings.speedValue', '{{speed}}x', { speed: formatLocaleNumber(s) })}
          </button>
        ))}
      </div>
    </div>
  );
}
