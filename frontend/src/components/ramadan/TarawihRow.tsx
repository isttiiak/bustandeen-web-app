import { useTranslation } from 'react-i18next';
import { CheckIcon } from '@heroicons/react/24/outline';
import { MosqueIcon } from '../icons/IslamicIcons.js';

/** Small toggle chip used for Done / Kaza / after-salat tags (T3.2). */
export const chip = (on: boolean, onCls: string) =>
  `inline-flex items-center gap-1 px-2 py-1 rounded-control text-[11px] font-bold border transition-colors ${
    on ? onCls : 'bg-brand-deep border-brand-border text-white/75 hover:text-white'
  }`;

/** Tarawih under Isha on the Ramadan page: the night it is saved to, and whether it is done. */
export default function TarawihRow({
  on,
  night,
  onToggle,
}: {
  on: boolean;
  night?: string;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button
      onClick={onToggle}
      aria-pressed={on}
      className={`mt-1.5 w-full flex items-center gap-2 rounded-control border p-2.5 text-left transition-colors ${
        on
          ? 'border-brand-info/50 bg-brand-info/10'
          : 'border-brand-border bg-brand-surface/50 hover:border-brand-info/40'
      }`}
    >
      <MosqueIcon className="w-5 h-5 shrink-0 text-brand-info" aria-hidden="true" />
      <span className="flex-1 min-w-0 text-sm font-bold text-white/90">
        {t('ramadanSalat.tarawih')}
        <span className="block text-[11px] font-semibold text-white/65">
          {night ?? t('ramadanSalat.tarawihSub')}
        </span>
      </span>
      <span className={chip(on, 'bg-brand-info/20 border-brand-info/60 text-brand-info')}>
        {on && <CheckIcon className="w-3.5 h-3.5" aria-hidden="true" />}
        {on ? t('ramadanSalat.prayed') : t('ramadanSalat.markDone')}
      </span>
    </button>
  );
}
