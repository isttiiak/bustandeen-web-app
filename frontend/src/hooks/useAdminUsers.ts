import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';
import { searchHeader } from '../utils/adminSearch.js';

interface AdminUserListItem {
  uid: string;
  email: string;
  displayName?: string;
  firstName?: string;
  lastName?: string;
  gender?: string;
  country?: string;
  city?: string;
  createdAt: string;
  /** Dedicated "real activity" timestamp — set on zikr increments and
   *  sign-in, never by admin actions (see User.lastActiveAt's comment in the
   *  backend model). Null for accounts with no recorded activity yet. */
  lastActiveAt?: string | null;
  welcomeEmailSentAt?: string | null;
  disabled: boolean;
  /** Set = closed, and deleted for good after this moment. */
  deleteAfter?: string | null;
  closedBy?: 'user' | 'admin' | null;
  /** Set when this uid is also a staff account (AdminAccount). Staff are
   *  listed but left out of the overview user counts. */
  admin: { role: 'servant' | 'ansar'; active: boolean } | null;
}

interface AdminUserListResult {
  users: AdminUserListItem[];
  total: number;
  page: number;
  limit: number;
}

/** What the server can narrow the directory by (adminUsers.service). An empty
 *  value is left out. */
interface UserListQuery {
  search: string;
  sort: string;
  show: string;
  gender: string;
  country: string;
  inactiveDays: string;
  /** Joined at or after / before these moments (ISO). */
  joinedFrom: string | undefined;
  joinedBefore: string | undefined;
}

/** Servant-only user directory, searched, filtered and sorted on the server
 *  across everyone, not only the page on screen. The old rows stay while the
 *  next ones load. */
export function useAdminUserList(list: UserListQuery, page: number, limit = 25) {
  const { search, ...filters } = list;
  const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
  return useQuery<AdminUserListResult>({
    queryKey: ['admin', 'users', 'list', search, params, page, limit],
    queryFn: async () => {
      const res = await api.get<AdminUserListResult>('/api/admin/users', {
        params: { ...params, page, limit },
        headers: searchHeader(search),
      });
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

/** The countries people have on their profile, for the filter. */
export function useAdminUserCountries() {
  return useQuery<string[]>({
    queryKey: ['admin', 'users', 'countries'],
    queryFn: async () =>
      (await api.get<{ countries: string[] }>('/api/admin/users/countries')).data.countries,
    staleTime: 10 * 60_000,
  });
}

export interface AdminUserDetail extends AdminUserListItem {
  totalCount: number;
  salatResetDate?: string;
  disabled: boolean;
  disabledAt?: string | null;
  disabledReason?: string | null;
  reengagementEmailSentAt?: string | null;
  reengagementEmailCount: number;
  /** Set when the person turned update and re-engagement emails off. */
  emailOptOutAt?: string | null;
}

/** Servant-only single-user profile summary — not a full data editor. */
export function useAdminUserDetail(uid: string) {
  return useQuery<AdminUserDetail>({
    queryKey: ['admin', 'users', 'detail', uid],
    queryFn: async () => {
      const res = await api.get<{ user: AdminUserDetail }>(`/api/admin/users/${uid}`);
      return res.data.user;
    },
    enabled: !!uid,
  });
}

/** One thing between a person and the team (backend adminTimeline.service). */
export interface UserEvent {
  kind: 'joined' | 'lastActive' | 'email' | 'feedback' | 'zikr' | 'donation' | 'admin';
  at: string;
  id?: string;
  email?: 'welcome' | 'reengagement' | 'custom' | 'update';
  action?: string;
  /** Null: the system, or before the audit log had it. */
  by?: string | null;
  title?: string;
  amount?: number;
  status?: string;
}

const timelineKey = (uid: string) => ['admin', 'users', 'timeline', uid];

/** Everything between one person and the team, newest first. */
export function useAdminUserTimeline(uid: string) {
  return useQuery<UserEvent[]>({
    queryKey: timelineKey(uid),
    queryFn: async () =>
      (await api.get<{ events: UserEvent[] }>(`/api/admin/users/${uid}/timeline`)).data.events,
  });
}

/** After an action on one account: its page, the directory and Home's numbers. */
function useRefreshUser() {
  const queryClient = useQueryClient();
  return (uid: string, deleted = false) => {
    void queryClient.invalidateQueries({
      queryKey: ['admin', 'users', 'detail', uid],
      // A deleted account's page is still open for a moment: do not ask for it.
      refetchType: deleted ? 'none' : 'active',
    });
    void queryClient.invalidateQueries({
      queryKey: timelineKey(uid),
      refetchType: deleted ? 'none' : 'active',
    });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'users', 'list'] });
    void queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });
  };
}

