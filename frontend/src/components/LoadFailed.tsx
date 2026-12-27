import { useTranslation } from 'react-i18next';
import { ArrowPathIcon } from '@heroicons/react/24/outline';
import { BTN_SECONDARY, CARD } from './bustanStyles.js';
import { loadFailed, type LoadQuery } from '../utils/loadFailed.js';

/** "Could not load …" with a button that asks again. `plain` leaves the card out, inside one. */
export default function LoadFailed({
  message,
  queries,
  plain = false,
}: {
  message: string;
  queries: readonly LoadQuery[];
  plain?: boolean;
}) {
  const { t } = useTranslation();
  const busy = queries.some((q) => q.fetchStatus === 'fetching');
  return (
    <div
      role="status"
      data-testid="load-failed"
      className={`${plain ? 'py-4' : `${CARD} p-6`} text-center space-y-3`}
    >
      <p className="text-white/80 text-sm leading-relaxed">{message}</p>
      <button
        type="button"
        className={BTN_SECONDARY}
        disabled={busy}
        onClick={() => queries.filter(loadFailed).forEach((q) => void q.refetch())}
      >
        <ArrowPathIcon className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
        {t('common.tryAgain')}
      </button>
    </div>
  );
}
