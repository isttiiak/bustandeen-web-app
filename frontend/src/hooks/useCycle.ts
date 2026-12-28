import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import i18n from '../i18n.js';
import api from '../lib/api.js';
import { OfflineQueuedError, sendOrQueue } from '../utils/syncOutbox.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { refreshAfterCycleChange } from './useExcusedDays.js';
import { salatToday } from '../utils/salatDay.js';
import type { CycleHistory } from '../utils/cycleStats.js';

/** Where in the day it happened: in a prayer's time, or after sunrise and before Dhuhr. */
export type MomentSlot = 'fajr' | 'morning' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type FardId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

/** Before or after which salat the episode began (never a clock time). */
export interface StartMark {
  slot: MomentSlot;
  /** Had she already prayed that prayer? */
  prayed?: boolean | null;
  /** Majority school: had at least one rak'ah's time passed before it began? */
  enough?: boolean | null;
}

/** Before or after which salat the episode ended. */
export interface EndMark {
  slot: MomentSlot;
  /** Was enough time left in that prayer's time? */
  enough?: boolean | null;
}

export interface CycleActive {
  type: 'hayd' | 'nifas';
  startDate: string;
  dayCount: number;
  maxDays: number;
  beyondMax: boolean;
  /** Her choice past the longest days: prayers and fasts are open after this day. */
  lastExcusedDay?: string | null;
  /** The day she last answered "yes" to "Is it still going?". */
  stillGoingOn?: string | null;
}

export type CycleFlow = 'light' | 'medium' | 'heavy';
export type CycleMood = 'calm' | 'happy' | 'low' | 'irritable' | 'anxious' | 'tired';

interface CycleDayNote {
  date: string;
  flow: CycleFlow | null;
  symptoms: string[];
  moods: CycleMood[];
  /** Garden of Light checklist — ids of items completed that day */
  garden: string[];
}

export interface CycleSummary {
  active: CycleActive | null;
  prediction: {
    nextStart: string | null;
    avgCycleDays: number;
    avgPeriodDays: number;
    basedOnCycles: number;
  };
  madhab: 'hanafi' | 'majority';
  /** false: she never chose a school, the default stands. Asked once, before a period. */
  madhabChosen?: boolean;
  logs: Array<{
    _id: string;
    type: 'hayd' | 'nifas';
    startDate: string;
    endDate: string | null;
    startMark?: StartMark | null;
    endMark?: EndMark | null;
    lastExcusedDay?: string | null;
  }>;
  /** Start and end days that excuse only some prayers, with the prayers excused (computed on the server). */
  partialDays?: Array<{ date: string; excused: FardId[] }>;
  /** Every day that excuses a prayer, past episodes included (all five inside an episode). Read
   * it through useExcusedDays.ts. */
  excusedDays?: Array<{ date: string; excused: FardId[] }>;
  /** The days on which her periods took the fast, all of them; `to` is null while she is excused
   * now. Read it through utils/rayhanahState.ts and useFastsToMakeUp.ts. */
  fastEpisodes?: Array<{ from: string; to: string | null }>;
  days: CycleDayNote[];
  partnerSync: { enabled: boolean; partnerUid: string | null };
  pregnancy: { active: boolean; dueDate: string | null; weeksAlong: number | null };
}

/** True for signed-in female users — the only ones who see Rayhanah UI. */
export function useIsFemale(): boolean {
  const user = useAuthStore((s) => s.user);
  return user?.gender === 'female';
}

export function useCycleSummary(enabled = true) {
  const user = useAuthStore((s) => s.user);
  const isFemale = useIsFemale();
  const today = salatToday();
  return useQuery({
    queryKey: ['cycle', 'summary', today],
    queryFn: async () => {
      const { data } = await api.get<CycleSummary & { ok: boolean }>(
        `/api/cycle/summary?today=${today}`
      );
      return data;
    },
    enabled: !!user && isFemale && enabled,
    staleTime: 60_000,
  });
}

/** Everything she logged, for the report and the CSV. Its key starts with 'cycle', so it is
 * never saved on the device (persistPolicy.ts), and it is dropped once the dialog closes. */
const cycleHistoryQuery = (today: string) => ({
  queryKey: ['cycle', 'history', today],
  queryFn: async () => {
    const { data } = await api.get<CycleHistory & { ok: boolean }>(
      `/api/cycle/history?today=${today}`
    );
    return data;
  },
  gcTime: 0,
});

export const useCycleHistory = (today: string) => useQuery(cycleHistoryQuery(today));

/** The same, once, for a button. */
export function useFetchCycleHistory() {
  const qc = useQueryClient();
  return (today: string) => qc.fetchQuery(cycleHistoryQuery(today));
}

