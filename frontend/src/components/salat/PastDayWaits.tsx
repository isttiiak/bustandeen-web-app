import { useTranslation } from 'react-i18next';
import { useCycleSummary } from '../../hooks/useCycle.js';
import { useExcusedDates } from '../../hooks/useExcusedDays.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import type { LoadQuery } from '../../utils/loadFailed.js';
import LoadFailed from '../LoadFailed.js';

/**
 * What a past day still waits for: a sister's excused days. Until they are there it is not
 * called missed or unlogged and gets no buttons, since it could be one of them. Empty when all
 * is known, and always for a brother, who can mark a past day without a connection. Today is
 * never held back either.
 */
export function usePastDayWaits(isPast: boolean): LoadQuery[] {
  const signedIn = useAuthStore((s) => !!s.user);
  const cycle = useCycleSummary();
  const { known } = useExcusedDates();
  return isPast && signedIn && !known ? [cycle] : [];
}

export default function PastDayWaits({ queries }: { queries: LoadQuery[] }) {
  const { t } = useTranslation();
  const stopped = queries.some((q) => q.isError || q.fetchStatus !== 'fetching');
  return stopped ? (
    <LoadFailed message={t('salatTracker.dayNeedsConnection')} queries={queries} />
  ) : (
    <div className="flex justify-center py-12">
      <span className="loading loading-spinner loading-lg text-brand-emerald" />
    </div>
  );
}
