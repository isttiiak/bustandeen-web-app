import { useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';

/** How many accounts were deleted, and how many are closed and wait (accountDeletion.service). */
export interface DeletionNumbers {
  /** Newest first; a month with none is not listed. */
  months: { month: string; byUser: number; byAdmin: number }[];
  total: { byUser: number; byAdmin: number };
  waiting: { byUser: number; byAdmin: number };
}

export interface AdminOverviewStats {
  servant?: {
    totalVerifiedAmount: number;
    newUsersThisWeek: number;
    totalUsers: number;
    recentAuditLog: { actorEmail: string; action: string; createdAt: string }[];
    activity: {
      today: number;
      week: number;
      month: number;
      /** Newest first: [0] is the last 7 days. */
      signupsByWeek: number[];
      cameBack: { cohort: number; returned: number };
    };
    deletions: DeletionNumbers;
  };
}

export type AdminQueueKind = 'sadaqah' | 'zikr' | 'feedback';

interface AdminQueueItem {
  id: string;
  kind: AdminQueueKind;
  title: string;
  detail: string;
  createdAt: string;
}

interface AdminQueue {
  /** An area this admin cannot open is absent. */
  counts: Partial<Record<AdminQueueKind, number>>;
  /** The 10 oldest of each area, all together oldest first. */
  items: AdminQueueItem[];
  /** The month whose announced start is to be entered now (N14). */
  moon?: { hijriYear: number; hijriMonth: number; monthName: string };
}

export const ADMIN_QUEUE_KEY = ['admin', 'stats', 'queue'];

/** What waits for this admin: the menu's counts and the list on Home. Asked
 *  again every minute, and after every action (adminQueryClient.ts). */
export function useAdminQueue() {
  return useQuery<AdminQueue>({
    queryKey: ADMIN_QUEUE_KEY,
    queryFn: async () => {
      const res = await api.get<{ ok: boolean } & AdminQueue>('/api/admin/stats/queue');
      return res.data;
    },
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
}

/** The Servant's numbers. An Ansar has none. */
export function useAdminStats(enabled: boolean) {
  return useQuery<AdminOverviewStats>({
    queryKey: ['admin', 'stats', 'overview'],
    queryFn: async () => {
      const res = await api.get<{ ok: boolean } & AdminOverviewStats>('/api/admin/stats/overview');
      return res.data;
    },
    enabled,
    staleTime: 15_000,
    refetchInterval: 60_000,
  });
}

export interface DailyActivityPoint {
  day: string;
  /** People who opened the app; null before counting started. */
  active: number | null;
  salat: number;
  zikr: number;
  quran: number;
  fasting: number;
}

export interface DailyActivitySeries {
  days: DailyActivityPoint[];
  activeSince: string | null;
}

/** Servant only: day-by-day counts for the last 90 days (T4.6). */
export function useDailyActivity(enabled: boolean) {
  return useQuery<DailyActivitySeries>({
    queryKey: ['admin', 'stats', 'daily'],
    queryFn: async () => {
      const res = await api.get<{ ok: boolean } & DailyActivitySeries>('/api/admin/stats/daily');
      return res.data;
    },
    enabled,
    staleTime: 5 * 60_000,
  });
}
