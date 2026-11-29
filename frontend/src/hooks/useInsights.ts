import { useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { fastDate } from '../utils/dayModel.js';
import { salatOpenDay } from '../utils/salatDay.js';
import { getTrackingDay } from '../utils/trackingDay.js';
import { getUserTimezoneOffset } from '../utils/timezone.js';

interface WorshipGroup {
  days: number;
  avgSalatCompletionPct: number | null;
  avgZikrCount: number | null;
  avgQuranUnits: number | null;
}

export interface WorshipCorrelation {
  windowDays: number;
  fastingDays: WorshipGroup;
  nonFastingDays: WorshipGroup;
  insufficientData: boolean;
}

/** The earliest day that is not over, of prayers, fasts and counts: the server compares
 * the finished days before it. */
export function insightsDay(now: Date = new Date()): string {
  const days = [salatOpenDay(now), fastDate(now), getTrackingDay(now)];
  return days.reduce((a, b) => (a < b ? a : b));
}

/** Compares worship consistency on fasting vs. non-fasting days over the
 * same window — salat completion, zikr count, Quran reading. */
export function useWorshipCorrelation(days = 90) {
  const user = useAuthStore((s) => s.user);
  const today = insightsDay();
  const timezoneOffset = getUserTimezoneOffset();
  return useQuery({
    queryKey: ['insights', 'worshipCorrelation', days, today],
    queryFn: async () => {
      const { data } = await api.get<WorshipCorrelation & { ok: boolean }>(
        `/api/insights/worship-correlation?days=${days}&today=${today}&timezoneOffset=${timezoneOffset}`
      );
      return data;
    },
    enabled: !!user,
    staleTime: 5 * 60_000,
  });
}
