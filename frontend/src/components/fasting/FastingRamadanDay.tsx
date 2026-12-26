import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowTopRightOnSquareIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY } from '../bustanStyles.js';
import { CrescentIcon } from '../icons/IslamicIcons.js';
import { translateReference } from '../../utils/localeReference.js';

/** The Fasting page's arch on a day of Ramadan: the Ramadan tracker logs it. */
export default function FastingRamadanDay() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="space-y-3 py-1">
      <span className="mx-auto w-16 h-16 rounded-full grid place-items-center bg-brand-gold/10 border border-brand-gold/40 text-brand-gold">
        <CrescentIcon className="w-8 h-8" />
      </span>
      <p className="font-display text-brand-gold font-bold text-xl">
        {t('fasting.ramadanMubarak', 'Ramaḍān Mubārak!')}
      </p>
      <p className="text-white/80 text-sm leading-relaxed max-w-sm mx-auto">
        {t(
          'fasting.ramadanHomeDesc',
          'This blessed month has its own home: the 30-day tracker with suhoor & iftar times, tarawih nights and Laylat al-Qadr.'
        )}
      </p>
      <button className={BTN_PRIMARY} onClick={() => navigate('/ramadan')}>
        <CrescentIcon className="w-4 h-4" />
        {t('fasting.openRamadanTracker', 'Open the Ramadan tracker')}
      </button>
      <a
        href="https://quran.com/2/185"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-1 text-brand-gold text-[11px] underline underline-offset-2"
      >
        {translateReference('Quran 2:185', i18n.language)}
        <ArrowTopRightOnSquareIcon className="w-3 h-3" aria-hidden="true" />
      </a>
    </div>
  );
}
