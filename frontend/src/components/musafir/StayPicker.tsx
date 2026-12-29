import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BuildingOfficeIcon } from '@heroicons/react/24/outline';
import { LABEL, STAY_PRESETS, chip } from './musafirShared.js';

/** How many days someone plans to stay in one place; 0 = not sure, or moving on. */
export default function StayPicker({
  days,
  onChange,
}: {
  days: number;
  onChange: (days: number) => void;
}) {
  const { t } = useTranslation();
  const labelId = useId();
  // The typed number, when it is not one of the chips.
  const [other, setOther] = useState(STAY_PRESETS.includes(days) ? '' : String(days));
  return (
    <div>
      <span id={labelId} className={LABEL}>
        <BuildingOfficeIcon className="w-4 h-4 text-brand-gold" aria-hidden />
        {t('musafir.stayLabel', 'How many days will you stay there?')}
      </span>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-1.5 mt-1.5">
        {STAY_PRESETS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => {
              setOther('');
              onChange(d);
            }}
            aria-pressed={!other && days === d}
            className={chip(!other && days === d)}
          >
            {d === 0
              ? t('musafir.stayUnsure', 'Not sure / moving on')
              : t('musafir.stayDays', '{{count}} days', { count: d })}
          </button>
        ))}
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={365}
          value={other}
          onChange={(e) => {
            const text = e.target.value.slice(0, 3);
            setOther(text);
            onChange(Math.min(365, Math.max(0, Math.round(Number(text)) || 0)));
          }}
          aria-label={t('musafir.stayOther', 'Another number of days')}
          placeholder={t('musafir.stayOtherShort', 'Other')}
          className="min-h-[44px] w-20 rounded-control border border-brand-border bg-brand-surface/50 px-3 text-white text-xs font-bold placeholder:text-white/70 focus:border-brand-emerald focus:outline-none"
        />
      </div>
    </div>
  );
}
