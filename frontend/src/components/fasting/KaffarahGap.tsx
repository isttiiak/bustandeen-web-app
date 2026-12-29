import { useTranslation } from 'react-i18next';
import { ExclamationTriangleIcon, InformationCircleIcon } from '@heroicons/react/24/outline';
import type { FastingSummary } from '../../hooks/useFasting.js';
import { OATH_DAYS } from '../../utils/fastingRules.js';

/** Says that the server's kaffarah count began again after a gap: a warning for the 60 days, and only
 * a note for the 3 days of an oath, where the schools differ on whether they must be in a row. */
export default function KaffarahGap({
  summary,
  inSettings = false,
}: {
  summary: FastingSummary | undefined;
  inSettings?: boolean;
}) {
  const { t } = useTranslation();
  if (!summary?.profile.kaffarah.active) return null;
  if (!summary.kaffarah.runStale || summary.kaffarah.completed === 0) return null;
  const days = summary.profile.kaffarah.targetDays;
  const oath = days === OATH_DAYS;
  const Icon = oath ? InformationCircleIcon : ExclamationTriangleIcon;
  const box = oath ? 'bg-brand-deep border-brand-border' : 'bg-red-400/10 border-red-400/30';
  return (
    <p
      className={`flex items-start gap-2 text-xs ${oath ? 'text-white/70' : 'text-red-400'} ${inSettings ? `rounded-control border px-2.5 py-2 ${box}` : 'px-2 leading-relaxed'}`}
    >
      <Icon className="w-4 h-4 shrink-0 mt-px" aria-hidden="true" />
      <span>
        {oath
          ? t(
              'fasting.kaffarahOathGap',
              'There is a gap between your kaffarah fasts, so this count began again. Scholars differ on whether the 3 days must be in a row.'
            )
          : inSettings
            ? t(
                'fasting.chainBrokenWarning',
                'Chain broken: an unexcused gap restarts the consecutive count. Log a fast today to start a new run. Consult a scholar about valid excuses.'
              )
            : t(
                'fasting.kaffarahChainBroken',
                'Kaffarah chain broken: the {{days}} days must be consecutive. An unexcused gap restarts the count (open Manage for details).',
                { days }
              )}
      </span>
    </p>
  );
}
