import { useTranslation } from 'react-i18next';
import { formatLocaleDate } from '../../utils/localeDate.js';
import { ymdNoon } from '@bustandeen/core';

/** Dates that are not counted as missed, to confirm: the two around the change for someone who
 *  used the Hijri day before v5.196.0 (`switch`), or those that waited for a check-in when
 *  auto-mark was turned off (`auto`). Gone once none of their prayers is open. */
export default function SalatConfirmDays({
  dates,
  reason = 'switch',
  selectedDate,
  onSelect,
}: {
  dates: string[];
  reason?: 'switch' | 'auto';
  selectedDate: string;
  onSelect: (date: string) => void;
}) {
  const { t } = useTranslation();
  if (dates.length === 0) return null;
  return (
    <section
      data-testid={`confirm-days${reason === 'auto' ? '-auto' : ''}`}
      aria-labelledby={`confirm-days-${reason}`}
      className="rounded-card border border-brand-gold/40 bg-brand-deep shadow-elev-1 px-4 py-3 space-y-2"
    >
      <h2 id={`confirm-days-${reason}`} className="text-white font-bold text-sm">
        {t('confirmDays.title', 'Please check these prayers')}
      </h2>
      <p className="text-white/75 text-xs leading-relaxed">
        {t(reason === 'auto' ? 'confirmDays.autoBody' : 'confirmDays.body')}
      </p>
      <div className="flex flex-wrap gap-2">
        {dates.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => onSelect(d)}
            aria-pressed={d === selectedDate}
            className={`min-h-11 px-3 rounded-control border text-xs font-semibold ${
              d === selectedDate
                ? 'border-brand-emerald bg-brand-emerald/15 text-white'
                : 'border-brand-border bg-brand-surface text-white/80 hover:text-white'
            }`}
          >
            {formatLocaleDate(ymdNoon(d), { weekday: 'long', month: 'short', day: 'numeric' })}
          </button>
        ))}
      </div>
    </section>
  );
}
