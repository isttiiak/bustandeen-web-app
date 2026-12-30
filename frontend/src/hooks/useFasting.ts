import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import i18n from '../i18n.js';
import api from '../lib/api.js';
import { OfflineQueuedError, peekSyncOutbox, sendOrQueue } from '../utils/syncOutbox.js';
import { useAuthStore } from '../store/useAuthStore.js';
import type { FastingCategory, FastingStatus, VoluntaryKind } from '../utils/fastingRules.js';
import { announcedHaramDays, fastDate } from '@bustandeen/core';
import { readHijriInputs } from '../utils/islamicCalendar.js';
import { hijriDayOf, isHaramDayRefusal } from '../utils/fastingHijriDay.js';

export interface FastingLog {
  _id: string;
  tarawih?: boolean;
  userId: string;
  date: string;
  category: FastingCategory;
  voluntaryKind?: VoluntaryKind;
  vowId?: string;
  status: FastingStatus;
  hijri?: string;
  note?: string;
}

export interface FastingVow {
  id: string;
  title: string;
  targetDays: number;
  completed: number;
}

interface KaffarahProfile {
  active: boolean;
  targetDays: number;
  startDate?: string;
  /** The 3 days of an oath only; in a row when not set. */
  oathCount?: 'in_a_row' | 'apart';
}

export interface FastingSummary {
  profile: {
    qadaOwed: number;
    kaffarah: KaffarahProfile;
    vows: FastingVow[];
  };
  qadaCompleted: number;
  /** The dates of the qaḍāʾ fasts kept since the list of missed dates begins (fastsToMakeUp.ts). */
  qadaDates?: string[];
  kaffarah: {
    completed: number;
    currentRun: number;
    runStale: boolean;
    /** First day of the latest run, broken or not (server v5.254.0). */
    runStart?: string | null;
  };
  stats: {
    total: number;
    thisMonth: number;
    last30: number;
    voluntaryTotal: number;
    monThuStreak: number;
    bestMonThuStreak: number;
    /** Fresh-start day these stats count from (U7), or null. */
    since?: string | null;
  };
  recentLogs: FastingLog[];
}

export function useFastingLog(date: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['fasting', 'log', date],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; log: FastingLog | null }>(
        `/api/fasting?date=${date}`
      );
      return data.log;
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}

export function useFastingSummary(enabled = true) {
  const user = useAuthStore((s) => s.user);
  const today = fastDate();
  // A fast on an announced Eid counts towards nothing. The latest 100 days: 20 years of them.
  const haram = announcedHaramDays(readHijriInputs()).slice(-100).join(',');
  return useQuery({
    queryKey: ['fasting', 'summary', today, ...(haram ? [haram] : [])],
    queryFn: async () => {
      const { data } = await api.get<FastingSummary & { ok: boolean }>(
        `/api/fasting/summary?today=${today}${haram && `&haram=${haram}`}`
      );
      return data;
    },
    enabled: !!user && enabled,
    staleTime: 2 * 60_000,
  });
}

export interface UpsertFastingVars {
  date: string;
  category: FastingCategory;
  voluntaryKind?: VoluntaryKind;
  vowId?: string;
  status: FastingStatus;
  hijri?: string;
  note?: string;
  /** Ramadan nights: tarawih prayed */
  tarawih?: boolean;
}

const offlineToast = () =>
  toast(
    i18n.t(
      'fasting.toast.offline',
      "You're offline. Your fast is saved here and will sync when you're back online."
    ),
    {
      icon: '📶',
      id: 'fasting-offline',
    }
  );

const fastKey = (date: string) => `fasting:log:${date}`;

/** A change to this day's fast is still waiting to reach the server. */
export const isFastQueued = (date: string): boolean =>
  peekSyncOutbox().some((op) => op.key === fastKey(date));

// Both writes carry the day's full end state, so offline they coalesce per
// date: the last one for a day is the one that syncs (a clear after a log
// replaces it). networkMode 'always' lets an offline write reach the outbox
// instead of being paused in memory (see useSalatLog).
export function useUpsertFastingLog() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (vars: UpsertFastingVars) => {
      const data = await sendOrQueue<{ ok: boolean; log: FastingLog }>({
        tracker: 'fasting',
        method: 'put',
        url: '/api/fasting/log',
        body: { ...vars, hijriDay: hijriDayOf(vars.date) },
        key: fastKey(vars.date),
        coalesce: 'replace',
      });
      return data.log;
    },
    onMutate: async (vars) => {
      const key = ['fasting', 'log', vars.date];
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<FastingLog | null>(key);
      const readAt = qc.getQueryState(key)?.dataUpdatedAt;
      // updatedAt 0: a tap is not a read, so useCountIntention waits for the server's answer.
      qc.setQueryData<FastingLog | null>(
        key,
        (old) => ({
          _id: old?._id ?? '',
          userId: old?.userId ?? '',
          date: vars.date,
          category: vars.category,
          voluntaryKind: vars.voluntaryKind,
          vowId: vars.vowId,
          status: vars.status,
          hijri: vars.hijri,
          note: vars.note,
        }),
        { updatedAt: 0 }
      );
      return { previous, readAt, key };
    },
    onError: (e, _v, ctx) => {
      if (e instanceof OfflineQueuedError) return offlineToast(); // keep the optimistic state
      // Roll back AND tell the user — a silent revert looks like a broken button
      if (ctx) qc.setQueryData(ctx.key, ctx.previous, { updatedAt: ctx.readAt });
      toast.error(
        isHaramDayRefusal(e)
          ? i18n.t(
              'fasting.toast.haramDay',
              'Fasting is not allowed on this day (Eid or the days of Tashrīq), so it was not saved.'
            )
          : i18n.t(
              'fasting.toast.saveFail',
              'Could not save your fast. Check your connection and try again.'
            ),
        { id: 'fasting-save' }
      );
    },
    onSettled: (_d, e, vars) => {
      if (e instanceof OfflineQueuedError) return; // nothing changed server-side yet
      void qc.invalidateQueries({ queryKey: ['fasting', 'log', vars.date] });
      void qc.invalidateQueries({ queryKey: ['fasting', 'summary'] });
      void qc.invalidateQueries({ queryKey: ['fasting', 'history'] });
    },
  });
}

