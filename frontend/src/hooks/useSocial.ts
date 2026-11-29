import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import i18n from '../i18n.js';
import api from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { getUserTimezoneOffset } from '../utils/timezone.js';
import { prayersDue, salatToday } from '../utils/salatDay.js';
import { getTrackingDay } from '../utils/trackingDay.js';

export type Visibility = 'hidden' | 'streaks' | 'detail';
export type SecretArea = 'salat' | 'zikr' | 'quran' | 'fasting';
export interface PrivacySettings {
  visibility: Visibility;
  secret: Record<SecretArea, boolean>;
}

/**
 * One person in your circle. What is present depends on what they share
 * (T3.6): your own row is always 'detail'; a friend at 'streaks' carries only
 * the consistency fields; an area a friend keeps secret is absent entirely.
 */
export interface FriendStats {
  uid: string;
  displayName: string;
  photoUrl?: string;
  avatarId?: string;
  /** Full country name from the user's profile (e.g. "Bangladesh") */
  country?: string;
  isMe: boolean;
  visibility: 'detail' | 'streaks';
  // Consistency (both levels)
  zikrStreak?: number;
  zikrState?: 'active' | 'grace' | 'none' | 'paused';
  quranStreak?: number;
  /** Active days this Friday-to-Thursday week so far, including today */
  activeDays: number;
  weekDays: number;
  // Full detail only
  salatToday?: number;
  /** How many fard prayer windows have opened so far today (0–5) */
  prayersDue?: number;
  zikrToday?: number;
  zikrGoal?: number;
  zikrGoalMet?: boolean;
  fastsThisMonth?: number;
  fastedToday?: boolean;
  quranPagesToday?: number;
  quranGoal?: number;
  score?: number;
  /** Average daily Noor this Friday-to-Thursday week so far */
  weekScore?: number;
  /** Week-so-far totals behind the "This week" chips */
  week?: {
    salat?: number;
    zikr?: number;
    quran?: number;
    fasts?: number;
    activeDays: number;
    days: number;
  };
  /** The friend's usual daily Noor (average of recent active days); null while there is too little history */
  usualScore?: number | null;
  actsToday?: number;
  /** Present ONLY for the one friend who has opted in to share her cycle
   * status with you specifically — see Rayhanah's partner-sync setting. */
  onCycle?: boolean;
  /** Not on your own row: any friend in your circle may be nudged, once a day. */
  canNudge?: boolean;
  /** You already nudged this friend within the last day. */
  nudged?: boolean;
}

export interface SocialSummary {
  inviteCode: string;
  /** You first, then friends by longest streak. Never ranked. */
  circle: FriendStats[];
  /** Your own privacy choices */
  privacy: PrivacySettings;
  /** Count of incoming friend requests awaiting the viewer's accept/reject */
  pendingCount: number;
}

/** The viewer's days for the circle: the counter day for zikr and Quran, the prayer date for
 * prayers, fasts and Noor, and how many prayers have begun (audit M12). */
export function circleQuery(now: Date = new Date()) {
  const today = getTrackingDay(now);
  const salatDay = salatToday(now);
  const due = prayersDue(now);
  const params = `today=${today}&salatDay=${salatDay}${due === null ? '' : `&prayersDue=${due}`}`;
  return { today, salatDay, params };
}

export function useSocialSummary() {
  const user = useAuthStore((s) => s.user);
  const { today, salatDay, params } = circleQuery();
  return useQuery({
    queryKey: ['social', 'summary', today, salatDay],
    queryFn: async () => {
      const { data } = await api.get<SocialSummary & { ok: boolean }>(
        `/api/social/summary?${params}&timezoneOffset=${getUserTimezoneOffset()}`
      );
      return data;
    },
    enabled: !!user,
    staleTime: 2 * 60_000,
    // Entering the Friends page must always show the user's LATEST stats —
    // they may have just prayed/counted zikr elsewhere in the app. Cached
    // data still paints instantly; this refetches in the background.
    refetchOnMount: 'always',
  });
}

/**
 * The circle's All time tab (U3): all-time Noor by uid, for you and each
 * friend who shares full detail. Fetched only while the tab is open: it sums
 * a year of days per person.
 */
export function useCircleAllTime(enabled: boolean) {
  const user = useAuthStore((s) => s.user);
  const today = salatToday(); // Noor's day
  return useQuery({
    queryKey: ['social', 'alltime', today],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; allTime: Record<string, number> }>(
        `/api/social/alltime?today=${today}&timezoneOffset=${getUserTimezoneOffset()}`
      );
      return data.allTime;
    },
    enabled: !!user && enabled,
    staleTime: 5 * 60_000,
  });
}

/** A friend's nudge waiting for me: who, how many times, their note. */
export interface IncomingNudge {
  fromUid: string;
  displayName: string;
  photoUrl?: string;
  avatarId?: string;
  count: number;
  message: string;
  nudgedAt: string;
}

export const NUDGE_MESSAGE_MAX = 140;

/** Nudges I have not dismissed yet. Checked on open and when the app regains focus. */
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
    staleTime: 5 * 60_000,
  });
}

