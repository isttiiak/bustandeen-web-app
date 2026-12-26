import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { nightDate } from '@bustandeen/core';
import i18n from '../i18n.js';
import api from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { enqueueSalatOp } from '../utils/salatOutbox.js';
import { salatToday } from '../utils/salatDay.js';
import { isNetworkError, OfflineQueuedError } from '../utils/syncOutbox.js';
import type { NaflEntry, SalatLog, UpdateNaflVars } from './useSalatLog.js';

// Nafl is kept by prayer date (Fajr to Fajr), as the Salat page lists it, and each mark also
// says its Hijri day (Maghrib to Maghrib), which is what the Ramadan page counts (P7-06).

const NO_NAFL: NaflEntry = { completed: false, types: [], rakat: 2 };
const dayKey = (day: string) => ['salat', 'naflDay', day];

function offlineToast() {
  toast(
    i18n.t(
      'salat.toast.offline',
      "You're offline. This will sync automatically once you're back online."
    ),
    { icon: '📶', id: 'salat-offline' }
  );
}

const refreshNafl = (qc: QueryClient) => {
  void qc.invalidateQueries({ queryKey: ['salat', 'log'] });
  void qc.invalidateQueries({ queryKey: ['salat', 'naflDay'] });
  void qc.invalidateQueries({ queryKey: ['salat', 'analytics'] });
};

/**
 * The same tap seen from the other list (a date's total, or a Hijri day), until the server
 * answers. Without it a tap offline on one page is missing from the other, and the next tap
 * there would send a list that takes it off again.
 */
export function carryTap(list: NaflEntry, before: NaflEntry, after: NaflEntry): NaflEntry {
  const typesOf = (n: NaflEntry) => (n.completed ? (n.types ?? []) : []);
  const rakatOf = (n: NaflEntry) => (n.completed ? (n.rakat ?? 2) : 0);
  const have = typesOf(list);
  const added = typesOf(after).filter((x) => !typesOf(before).includes(x));
  const removed = typesOf(before).filter((x) => !typesOf(after).includes(x));
  // A kind this list already holds is the same prayer, not more of it.
  const known = added.length > 0 && added.every((x) => have.includes(x));
  const change = rakatOf(after) - rakatOf(before);
  const rakat = rakatOf(list) + (known ? Math.min(0, change) : change);
  if (rakat <= 0) return NO_NAFL;
  const types = [...new Set([...have, ...added])].filter((x) => !removed.includes(x));
  return { ...list, completed: true, types, rakat: Math.max(2, rakat) };
}

/** Sets the total of a prayer date (the Salat page). */
export function useUpdateNafl() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always', // see useUpdatePrayer
    mutationFn: async (tap: UpdateNaflVars) => {
      // Only a mark on the running prayer date has a known Hijri day: now's.
      const day = tap.date === salatToday() ? { day: nightDate() } : {};
      const vars = { ...tap, ...day, completedAt: new Date().toISOString() };
      try {
        const { data } = await api.patch<{ ok: boolean; log: SalatLog }>('/api/salat/nafl', vars);
        return data.log;
      } catch (err) {
        if (isNetworkError(err)) {
          enqueueSalatOp({ kind: 'nafl', vars });
          throw new OfflineQueuedError();
        }
        throw err;
      }
    },
    onMutate: async (vars) => {
      const key = ['salat', 'log', vars.date];
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<SalatLog>(key);
      const day = vars.date === salatToday() ? dayKey(nightDate()) : null;
      const previousDay = day && qc.getQueryData<NaflEntry>(day);
      if (day && previousDay)
        qc.setQueryData(day, carryTap(previousDay, previous?.nafl ?? NO_NAFL, vars));
      qc.setQueryData<SalatLog>(key, (old) => {
        if (!old) return old;
        return {
          ...old,
          nafl: {
            completed: vars.completed,
            types: vars.types,
            rakat: vars.rakat,
            completedAt: vars.completed ? new Date().toISOString() : undefined,
          },
        };
      });
      return { previous, key, day, previousDay };
    },
    onError: (err, _vars, context) => {
      if (err instanceof OfflineQueuedError) return offlineToast();
      if (context?.previous !== undefined) qc.setQueryData(context.key, context.previous);
      if (context?.day && context.previousDay) qc.setQueryData(context.day, context.previousDay);
    },
    onSettled: (_data, err) => {
      if (!(err instanceof OfflineQueuedError)) refreshNafl(qc);
    },
  });
}

/** All the nafl of one Hijri day, from its Maghrib to the next. */
export function useNaflDay(day: string) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: dayKey(day),
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; days: NaflEntry[] }>(
        `/api/salat/nafl/days?from=${day}&to=${day}`
      );
      return data.days[0] ?? NO_NAFL;
    },
    enabled: !!user,
    staleTime: 60_000,
    placeholderData: NO_NAFL,
  });
}

/** Sets all the nafl of Hijri day `day`, tapped on prayer date `date`. */
export function useUpdateNaflDay() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always', // see useUpdatePrayer
    mutationFn: async (tap: UpdateNaflVars & { day: string }) => {
      const vars = { ...tap, completedAt: new Date().toISOString() };
      try {
        await api.put('/api/salat/nafl/day', vars);
      } catch (err) {
        if (isNetworkError(err)) {
          enqueueSalatOp({ kind: 'naflDay', vars });
          throw new OfflineQueuedError();
        }
        throw err;
      }
    },
    onMutate: async ({ day, date, completed, types, rakat }) => {
      const key = dayKey(day);
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<NaflEntry>(key);
      const next = { completed, types, rakat };
      qc.setQueryData<NaflEntry>(key, next);
      const logKey = ['salat', 'log', date];
      await qc.cancelQueries({ queryKey: logKey });
      const log = qc.getQueryData<SalatLog>(logKey);
      if (log) {
        const nafl = carryTap(log.nafl ?? NO_NAFL, previous ?? NO_NAFL, next);
        qc.setQueryData<SalatLog>(logKey, { ...log, nafl });
      }
      return { previous, key, log, logKey };
    },
    onError: (err, _vars, context) => {
      if (err instanceof OfflineQueuedError) return offlineToast();
      if (!context) return;
      qc.setQueryData(context.key, context.previous ?? NO_NAFL);
      if (context.log) qc.setQueryData(context.logKey, context.log);
    },
    onSettled: (_data, err) => {
      if (!(err instanceof OfflineQueuedError)) refreshNafl(qc);
    },
  });
}
