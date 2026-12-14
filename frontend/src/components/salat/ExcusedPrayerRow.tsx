import { useTranslation } from 'react-i18next';
import { translateSalatName } from '@bustandeen/core';
import { CheckIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { excusedShownAs, useDiscreet } from '../../hooks/useDiscreet.js';
import { FlowerIcon, PrayerGlyph } from '../icons/IslamicIcons.js';
import { STATUS_STYLE } from './salatParts.js';

/** A prayer Rayhanah excuses, in place of its card: a flower and nothing to log. In discreet
 * mode it is an ordinary row, done once its time has begun. */
export default function ExcusedPrayerRow({
  id,
  name,
  date,
}: {
  id: string;
  name: string;
  date: string;
}) {
  const { t } = useTranslation();
  const discreet = useDiscreet();
  const label = translateSalatName(id, name, t);
  if (discreet) {
    const done = excusedShownAs(id, date, true) === 'completed';
    const style = STATUS_STYLE[done ? 'completed' : 'pending'];
    return (
      <div
        data-testid={`prayer-row-${id}`}
        className={`rounded-card border ${style.bg} ${style.border} shadow-elev-1 p-3 flex items-center gap-3`}
      >
        <span
          className={`w-10 h-10 shrink-0 rounded-full border border-brand-border flex items-center justify-center ${style.text}`}
        >
          <PrayerGlyph id={id} className="w-5 h-5" />
        </span>
        <p className={`flex-1 min-w-0 font-bold text-sm ${style.text}`}>{label}</p>
        {done ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-control text-xs font-bold border bg-brand-emerald/10 border-brand-emerald text-brand-emerald">
            <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />
            {t('salatTracker.done', 'Done')}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-white/50 text-xs font-medium px-2 py-1 rounded-control border border-brand-border">
            <LockClosedIcon className="w-3.5 h-3.5" aria-hidden="true" />
            {t('salatTracker.notYet', 'not yet')}
          </span>
        )}
      </div>
    );
  }
  return (
    <div
      data-testid={`excused-prayer-${id}`}
      className="rounded-card bg-brand-pink/[0.06] border border-brand-pink/30 shadow-elev-1 px-4 py-3 flex items-center gap-3"
    >
      <FlowerIcon className="w-6 h-6 text-brand-pink shrink-0" />
      <div className="min-w-0">
        <p className="text-white font-bold text-sm">{label}</p>
        <p className="text-white/70 text-xs">
          {t(
            'salatTracker.excusedPrayerNote',
            'Excused: not owed because of your Rayhanah days. Nothing to log.'
          )}
        </p>
      </div>
    </div>
  );
}
