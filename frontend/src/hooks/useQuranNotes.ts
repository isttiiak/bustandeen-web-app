import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { OfflineQueuedError, sendOrQueue } from '../utils/syncOutbox.js';

/** The server's limit (backend/src/models/QuranNote.ts). */
export const QURAN_NOTE_MAX = 4000;

export interface QuranNote {
  surah: number;
  ayah: number;
  text: string;
  writtenAt: string;
  /** The server could not open the stored text: it is kept, not shown */
  unreadable?: boolean;
}

const KEY = ['quran-notes'];
export const noteKey = (surah: number, ayah: number) => `${surah}:${ayah}`;

/**
 * The person's own notes on āyāt, newest first. Its own query key, so the text
 * is never written to the on-device query cache (utils/persistPolicy.ts).
 */
export function useQuranNotes() {
  const user = useAuthStore((s) => s.user);
  const query = useQuery({
    queryKey: KEY,
    queryFn: async () =>
      (await api.get<{ ok: boolean; notes: QuranNote[] }>('/api/quran/notes')).data.notes,
    enabled: !!user,
    staleTime: 60_000,
  });
  const { data } = query;
  const byAyah = useMemo(
    () => new Map((data ?? []).map((n) => [noteKey(n.surah, n.ayah), n])),
    [data]
  );
  return { ...query, byAyah };
}

/** Writes the whole note on an āyah; empty text removes it. Offline it waits in
 * the outbox, where a later version of the same note replaces it. */
export function useSaveQuranNote() {
  const qc = useQueryClient();
  return useMutation({
    networkMode: 'always',
    mutationFn: async (vars: { surah: number; ayah: number; text: string }) => {
      await sendOrQueue({
        tracker: 'quran',
        method: 'put',
        url: '/api/quran/notes',
        body: { ...vars },
        key: `quran:note:${noteKey(vars.surah, vars.ayah)}`,
        coalesce: 'replace',
      });
    },
    onMutate: async ({ surah, ayah, text }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const before = qc.getQueryData<QuranNote[]>(KEY);
      qc.setQueryData<QuranNote[]>(KEY, (old) => {
        if (!old) return old;
        const rest = old.filter((n) => n.surah !== surah || n.ayah !== ayah);
        return text.trim()
          ? [{ surah, ayah, text, writtenAt: new Date().toISOString() }, ...rest]
          : rest;
      });
      return { before };
    },
    onError: (e, _v, ctx) => {
      if (!(e instanceof OfflineQueuedError)) qc.setQueryData(KEY, ctx?.before);
    },
    onSettled: (_d, e) => {
      if (!(e instanceof OfflineQueuedError)) void qc.invalidateQueries({ queryKey: KEY });
    },
  });
}
