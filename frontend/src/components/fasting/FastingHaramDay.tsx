import { useTranslation } from 'react-i18next';
import { TrashIcon } from '@heroicons/react/24/outline';
import type { DayRuling } from '../../utils/fastingRules.js';
import { ProhibitedIcon } from './fastingIcons.js';
import { RefLink } from './fastingParts.js';

/**
 * The Fasting page's arch on a day when fasting is ḥarām. A fast can already be logged there, when the
 * moon was announced after it was logged: `onRemove` takes it off (null when nothing is logged).
 */
export default function FastingHaramDay({
  haram,
  onRemove,
}: {
  haram: NonNullable<DayRuling['haram']>;
  onRemove: (() => void) | null;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-2 py-1">
      <span className="mx-auto w-16 h-16 rounded-full grid place-items-center bg-red-400/10 border border-red-400/40 text-red-400">
        <ProhibitedIcon className="w-8 h-8" aria-hidden="true" />
      </span>
      <p className="text-red-400 font-bold text-lg leading-tight">{haram.title}</p>
      <p className="text-white/80 text-sm leading-relaxed max-w-sm mx-auto">
        {t(`fastingRules.prohibitedDetail.${haram.id}`, haram.detail)}
      </p>
      <div className="flex justify-center gap-2 flex-wrap">
        {haram.refs.map((r) => (
          <RefLink key={r.url} r={r} />
        ))}
      </div>
      <p className="text-white/70 text-sm pt-1">
        {t('fasting.enjoyBlessing', 'Enjoy the blessing: today is for eating and celebrating.')}
      </p>
      {onRemove && (
        <button
          onClick={onRemove}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-control text-white/80 hover:text-red-400 text-sm font-semibold transition-colors"
        >
          <TrashIcon className="w-4 h-4" aria-hidden="true" />
          {t('fasting.removeLogAriaLabel', 'Remove this fast log')}
        </button>
      )}
    </div>
  );
}