/** Draft-then-confirm, same pattern as the re-engagement email — welcome
 *  email is no longer auto-sent (see auth.controller.ts), so this is now the
 *  only way it goes out: the admin always sees and can edit the predefined
 *  text before anything sends. */
export function useWelcomeDraft() {
  return useMutation({
    mutationFn: async (uid: string) => {
      const res = await api.get<{ subject: string; body: string }>(
        `/api/admin/users/${uid}/welcome-draft`
      );
      return res.data;
    },
  });
}

export function useSendWelcomeEmail() {
  const refresh = useRefreshUser();
  return useMutation({
    meta: { showsError: true },
    mutationFn: ({ uid, subject, body }: { uid: string; subject: string; body: string }) =>
      api.post(`/api/admin/users/${uid}/welcome-send`, { subject, body }),
    onSuccess: (_data, { uid }) => refresh(uid),
  });
}

/** Fully free-form email to one user — no predefined draft endpoint, the
 *  admin writes subject and body from scratch. */
export function useSendCustomEmail() {
  const refresh = useRefreshUser();
  return useMutation({
    meta: { showsError: true },
    mutationFn: ({ uid, subject, body }: { uid: string; subject: string; body: string }) =>
      api.post(`/api/admin/users/${uid}/custom-email`, { subject, body }),
    onSuccess: (_data, { uid }) => refresh(uid),
  });
}

/** Single-UID only, explicit confirm required in the UI — no bulk variant. */
export function useDeleteUser() {
  const refresh = useRefreshUser();
  return useMutation({
    meta: { success: 'Account deleted.' },
    mutationFn: ({ uid, reason }: { uid: string; reason?: string }) =>
      api.delete(`/api/admin/users/${uid}`, { data: { reason } }),
    onSuccess: (_data, { uid }) => refresh(uid, true),
  });
}

/** Closes the account now and has it deleted after 7, 15 or 30 days. */
export function useDeleteUserLater() {
  const refresh = useRefreshUser();
  return useMutation({
    meta: { success: 'Account closed.' },
    mutationFn: ({ uid, days, reason }: { uid: string; days: number; reason?: string }) =>
      api.post(`/api/admin/users/${uid}/delete-later`, { days, reason }),
    onSuccess: (_data, { uid }) => refresh(uid),
  });
}

/** Takes back useDeleteUserLater. */
export function useKeepUser() {
  const refresh = useRefreshUser();
  return useMutation({
    meta: { success: 'Account kept.' },
    mutationFn: (uid: string) => api.post(`/api/admin/users/${uid}/keep`),
    onSuccess: (_data, uid) => refresh(uid),
  });
}

/** Draft-then-confirm, same pattern as the donation/zikr review emails — the
 *  admin always sees and can edit the text before anything sends. */
export function useReengagementDraft() {
  return useMutation({
    mutationFn: async (uid: string) => {
      const res = await api.get<{ subject: string; body: string }>(
        `/api/admin/users/${uid}/reengagement-draft`
      );
      return res.data;
    },
  });
}

export function useSendReengagementEmail() {
  const refresh = useRefreshUser();
  return useMutation({
    meta: { showsError: true },
    mutationFn: ({ uid, subject, body }: { uid: string; subject: string; body: string }) =>
      api.post(`/api/admin/users/${uid}/reengagement-send`, { subject, body }),
    onSuccess: (_data, { uid }) => refresh(uid),
  });
}

export function useDisableUser() {
  const refresh = useRefreshUser();
  return useMutation({
    mutationFn: ({ uid, reason }: { uid: string; reason?: string }) =>
      api.post(`/api/admin/users/${uid}/disable`, { reason }),
    onSuccess: (_data, { uid }) => refresh(uid),
  });
}

export function useEnableUser() {
  const refresh = useRefreshUser();
  return useMutation({
    mutationFn: (uid: string) => api.post(`/api/admin/users/${uid}/enable`),
    onSuccess: (_data, uid) => refresh(uid),
  });
}
