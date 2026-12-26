import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { TrashIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY } from '../bustanStyles.js';
import { CrescentIcon } from '../icons/IslamicIcons.js';
import type { OpenDay } from '../../utils/openDay.js';
import { openNote } from '../../utils/openDayText.js';
import { formatLocaleNumber } from '../../utils/localeDate.js';

/**
 * The Fasting page's arch on a day the end of Ramadan leaves open (utils/openDay.ts): it is not called Eid, nor a day
 * to fast. `onRemove` takes off a fast logged there (null when nothing is logged).
 */
export default function FastingOpenDay({
  open,
  isToday,
  hijriYear,
  onRemove,
}: {
  open: OpenDay;
  isToday: boolean;
  hijriYear: number | null;
  onRemove: (() => void) | null;
}) {
  const { t } = useTranslation();
  const year = hijriYear == null ? '' : formatLocaleNumber(hijriYear, { useGrouping: false });
  return (
    <div className="space-y-3 py-1" data-testid="fasting-open-day">
      <span className="mx-auto w-16 h-16 rounded-full grid place-items-center bg-brand-gold/10 border border-brand-gold/40 text-brand-gold">
        <CrescentIcon className="w-8 h-8" aria-hidden="true" />
      </span>
      <p className="text-white font-bold text-lg leading-snug max-w-sm mx-auto">
        {isToday
          ? openNote(t, open)
          : open === 'thirtieth'
            ? t('calendar.srcThirtieth', { month: `${t('hijriMonths.8')} ${year}`.trim() })
            : t('calendar.moonNote')}
      </p>
      {isToday && open === 'thirtieth' && (
        <Link to="/ramadan" className={BTN_PRIMARY}>
          <CrescentIcon className="w-4 h-4" aria-hidden="true" />
          {t('fasting.openRamadanTracker', 'Open the Ramadan tracker')}
        </Link>
      )}
      {onRemove && (
        <div>
          <button
            onClick={onRemove}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-control text-white/80 hover:text-red-400 text-sm font-semibold transition-colors"
          >
            <TrashIcon className="w-4 h-4" aria-hidden="true" />
            {t('fasting.removeLogAriaLabel', 'Remove this fast log')}
          </button>
        </div>
      )}
    </div>
  );
}
