import { useTranslation } from 'react-i18next';
import { addDaysYmd } from '@bustandeen/core';
import { CHIP, CHIP_IDLE, CHIP_PINK } from './rayhanahShared.js';

/** The last three days as one tap each (most often it is one of them), and any earlier date. */
export default function CycleDayPicker({
  id,
  label,
  dateLabel,
  today,
  min,
  value,
  onChange,
}: {
  id: string;
  label: string;
  dateLabel: string;
  today: string;
  min?: string | undefined;
  value: string;
  onChange: (date: string) => void;
}) {
  const { t } = useTranslation();
  const days = [
    { date: today, name: t('rayhanah.endToday', 'Today') },
    { date: addDaysYmd(today, -1), name: t('rayhanah.endYesterday', 'Yesterday') },
    { date: addDaysYmd(today, -2), name: t('rayhanah.endDayBefore', 'Day before yesterday') },
  ];
  return (
    <div className="space-y-2">
      <div className="flex gap-2" role="group" aria-label={label}>
        {days.map((d) => (
          <button
            key={d.date}
            type="button"
            aria-pressed={value === d.date}
            disabled={!!min && d.date < min}
            className={`flex-1 justify-center text-center leading-tight ${CHIP} rounded-control py-2 ${value === d.date ? CHIP_PINK : CHIP_IDLE} disabled:opacity-40`}
            onClick={() => onChange(d.date)}
          >
            {d.name}
          </button>
        ))}
      </div>
      <div>
        <label className="text-white/75 text-xs font-bold" htmlFor={id}>
          {dateLabel}
        </label>
        <input
          id={id}
          type="date"
          value={value}
          min={min}
          max={today}
          onChange={(e) => onChange(e.target.value)}
          className="input input-bordered w-full mt-1 rounded-control bg-brand-surface/50 border-brand-border text-white"
        />
      </div>
    </div>
  );
}
