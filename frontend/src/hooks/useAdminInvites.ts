import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';
import type { AnsarDomain } from '../store/useAdminStore.js';

export interface AdminInvite {
  id: string;
  email: string;
  displayName: string | null;
  ansarDomain: AnsarDomain;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  expired: boolean;
}

const KEY = ['admin', 'accounts', 'invites'] as const;

/** Servant only: invitations nobody accepted yet. */
export function useAdminInvites() {
  return useQuery<AdminInvite[]>({
    queryKey: KEY,
    queryFn: async () =>
      (await api.get<{ invites: AdminInvite[] }>('/api/admin/accounts/invites')).data.invites,
    staleTime: 10_000,
  });
}

/** Also sends one again: the newest link is the only one that works. `link`
 *  comes back only when the email did not go out. */
export function useInviteAnsar() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { showsError: true },
    mutationFn: async (input: { email: string; displayName?: string; ansarDomain: AnsarDomain }) =>
      (
        await api.post<{ invite: AdminInvite; link: string | null }>(
          '/api/admin/accounts/invites',
          input
        )
      ).data,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCancelInvite() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Invitation cancelled.' },
    mutationFn: (id: string) => api.delete(`/api/admin/accounts/invites/${id}`),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

interface OpenedInvite {
  email: string;
  displayName: string | null;
  ansarDomain: AnsarDomain;
  /** This address already has a Bustandeen account with its own password. */
  hasLogin: boolean;
}

/** The invited person's side, without a sign-in: the token stands for it. */
export function useOpenedInvite(token: string) {
  return useQuery<OpenedInvite>({
    queryKey: ['admin-invite', token],
    queryFn: async () =>
      (await api.post<{ invite: OpenedInvite }>('/api/admin/auth/invite/open', { token })).data
        .invite,
    enabled: token !== '',
    staleTime: Infinity,
    retry: false,
  });
}

export function useAcceptInvite() {
  return useMutation({
    meta: { showsError: true },
    mutationFn: async (input: { token: string; displayName: string; password?: string }) =>
      (
        await api.post<{ email: string; firebase: 'created' | 'linked' | 'reclaimed' }>(
          '/api/admin/auth/invite/accept',
          input
        )
      ).data,
  });
}
