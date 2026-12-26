import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';

/** An email this admin cannot get at all is absent. */
export type AdminEmailChoices = Partial<Record<'digest' | 'newDonation' | 'opsAlerts', boolean>>;

const KEY = ['admin', 'email-choices'] as const;
const URL = '/api/admin/auth/email-choices';

export function useAdminEmailChoices() {
  return useQuery<AdminEmailChoices>({
    queryKey: KEY,
    queryFn: async () => (await api.get<{ choices: AdminEmailChoices }>(URL)).data.choices,
  });
}

export function useSetAdminEmailChoices() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Saved.' },
    mutationFn: async (change: AdminEmailChoices) =>
      (await api.patch<{ choices: AdminEmailChoices }>(URL, change)).data.choices,
    onSuccess: (choices) => queryClient.setQueryData(KEY, choices),
  });
}