/** Just the active state. Whether a DATE is excused is useExcusedDays.ts: past episodes count too. */
export function useCycleActive(): CycleActive | null {
  const { data } = useCycleSummary();
  return data?.active ?? null;
}

// Offline (audit T2.3): Rayhanah writes are queued on this device
// (utils/syncOutbox.ts) and sync when the connection returns. Start, end and a
// past episode carry an op id the server dedupes (it never stores their
// responses); a day note merges per date, so flow then mood both survive.
const cycleOfflineToast = () =>
  toast(
    i18n.t(
      'rayhanah.toast.offline',
      "You're offline. Saved on this device, it will sync when you're back online."
    ),
    {
      icon: '📶',
      id: 'cycle-offline',
    }
  );

const errorMessage = (err: unknown) =>
  (err as { response?: { data?: { error?: string } } })?.response?.data?.error;

export function useStartCycle() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (vars: {
      date: string;
      type: 'hayd' | 'nifas';
      startMark?: StartMark;
      /** Sent with her first period, when she is asked for her school: saved offline too. */
      madhab?: 'hanafi' | 'majority';
    }) => sendOrQueue({ tracker: 'cycle', method: 'post', url: '/api/cycle/start', body: vars }),
    onSuccess: () => refreshAfterCycleChange(qc),
    onError: (err: unknown) => {
      if (err instanceof OfflineQueuedError) return cycleOfflineToast();
      toast.error(
        errorMessage(err) ?? i18n.t('rayhanah.toast.saveFail', 'Could not save. Please try again.'),
        { id: 'cycle-start' }
      );
    },
  });
}

export function useEndCycle() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (vars: { date: string; endMark?: EndMark }) =>
      sendOrQueue({ tracker: 'cycle', method: 'post', url: '/api/cycle/end', body: vars }),
    onSuccess: () => refreshAfterCycleChange(qc),
    onError: (err: unknown) => {
      if (err instanceof OfflineQueuedError) return cycleOfflineToast();
      toast.error(
        errorMessage(err) ?? i18n.t('rayhanah.toast.saveFail', 'Could not save. Please try again.'),
        { id: 'cycle-end' }
      );
    },
  });
}

/** Opt-in, revocable status-only sharing with one existing friend. */
export function usePartnerSync() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { enabled: boolean; partnerUid?: string }) => {
      const { data } = await api.patch<{
        ok: boolean;
        enabled: boolean;
        partnerUid: string | null;
      }>('/api/cycle/partner-sync', vars);
      return data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['cycle'] }),
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(
        msg ?? i18n.t('rayhanah.toast.updateFail', 'Could not update. Please try again.'),
        { id: 'cycle-partner-sync' }
      );
    },
  });
}

export function useSetMadhab() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (madhab: 'hanafi' | 'majority') => {
      const { data } = await api.patch('/api/cycle/profile', { madhab });
      return data;
    },
    onSuccess: () => refreshAfterCycleChange(qc),
    onError: () =>
      toast.error(
        i18n.t('rayhanah.toast.settingFail', 'Could not update this setting. Please try again.'),
        { id: 'cycle-madhab' }
      ),
  });
}

/** Pregnancy status — suspends hayd predictions only; salat/fasting are
 * untouched (that stays a per-day fiqh decision, not an automatic exemption). */
export function useSetPregnancy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { active: boolean; dueDate?: string }) => {
      const { data } = await api.patch('/api/cycle/pregnancy', vars);
      return data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['cycle'] }),
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(
        msg ??
          i18n.t(
            'rayhanah.toast.pregnancyFail',
            'Could not update pregnancy status. Please try again.'
          ),
        { id: 'cycle-pregnancy' }
      );
    },
  });
}

export interface AddPastCycleVars {
  startDate: string;
  endDate: string;
  type: 'hayd' | 'nifas';
  /** Left out when she does not remember: that whole day then stays excused. */
  startMark?: StartMark;
  endMark?: EndMark;
  /** Her school, when she is asked for it in the same dialog: saved offline too. */
  madhab?: 'hanafi' | 'majority';
}

/** Backfill a completed past episode (history import). */
export function useAddPastCycle() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (vars: AddPastCycleVars) =>
      sendOrQueue({
        tracker: 'cycle',
        method: 'post',
        url: '/api/cycle/logs',
        body: { ...vars, today: salatToday() },
      }),
    onSuccess: () => {
      toast.success(
        i18n.t('rayhanah.toast.pastAdded', 'Past cycle added. Your predictions will improve.'),
        { id: 'cycle-past' }
      );
      refreshAfterCycleChange(qc);
    },
    onError: (err: unknown) => {
      if (err instanceof OfflineQueuedError) return cycleOfflineToast();
      toast.error(
        errorMessage(err) ??
          i18n.t('rayhanah.toast.pastFail', 'Could not add that cycle. Please try again.'),
        { id: 'cycle-past' }
      );
    },
  });
}

