import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import i18n from '../i18n.js';
import api from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import type { SocialSummary } from './useSocial.js';

/** A friend's nudge waiting for me: who, how many times, their note. */
export interface IncomingNudge {
  fromUid: string;
  displayName: string;
  photoUrl?: string;
  avatarId?: string;
  count: number;
  message: string;
  nudgedAt: string;
  /** No dialog or toast has told me about some of these yet */
  fresh: boolean;
}

export const NUDGE_MESSAGE_MAX = 140;

/**
 * Nudges waiting for me (not yet opened from the friend's card). The web app
 * cannot be pushed to, so it asks: when the screen opens, every minute while
 * it is visible, and when the tab comes back (App.tsx).
 */
export function useIncomingNudges() {
  const user = useAuthStore((s) => s.user);
  const isDemoMode = useAuthStore((s) => s.isDemoMode);
  return useQuery({
    queryKey: ['social', 'nudges'],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; nudges: IncomingNudge[] }>(
        '/api/social/nudges'
      );
      return data.nudges;
    },
    enabled: !!user && !isDemoMode,
    staleTime: 30_000,
    refetchInterval: 60_000, // paused by the library while the tab is hidden
  });
}

/** I opened the friend's card and chose Done or Nudge back: it stops waiting. */
export function useDismissNudges() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (fromUids?: string[]) => {
      await api.post('/api/social/nudges/dismiss', fromUids?.length ? { fromUids } : {});
    },
    onSuccess: (_data, fromUids) => {
      qc.setQueryData<IncomingNudge[]>(['social', 'nudges'], (old) =>
        fromUids?.length ? (old ?? []).filter((n) => !fromUids.includes(n.fromUid)) : []
      );
      void qc.invalidateQueries({ queryKey: ['social', 'nudges', 'history'] });
    },
  });
}

/** A dialog or toast told me: the nudges keep waiting on the friend's card, but are no longer fresh. */
export function useNotifyNudges() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (fromUids: string[]) => {
      await api.post('/api/social/nudges/notified', { fromUids });
    },
    onSuccess: (_data, fromUids) => {
      qc.setQueryData<IncomingNudge[]>(['social', 'nudges'], (old) =>
        (old ?? []).map((n) => (fromUids.includes(n.fromUid) ? { ...n, fresh: false } : n))
      );
    },
  });
}

/** One nudge in my history (the ones I received and have not deleted). */
export interface NudgeHistoryItem {
  id: string;
  fromUid: string;
  displayName: string;
  photoUrl?: string;
  avatarId?: string;
  message: string;
  nudgedAt: string;
  unseen: boolean;
}

/** My nudge history, newest first. Fetched while the history sheet is open. */
export function useNudgeHistory(enabled: boolean) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['social', 'nudges', 'history'],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; history: NudgeHistoryItem[] }>(
        '/api/social/nudges/history'
      );
      return data.history;
    },
    enabled: !!user && enabled,
    staleTime: 0,
  });
}

/** A nudge I sent, as it shows in my sent list. */
export interface SentNudgeItem {
  id: string;
  toUid: string;
  displayName: string;
  photoUrl?: string;
  avatarId?: string;
  message: string;
  nudgedAt: string;
}

/** The nudges I sent, newest first. Fetched while the sent tab is open. */
export function useSentNudges(enabled: boolean) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['social', 'nudges', 'sent'],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; sent: SentNudgeItem[] }>(
        '/api/social/nudges/sent'
      );
      return data.sent;
    },
    enabled: !!user && enabled,
    staleTime: 0,
  });
}

/** Delete one nudge from my history: a received one, or one I sent. */
export function useDeleteNudge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { id: string; kind: 'received' | 'sent' }) => {
      const base = vars.kind === 'sent' ? 'sent' : 'history';
      await api.delete(`/api/social/nudges/${base}/${encodeURIComponent(vars.id)}`);
    },
    onSuccess: (_data, vars) => {
      if (vars.kind === 'received') qc.setQueryData(['social', 'nudges'], []);
      void qc.invalidateQueries({
        queryKey: ['social', 'nudges', vars.kind === 'sent' ? 'sent' : 'history'],
      });
    },
    onError: () =>
      toast.error(i18n.t('friends.nudge.deleteFail', 'Could not delete. Please try again.'), {
        id: 'nudge-delete',
      }),
  });
}

/** What a nudge leaves: how many are left today and when the next may go. */
export interface NudgeStatus {
  left: number;
  nextAt: string | null;
}

export type NudgeFailure = 'wait' | 'limit' | 'unavailable' | 'error';

/** Sends a nudge to a friend, with an optional short message. */
export function useSendNudge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { friendUid: string; message: string }): Promise<NudgeStatus> => {
      const { data } = await api.post<{ ok: boolean; left: number; nextAt: string }>(
        `/api/social/nudge/${encodeURIComponent(vars.friendUid)}`,
        { ...(vars.message.trim() ? { message: vars.message.trim() } : {}) }
      );
      return { left: data.left, nextAt: data.nextAt };
    },
    onSuccess: (status, vars) => {
      // The friend's card waits at once (no round trip), then the server's word replaces it.
      qc.setQueriesData<SocialSummary>({ queryKey: ['social', 'summary'] }, (old) =>
        old
          ? {
              ...old,
              circle: old.circle.map((f) =>
                f.uid === vars.friendUid
                  ? { ...f, nudgeLeft: status.left, nudgeNextAt: status.nextAt ?? undefined }
                  : f
              ),
            }
          : old
      );
      void qc.invalidateQueries({ queryKey: ['social', 'summary'] });
    },
  });
}

/** What went wrong with a nudge, from the server's answer: a short wait, the day's limit, or no. */
export function nudgeFailure(err: unknown): { failure: NudgeFailure; status: NudgeStatus | null } {
  const data = (
    err as { response?: { data?: { reason?: string; left?: number; nextAt?: string | null } } }
  )?.response?.data;
  const status =
    typeof data?.left === 'number' ? { left: data.left, nextAt: data.nextAt ?? null } : null;
  const failure: NudgeFailure =
    data?.reason === 'cooldown'
      ? 'wait'
      : data?.reason === 'limit'
        ? 'limit'
        : data?.reason === 'unavailable'
          ? 'unavailable'
          : 'error';
  return { failure, status };
}

/** The most nudges one friend can get in a day (the server decides; this only words the text). */
export const NUDGE_MAX_PER_FRIEND = 7;
