import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import i18n from '../i18n.js';
import api from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { placeToday } from '../utils/placeClock.js';
import { OfflineQueuedError, sendOrQueue } from '../utils/syncOutbox.js';

interface TahajjudEntry {
  rakat: number;
  /** The moment it was prayed, when it was marked that night. */
  at?: string;
  /** The real date of that moment, at the place. */
  date?: string;
}

interface TahajjudState {
  entry: TahajjudEntry | null;
  nights: number;
  currentStreak: number;
  bestStreak: number;
}

/** One night (named after the daylight that follows it) and the nights around it. */
export function useTahajjud(night: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['salat', 'tahajjud', night],
    queryFn: async () => {
      const { data } = await api.get<TahajjudState & { ok: boolean }>(
        `/api/salat/tahajjud?night=${night}`
      );
      return data;
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}

/** Mark, change or un-mark one night. `now`: it is being prayed now, so keep the moment. */
export function useSetTahajjud() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: (v: { night: string; done: boolean; rakat: number; now: boolean }) =>
      sendOrQueue({
        tracker: 'salat',
        method: 'put',
        url: '/api/salat/tahajjud',
        body: {
          night: v.night,
          done: v.done,
          rakat: v.rakat,
          ...(v.done && v.now ? { at: new Date().toISOString(), date: placeToday() } : {}),
        },
        key: `salat:tahajjud:${v.night}`,
        coalesce: 'replace',
      }),
    onMutate: async (v) => {
      const key = ['salat', 'tahajjud', v.night];
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<TahajjudState>(key);
      qc.setQueryData<TahajjudState>(key, (old) => ({
        nights: old?.nights ?? 0,
        currentStreak: old?.currentStreak ?? 0,
        bestStreak: old?.bestStreak ?? 0,
        entry: v.done ? { ...old?.entry, rakat: v.rakat } : null,
      }));
      return { previous, key };
    },
    onError: (e, _v, ctx) => {
      if (e instanceof OfflineQueuedError) {
        toast(
          i18n.t(
            'salat.toast.offline',
            "You're offline. This will sync automatically once you're back online."
          ),
          { id: 'salat-offline' }
        );
        return;
      }
      if (ctx) qc.setQueryData(ctx.key, ctx.previous);
      toast.error(i18n.t('tahajjud.fail', 'Could not save tahajjud. Please try again.'), {
        id: 'tahajjud-save',
      });
    },
    onSettled: (_d, e) => {
      if (e instanceof OfflineQueuedError) return;
      void qc.invalidateQueries({ queryKey: ['salat', 'tahajjud'] });
      void qc.invalidateQueries({ queryKey: ['salat', 'analytics'] });
    },
  });
}