/** The nights tarawih was prayed (each named after the fast that follows it). */
export function useTarawihNights(enabled = true) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['fasting', 'tarawih'],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; nights: string[] }>('/api/fasting/tarawih');
      return data.nights;
    },
    enabled: !!user && enabled,
    staleTime: 60_000,
  });
}

/** Mark or un-mark one night. It never makes or changes a fast. */
export function useSetTarawih() {
  const qc = useQueryClient();
  const key = ['fasting', 'tarawih'];
  return useMutation({
    networkMode: 'always',
    mutationFn: (vars: { night: string; tarawih: boolean }) =>
      sendOrQueue({
        tracker: 'fasting',
        method: 'put',
        url: '/api/fasting/tarawih',
        body: { ...vars },
        key: `fasting:tarawih:${vars.night}`,
        coalesce: 'replace',
      }),
    onMutate: async ({ night, tarawih }) => {
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<string[]>(key);
      const rest = (previous ?? []).filter((n) => n !== night);
      qc.setQueryData<string[]>(key, tarawih ? [night, ...rest] : rest);
      return { previous };
    },
    onError: (e, _v, ctx) => {
      if (e instanceof OfflineQueuedError) return offlineToast();
      if (ctx) qc.setQueryData(key, ctx.previous);
      toast.error(
        i18n.t('fasting.toast.tarawihFail', 'Could not save tarawih. Please try again.'),
        { id: 'fasting-tarawih' }
      );
    },
    onSettled: (_d, e) => {
      if (e instanceof OfflineQueuedError) return;
      void qc.invalidateQueries({ queryKey: ['fasting'] });
    },
  });
}

export function useClearFastingLog() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (date: string) => {
      await sendOrQueue({
        tracker: 'fasting',
        method: 'delete',
        url: `/api/fasting/log?date=${date}`,
        key: fastKey(date),
        coalesce: 'replace',
      });
      return date;
    },
    onMutate: async (date) => {
      const key = ['fasting', 'log', date];
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<FastingLog | null>(key);
      const readAt = qc.getQueryState(key)?.dataUpdatedAt;
      qc.setQueryData<FastingLog | null>(key, null);
      return { previous, readAt, key };
    },
    onError: (e, _v, ctx) => {
      if (e instanceof OfflineQueuedError) return offlineToast();
      if (ctx) qc.setQueryData(ctx.key, ctx.previous, { updatedAt: ctx.readAt });
      toast.error(
        i18n.t('fasting.toast.clearFail', 'Could not remove the log. Please try again.'),
        { id: 'fasting-clear' }
      );
    },
    onSettled: (_d, e, date) => {
      if (e instanceof OfflineQueuedError) return;
      void qc.invalidateQueries({ queryKey: ['fasting', 'log', date] });
      void qc.invalidateQueries({ queryKey: ['fasting', 'summary'] });
      void qc.invalidateQueries({ queryKey: ['fasting', 'history'] });
    },
  });
}

/** Full log history (calendar picker + analytics page). */
export function useFastingHistory(days = 365, enabled = true) {
  const user = useAuthStore((s) => s.user);
  const today = fastDate();
  return useQuery({
    queryKey: ['fasting', 'history', days, today],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; logs: FastingLog[] }>(
        `/api/fasting/history?days=${days}&today=${today}`
      );
      return data.logs;
    },
    enabled: !!user && enabled,
    staleTime: 60_000,
  });
}

export function useUpdateFastingProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { qadaOwed?: number; kaffarah?: KaffarahProfile }) => {
      const { data } = await api.patch('/api/fasting/profile', vars);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['fasting', 'summary'] });
    },
    onError: () =>
      toast.error(
        i18n.t('fasting.toast.profileFail', 'Could not update settings. Please try again.'),
        { id: 'fasting-profile' }
      ),
  });
}

export function useAddVow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { title: string; targetDays: number }) => {
      const { data } = await api.post('/api/fasting/vows', vars);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['fasting', 'summary'] });
    },
    onError: () =>
      toast.error(i18n.t('fasting.toast.vowAddFail', 'Could not add the vow. Please try again.'), {
        id: 'fasting-vow',
      }),
  });
}

export function useDeleteVow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vowId: string) => {
      const { data } = await api.delete(`/api/fasting/vows/${vowId}`);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['fasting', 'summary'] });
    },
    onError: () =>
      toast.error(
        i18n.t('fasting.toast.vowDeleteFail', 'Could not delete the vow. Please try again.'),
        { id: 'fasting-vow' }
      ),
  });
}
