import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { salatDayQuery } from '../utils/salatDay.js';
import type { PrayerId, PrayerLocation, PrayerStatus } from './useSalatLog.js';

// "Auto-mark prayers": the setting, its check-in and the answer. The marking itself is the
// server's (services/salatAuto.service.ts); every salat read sends it what is over.

export interface AutoMark {
  on: boolean;
  place: PrayerLocation | null;
  tasbeeh: boolean;
  ayatulKursi: boolean;
  every: number;
  /** The date of the next check-in; prayers from it on wait for the answer. */
  due: string | null;
  checkInDue: boolean;
  /** Changes whenever the server marked something or took it back. */
  rev: number;
  /** Prayers of the running date that will not be marked (again). */
  handled: { date: string; ids: PrayerId[] } | null;
}

/** `auto`: marked by the app. `waiting`: not marked until the answer. Otherwise the person's
 * own. Never says that a prayer is excused: that is joined on screen (useExcusedDays.ts). */
export type CheckInCell = 'auto' | 'waiting' | PrayerStatus;

export interface CheckIn {
  due: string;
  days: { date: string; prayers: Record<PrayerId, CheckInCell> }[];
}

export interface AutoMarkAnswer {
  autoMark: AutoMark;
  checkIn: CheckIn | null;
}

const KEY = ['salat', 'auto'];

/** `fresh`: ask the server on every visit, even when a recent answer was kept on the device. */
export function useSalatAuto(fresh = false) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const { data } = await api.get<AutoMarkAnswer & { ok: boolean }>(
        `/api/salat/auto-mark?${salatDayQuery()}`
      );
      return data;
    },
    enabled: !!user,
    staleTime: 60_000,
    refetchOnMount: fresh ? 'always' : true,
  });
}

export type AutoMarkInput = Pick<AutoMark, 'on' | 'place' | 'tasbeeh' | 'ayatulKursi' | 'every'>;

export function useSetSalatAuto() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always', // offline it fails at once instead of waiting
    mutationFn: async (input: AutoMarkInput) => {
      const { data } = await api.put<{ autoMark: AutoMark }>(
        `/api/salat/auto-mark?${salatDayQuery()}`,
        input
      );
      return data.autoMark;
    },
    onSuccess: async (autoMark) => {
      await qc.cancelQueries({ queryKey: KEY });
      qc.setQueryData<AutoMarkAnswer>(KEY, (old) => ({
        autoMark,
        checkIn: autoMark.checkInDue ? (old?.checkIn ?? null) : null,
      }));
      void qc.invalidateQueries({ queryKey: ['salat'] });
    },
  });
}

export interface CheckInChange {
  date: string;
  prayer: PrayerId;
  status: 'kaza' | 'missed';
}

export function useAnswerCheckIn() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (vars: { due: string; changes: CheckInChange[] }) => {
      const { data } = await api.post<{ autoMark: AutoMark }>(
        `/api/salat/auto-mark/check-in?${salatDayQuery()}`,
        vars
      );
      return data.autoMark;
    },
    onSuccess: async (autoMark) => {
      await qc.cancelQueries({ queryKey: KEY });
      qc.setQueryData<AutoMarkAnswer>(KEY, { autoMark, checkIn: null });
      void qc.invalidateQueries({ queryKey: ['salat'] });
    },
  });
}
