import { useTranslation } from 'react-i18next';
import { formatLocaleDate } from '../../utils/localeDate.js';
import { ymdNoon } from '../../utils/placeClock.js';

/** For someone who used the Hijri day before v5.196.0: the two dates around the change,
 *  which are not counted as missed, to confirm. Gone once none of their prayers is open. */
export default function SalatConfirmDays({
  dates,
  selectedDate,
  onSelect,
}: {
  dates: string[];
  selectedDate: string;
  onSelect: (date: string) => void;
}) {
  const { t } = useTranslation();
  if (dates.length === 0) return null;
  return (
    <section
      data-testid="confirm-days"
      aria-labelledby="confirm-days-title"
      className="rounded-card border border-brand-gold/40 bg-brand-deep shadow-elev-1 px-4 py-3 space-y-2"
    >
      <h2 id="confirm-days-title" className="text-white font-bold text-sm">
        {t('confirmDays.title', 'Please check these prayers')}
      </h2>
      <p className="text-white/75 text-xs leading-relaxed">
        {t(
          'confirmDays.body',
          'With the Hijri day, some prayers used to be kept under the date before. Each prayer now has its own date. Nothing on these dates was counted as missed. Open each one and mark what you prayed.'
        )}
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
