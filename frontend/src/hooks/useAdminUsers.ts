import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';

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

export type UserListSort = 'newest' | 'inactive';
/** Server-side narrowing of the directory (adminUsers.service UserListShow). */
export type UserListShow = 'all' | 'disabled' | 'staff' | 'neverWelcomed';

/** Servant-only user directory — a simple paginated list with optional
 *  email/name search, not a full analytics view (see TODO-v3.md).
 *  `sort: 'inactive'` surfaces the least-recently-active users first
 *  (oldest `updatedAt`), server-side across the whole user base — not just
 *  a client-side filter on the current page. */
export function useAdminUserList(
  search: string,
  page: number,
  limit = 25,
  sort: UserListSort = 'newest',
  show: UserListShow = 'all'
) {
  return useQuery<AdminUserListResult>({
    queryKey: ['admin', 'users', 'list', search, page, limit, sort, show],
    queryFn: async () => {
      const res = await api.get<AdminUserListResult>('/api/admin/users', {
        params: { search: search || undefined, page, limit, sort, show },
      });
      return res.data;
    },
    staleTime: 15_000,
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

/** After an action on one account: its page, the directory and Home's numbers. */
function useRefreshUser() {
  const queryClient = useQueryClient();
  return (uid: string, deleted = false) => {
    void queryClient.invalidateQueries({
      queryKey: ['admin', 'users', 'detail', uid],
      // A deleted account's page is still open for a moment: do not ask for it.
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
  return useMutation({
    meta: { showsError: true },
    mutationFn: ({ uid, subject, body }: { uid: string; subject: string; body: string }) =>
      api.post(`/api/admin/users/${uid}/custom-email`, { subject, body }),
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
