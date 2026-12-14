import { useTranslation } from 'react-i18next';
import { addDaysYmd } from '@bustandeen/core';
import { formatDayMonth } from '../../utils/localeDate.js';
import { CHIP, CHIP_IDLE, CHIP_PINK } from './rayhanahShared.js';

/** The last three days as one tap each (most often it is one of them), and any earlier date,
 * which then shows as a chosen pill of its own. */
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
  const yesterday = addDaysYmd(today, -1);
  const days = [
    { date: today, name: `${t('rayhanah.endToday', 'Today')}, ${formatDayMonth(today)}` },
    {
      date: yesterday,
      name: `${t('rayhanah.endYesterday', 'Yesterday')}, ${formatDayMonth(yesterday)}`,
    },
  ];
  const dayBefore = addDaysYmd(today, -2);
  days.push({ date: dayBefore, name: formatDayMonth(dayBefore) });
  if (value && !days.some((d) => d.date === value)) {
    days.push({
      date: value,
      name: formatDayMonth(value, value.slice(0, 4) !== today.slice(0, 4)),
    });
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {days.map((d) => (
          <button
            key={d.date}
            type="button"
            aria-pressed={value === d.date}
            disabled={!!min && d.date < min}
            className={`flex-auto justify-center whitespace-nowrap min-h-[44px] ${CHIP} ${value === d.date ? CHIP_PINK : CHIP_IDLE} disabled:opacity-40`}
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
