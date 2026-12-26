import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { signOut } from 'firebase/auth';
import { adminAuth } from '../adminFirebase.js';
import api from '../lib/api.js';
import { clearAdminMfaProof } from '../lib/adminMfa.js';
import { useAdminStore } from '../store/useAdminStore.js';

export interface OwnAdminAccount {
  displayName: string | null;
  createdAt: string;
  mfaEnabled: boolean;
  backupCodesLeft: number;
  /** The last 20 of 90 days, newest first. */
  signIns: { at: string; browser: string; system: string }[];
}

// Under ['admin', 'accounts'], so whatever changes an account refreshes it too.
const KEY = ['admin', 'accounts', 'me'] as const;

export function useOwnAdminAccount() {
  return useQuery<OwnAdminAccount>({
    queryKey: KEY,
    queryFn: async () =>
      (await api.get<{ account: OwnAdminAccount }>('/api/admin/auth/account')).data.account,
    staleTime: 10_000,
  });
}

export function useRenameSelf() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Name saved.' },
    mutationFn: async (displayName: string) =>
      (await api.patch<{ displayName: string }>('/api/admin/auth/account', { displayName })).data
        .displayName,
    onSuccess: (displayName) => {
      useAdminStore.setState({ displayName });
      void queryClient.invalidateQueries({ queryKey: ['admin', 'accounts'] });
    },
  });
}

/** Ends every sign-in to the panel, then this one here. */
export function useSignOutEverywhere() {
  return useMutation({
    mutationFn: async () => {
      await api.post('/api/admin/auth/sign-out-everywhere');
      await signOut(adminAuth);
    },
    onSuccess: () => {
      clearAdminMfaProof();
      useAdminStore.getState().setSignedOut();
    },
  });
}

/** New backup codes, or no authenticator any more. Both take a code. */
export function useOwnMfaChange(action: 'backup-codes' | 'remove') {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { showsError: true },
    mutationFn: async (code: string) =>
      (await api.post<{ backupCodes?: string[] }>(`/api/admin/auth/mfa/${action}`, { code })).data,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['admin', 'accounts'] }),
  });
}
