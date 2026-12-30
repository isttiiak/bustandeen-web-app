import { useTranslation } from 'react-i18next';
import type { CATEGORY_ICON } from './fastingIcons.js';
import { fractionText } from './fastingParts.js';

export interface DebtCapsule {
  id: string;
  label: string;
  Icon: typeof CATEGORY_ICON.qada;
  /** The icon's colour class. */
  tone: string;
  done: number;
  target: number;
}

/** The make-up fasts, kaffarah and vows still open, on the arch. A tap logs the day against that one. */
export default function FastingDebtCapsules({
  capsules,
  isSelected,
  onPick,
}: {
  capsules: DebtCapsule[];
  isSelected: (c: DebtCapsule) => boolean;
  onPick: (c: DebtCapsule) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex justify-center gap-2 flex-wrap">
      {capsules.map((c) => {
        const selected = isSelected(c);
        const progress = fractionText(c.done, c.target);
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onPick(c)}
            aria-pressed={selected}
            title={`${c.label}: ${progress}`}
            className={`inline-flex max-w-full items-center gap-2 min-h-[44px] px-3.5 rounded-full border bg-brand-deep text-xs transition-colors ${
              selected
                ? 'border-brand-emerald ring-1 ring-brand-emerald'
                : 'border-brand-border hover:border-brand-emerald/40'
            }`}
          >
            <c.Icon className={`w-4 h-4 shrink-0 ${c.tone}`} aria-hidden="true" />
            <span className="min-w-0 truncate text-white font-bold">{c.label}</span>
            <span className="shrink-0 whitespace-nowrap tabular-nums text-white/70 font-semibold">
              {progress} ·{' '}
              {t('fasting.nLeft', '{{count}} left', { count: Math.max(0, c.target - c.done) })}
            </span>
          </button>
        );
      })}
    </div>
  );
}