export function useDismissNudges() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (fromUids?: string[]) => {
      await api.post('/api/social/nudges/dismiss', fromUids?.length ? { fromUids } : {});
    },
    onSuccess: () => {
      qc.setQueryData(['social', 'nudges'], []);
      void qc.invalidateQueries({ queryKey: ['social', 'nudges', 'history'] });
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

/** Delete one nudge from my history, or the whole history when no id is given. */
export function useDeleteNudges() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id?: string) => {
      await api.delete(
        id ? `/api/social/nudges/history/${encodeURIComponent(id)}` : '/api/social/nudges/history'
      );
    },
    onSuccess: () => {
      qc.setQueryData(['social', 'nudges'], []);
      void qc.invalidateQueries({ queryKey: ['social', 'nudges', 'history'] });
    },
    onError: () =>
      toast.error(i18n.t('friends.nudge.deleteFail', 'Could not delete. Please try again.'), {
        id: 'nudge-delete',
      }),
  });
}

export type NudgeFailure = 'cooldown' | 'unavailable' | 'error';

/** Sends a nudge to a friend, with an optional short message. */
export function useSendNudge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vars: { friendUid: string; message: string }) => {
      await api.post(`/api/social/nudge/${encodeURIComponent(vars.friendUid)}`, {
        ...(vars.message.trim() ? { message: vars.message.trim() } : {}),
      });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['social', 'summary'] });
    },
  });
}

/** What went wrong with a nudge, from the server's answer. */
export function nudgeFailure(err: unknown): NudgeFailure {
  const reason = (err as { response?: { data?: { reason?: string } } })?.response?.data?.reason;
  return reason === 'cooldown' || reason === 'limit'
    ? 'cooldown'
    : reason === 'unavailable'
      ? 'unavailable'
      : 'error';
}

export function useConnectFriend() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (code: string) => {
      const { data } = await api.post<{
        ok: boolean;
        message: string;
        friendName?: string;
        pending?: boolean;
      }>('/api/social/connect', { code });
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['social'] });
    },
  });
}

export function useUnfriend() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (friendUid: string) => {
      await api.delete(`/api/social/friends/${friendUid}`);
      return friendUid;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['social'] });
    },
    onError: () =>
      toast.error(
        i18n.t('friends.toast.unfriendFail', 'Could not remove this friend. Please try again.'),
        { id: 'social-unfriend' }
      ),
  });
}

export interface FriendListItem {
  uid: string;
  displayName: string;
  photoUrl?: string;
  avatarId?: string;
  connectedSince: string | null;
}

/** Full friend list with join dates — for the "See friends" manage view. */
export function useFriendsList(enabled: boolean) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['social', 'friends'],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; friends: FriendListItem[] }>(
        '/api/social/friends'
      );
      return data.friends;
    },
    enabled: !!user && enabled,
    staleTime: 60_000,
  });
}

export interface PendingRequestItem {
  uid: string;
  displayName: string;
  photoUrl?: string;
  avatarId?: string;
}

/** Incoming friend requests awaiting accept/reject — people who opened my invite link. */
export function usePendingRequests(enabled: boolean) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['social', 'requests'],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; requests: PendingRequestItem[] }>(
        '/api/social/requests'
      );
      return data.requests;
    },
    enabled: !!user && enabled,
    staleTime: 30_000,
  });
}

export function useAcceptRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (requesterUid: string) => {
      const { data } = await api.post<{ ok: boolean; message: string; friendName?: string }>(
        `/api/social/requests/${requesterUid}/accept`
      );
      return data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['social'] }),
    onError: () =>
      toast.error(
        i18n.t('friends.toast.acceptFail', 'Could not accept the request. Please try again.'),
        { id: 'social-accept' }
      ),
  });
}

export function useRejectRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (requesterUid: string) => {
      await api.post(`/api/social/requests/${requesterUid}/reject`);
      return requesterUid;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['social', 'requests'] }),
    onError: () =>
      toast.error(
        i18n.t('friends.toast.rejectFail', 'Could not reject the request. Please try again.'),
        { id: 'social-reject' }
      ),
  });
}

/** Uids I've blocked — for the "Manage blocked" view. */
export function useBlockedList(enabled: boolean) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: ['social', 'blocked'],
    queryFn: async () => {
      const { data } = await api.get<{ ok: boolean; blocked: PendingRequestItem[] }>(
        '/api/social/blocked'
      );
      return data.blocked;
    },
    enabled: !!user && enabled,
    staleTime: 60_000,
  });
}

export function useBlockUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (targetUid: string) => {
      await api.post(`/api/social/block/${targetUid}`);
      return targetUid;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['social'] }),
    onError: () =>
      toast.error(
        i18n.t('friends.toast.blockFail', 'Could not block this user. Please try again.'),
        { id: 'social-block' }
      ),
  });
}

export function useUnblockUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (targetUid: string) => {
      await api.delete(`/api/social/block/${targetUid}`);
      return targetUid;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['social', 'blocked'] }),
    onError: () =>
      toast.error(
        i18n.t('friends.toast.unblockFail', 'Could not unblock this user. Please try again.'),
        { id: 'social-unblock' }
      ),
  });
}

/** What friends see of you, and which areas stay secret (T3.6). */
export function useSetPrivacy() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (update: {
      visibility?: Visibility;
      secret?: Partial<Record<SecretArea, boolean>>;
    }) => {
      const { data } = await api.patch<{ ok: boolean; privacy: PrivacySettings }>(
        '/api/social/privacy',
        update
      );
      return data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['social'] }),
    onError: () =>
      toast.error(
        i18n.t(
          'friends.toast.privacyFail',
          'Could not update your privacy setting. Please try again.'
        ),
        { id: 'social-privacy' }
      ),
  });
}