/** Save today's wellness note (flow / symptoms / mood / garden checklist) — optimistic, silent. */
export function useUpsertCycleDay() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (vars: {
      date: string;
      flow?: CycleFlow | null;
      symptoms?: string[];
      moods?: CycleMood[];
      garden?: string[];
    }) =>
      sendOrQueue({
        tracker: 'cycle',
        method: 'put',
        url: '/api/cycle/day',
        body: { ...vars },
        key: `cycle:day:${vars.date}`,
        coalesce: 'merge',
      }),
    onMutate: async (vars) => {
      // Optimistic merge into every cached cycle summary
      await qc.cancelQueries({ queryKey: ['cycle'] });
      qc.setQueriesData<CycleSummary & { ok: boolean }>(
        { queryKey: ['cycle', 'summary'] },
        (old) => {
          if (!old) return old;
          const days = [...(old.days ?? [])];
          const i = days.findIndex((d) => d.date === vars.date);
          const prev =
            i >= 0
              ? days[i]!
              : { date: vars.date, flow: null, symptoms: [], moods: [], garden: [] };
          const next = {
            ...prev,
            ...(vars.flow !== undefined ? { flow: vars.flow } : {}),
            ...(vars.symptoms !== undefined ? { symptoms: vars.symptoms } : {}),
            ...(vars.moods !== undefined ? { moods: vars.moods } : {}),
            ...(vars.garden !== undefined ? { garden: vars.garden } : {}),
          };
          if (i >= 0) days[i] = next;
          else days.push(next);
          return { ...old, days };
        }
      );
    },
    onError: (err) => {
      if (err instanceof OfflineQueuedError) return cycleOfflineToast(); // keep the optimistic note
      toast.error(
        i18n.t('rayhanah.toast.noteFail', 'Could not save your note. Please try again.'),
        { id: 'cycle-day' }
      );
      void qc.invalidateQueries({ queryKey: ['cycle'] });
    },
    onSettled: (_d, err) => {
      if (err instanceof OfflineQueuedError) return;
      void qc.invalidateQueries({ queryKey: ['cycle', 'summary'] });
    },
  });
}

/** Edit an episode's dates, save an answer about it, or endDate:null to REOPEN it ("I'm not done
 * yet") — daily wellness notes are untouched either way. */
export function useEditCycleLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: {
      logId: string;
      startDate?: string;
      endDate?: string | null;
      startMark?: StartMark;
      endMark?: EndMark;
      /** Her last excused day, past the longest days; null takes the choice back. */
      lastExcusedDay?: string | null;
      stillGoingOn?: string;
    }) => {
      const { logId, ...body } = vars;
      const { data } = await api.patch(`/api/cycle/logs/${logId}`, body);
      return data as { ok: boolean };
    },
    onSuccess: () => refreshAfterCycleChange(qc),
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error;
      toast.error(
        msg ?? i18n.t('rayhanah.toast.editFail', 'Could not update the cycle. Please try again.'),
        { id: 'cycle-edit' }
      );
    },
  });
}

export function useDeleteCycleLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (logId: string) => {
      await api.delete(`/api/cycle/logs/${logId}`);
      return logId;
    },
    onSuccess: () => refreshAfterCycleChange(qc),
    onError: () =>
      toast.error(
        i18n.t('rayhanah.toast.deleteFail', 'Could not delete this entry. Please try again.'),
        { id: 'cycle-del' }
      ),
  });
}

export interface BodyStats {
  heightCm: number | null;
  weightKg: number | null;
  bmi: number | null;
}

export function useBodyStats() {
  const user = useAuthStore((s) => s.user);
  const isFemale = useIsFemale();
  return useQuery({
    queryKey: ['cycle', 'bodyStats'],
    queryFn: async () => {
      const { data } = await api.get<BodyStats & { ok: boolean }>('/api/cycle/body-stats');
      return data;
    },
    enabled: !!user && isFemale,
    staleTime: 300_000,
  });
}

export function useUpdateBodyStats() {
  const qc = useQueryClient();
  return useMutation({
    // null clears that value ("remove my height/weight")
    mutationFn: async (vars: { heightCm?: number | null; weightKg?: number | null }) => {
      const { data } = await api.patch<BodyStats & { ok: boolean }>('/api/cycle/body-stats', vars);
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(['cycle', 'bodyStats'], data);
    },
    onError: () =>
      toast.error(
        i18n.t(
          'rayhanah.toast.bodyFail',
          'Could not save your body measurements. Please try again.'
        ),
        { id: 'cycle-body' }
      ),
  });
}
