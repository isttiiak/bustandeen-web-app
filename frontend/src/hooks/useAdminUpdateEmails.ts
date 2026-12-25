import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';

export type UpdateAudience = 'brother' | 'sister' | 'all' | 'custom';
export type NotSetMode = 'include' | 'skip' | 'selected';

export interface UpdateEmailAudience {
  brothers: number;
  sisters: number;
  notSet: number;
  notSetUsers: Array<{ uid: string; email: string; name: string }>;
  notSetListTruncated: boolean;
  /** Turned update emails off: never sent to, and in none of the counts above. */
  optedOut: number;
  trailer: string;
  /** The longest message that can be sent, closing lines included. */
  maxLength: number;
  sender: string;
}

export interface UpdateEmailCampaignSummary {
  _id: string;
  subject: string;
  audience: UpdateAudience;
  notSetMode?: NotSetMode;
  createdBy: string;
  createdAt: string;
  total: number;
  sent: number;
  failed: number;
  pending: number;
  /** Turned update emails off (or the account is gone) before their turn. */
  skipped: number;
  /** prepared: by an Ansar, waits for the Servant. cancelled: the people still
   *  waiting never get it. */
  state: 'prepared' | 'sending' | 'paused' | 'cancelled' | 'done';
  /** Why the server paused it by itself. */
  pausedReason: string | null;
  /** The server is sending it at this moment. */
  working: boolean;
}

export interface UpdateEmailRecipient {
  uid: string;
  email: string;
  name: string;
  group: 'male' | 'female' | 'unset' | 'custom';
  status: 'pending' | 'sent' | 'failed' | 'skipped';
  sentAt?: string;
  error?: string;
}

const AUDIENCE_KEY = ['admin', 'update-emails', 'audience'] as const;
const LIST_KEY = ['admin', 'update-emails', 'list'] as const;
const PROGRESS_MS = 3000;

export function useUpdateEmailAudience() {
  return useQuery<UpdateEmailAudience>({
    queryKey: AUDIENCE_KEY,
    queryFn: async () =>
      (await api.get<UpdateEmailAudience>('/api/admin/update-emails/audience')).data,
    staleTime: 30_000,
  });
}

/** The sent updates, looked at again every few seconds while one is sending.
 *  A run of the server ends after some minutes: when one that should be sent is
 *  not, this open page has it go on. Otherwise the daily job does. */
export function useUpdateEmailCampaigns() {
  const query = useQuery<UpdateEmailCampaignSummary[]>({
    queryKey: LIST_KEY,
    queryFn: async () =>
      (await api.get<{ campaigns: UpdateEmailCampaignSummary[] }>('/api/admin/update-emails')).data
        .campaigns,
    staleTime: 10_000,
    refetchInterval: ({ state }) =>
      state.data?.some((c) => c.state === 'sending') ? PROGRESS_MS : false,
  });
  const { data, dataUpdatedAt } = query;
  const { mutate: goOn, isPending } = useMutation({
    // The next look tells how it goes.
    meta: { showsError: true },
    mutationFn: (id: string) => api.post(`/api/admin/update-emails/${id}/continue`),
  });
  const idle = data?.find((c) => c.state === 'sending' && !c.working)?._id;
  useEffect(() => {
    if (idle && !isPending) goOn(idle);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each look at the list, not again when the request ends
  }, [idle, dataUpdatedAt]);
  return query;
}

export function useUpdateEmailCampaign(id: string | null) {
  return useQuery({
    queryKey: ['admin', 'update-emails', 'one', id],
    enabled: !!id,
    queryFn: async () =>
      (
        await api.get<{
          summary: UpdateEmailCampaignSummary;
          body: string;
          recipients: UpdateEmailRecipient[];
        }>(`/api/admin/update-emails/${id}`)
      ).data,
  });
}

export interface SendUpdateInput {
  subject: string;
  body: string;
  /** Group selection... */
  audience?: Exclude<UpdateAudience, 'custom'>;
  notSetMode?: NotSetMode;
  selectedUids?: string[];
  /** ...or custom addresses (used instead of any group). */
  customEmails?: string[];
}

type CampaignResponse = { campaign: UpdateEmailCampaignSummary };

/** Puts the server's answer in the list at once. */
function useCampaignMutation<Input>(send: (input: Input) => Promise<{ data: CampaignResponse }>) {
  const qc = useQueryClient();
  return useMutation({
    meta: { showsError: true },
    mutationFn: async (input: Input) => {
      const { campaign } = (await send(input)).data;
      // The server starts right after this answer.
      return { ...campaign, working: campaign.state === 'sending' };
    },
    onSuccess: async (campaign) => {
      // A look that began before this would bring the old state back.
      await qc.cancelQueries({ queryKey: LIST_KEY });
      qc.setQueryData<UpdateEmailCampaignSummary[]>(LIST_KEY, (list) =>
        list?.some((c) => c._id === campaign._id)
          ? list.map((c) => (c._id === campaign._id ? campaign : c))
          : [campaign, ...(list ?? [])]
      );
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: ['admin', 'update-emails'] }),
  });
}

/** The Servant's is sent, also when the page is closed; an Ansar's is saved. */
export const useSendUpdateEmail = () =>
  useCampaignMutation((input: SendUpdateInput) =>
    api.post<CampaignResponse>('/api/admin/update-emails', input)
  );

export type CampaignStep = 'send' | 'pause' | 'resume' | 'cancel' | 'retry-failed';

export const useUpdateEmailStep = (id: string) =>
  useCampaignMutation((step: CampaignStep) =>
    api.post<CampaignResponse>(`/api/admin/update-emails/${id}/${step}`)
  );
