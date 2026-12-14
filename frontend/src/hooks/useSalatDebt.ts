import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { salatDayQuery } from '../utils/salatDay.js';
import type { PrayerId } from './useSalatLog.js';

// The kaza debt read, its reset and its "Count kaza debt" switch (WEB-04). The other debt writes stay in
// useSalatLog.ts, which re-exports these.

export interface SalatDebt {
  owed: Record<PrayerId, number>;
  totalOwed: number;
  /** Date the current counting period started; null with no debt doc yet. */
  since: string | null;
  /** Dates to confirm after the switch to prayer dates (absent in some replies). */
  confirmDates?: string[];
  /** Dates that waited for a check-in when auto-mark was turned off; part of them. */
  autoHeld?: string[];
  firstDay?: { date: string; notCounted: PrayerId[] } | null;
  /** "Count kaza debt" (WEB-04). Absent from an older server: treat as on. */
  counting?: boolean;
}

export function useSalatDebt() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['salat', 'debt'],
    queryFn: async () => {
      const { data } = await api.get<SalatDebt & { ok: boolean }>(
        `/api/salat/debt?${salatDayQuery()}`
      );
      return data;
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}

/** "Count kaza debt" on or off (WEB-04). Sends the sweep's day like every salat read. */
export function useSetSalatDebtCounting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (on: boolean) => {
      const { data } = await api.put<SalatDebt & { ok: boolean }>(
        `/api/salat/debt/counting?${salatDayQuery()}`,
        { on }
      );
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(['salat', 'debt'], (old: (SalatDebt & { ok: boolean }) | undefined) => ({
        ...old,
        ...data,
      }));
      // Turning it off counts the days already over first: logs and the chart may move.
      void qc.invalidateQueries({ queryKey: ['salat', 'log'] });
      void qc.invalidateQueries({ queryKey: ['salat', 'debtHistory'] });
      void qc.invalidateQueries({ queryKey: ['salat', 'debtUnits'] });
    },
  });
}

export function useResetSalatDebt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { today?: string }) => {
      const { data } = await api.post<SalatDebt & { ok: boolean }>('/api/salat/debt/reset', vars);
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(['salat', 'debt'], data);
      void qc.invalidateQueries({ queryKey: ['salat', 'debtHistory'] });
      // The reset tracker (Journey) lists every Kaza debt reset.
      void qc.invalidateQueries({ queryKey: ['statsResets'] });
    },
  });
}
