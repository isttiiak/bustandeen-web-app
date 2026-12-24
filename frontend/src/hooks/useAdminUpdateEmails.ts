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

export function useUpdateEmailAudience() {
  return useQuery<UpdateEmailAudience>({
    queryKey: AUDIENCE_KEY,
    queryFn: async () =>
      (await api.get<UpdateEmailAudience>('/api/admin/update-emails/audience')).data,
    staleTime: 30_000,
  });
}

export function useUpdateEmailCampaigns() {
  return useQuery<UpdateEmailCampaignSummary[]>({
    queryKey: LIST_KEY,
    queryFn: async () =>
      (await api.get<{ campaigns: UpdateEmailCampaignSummary[] }>('/api/admin/update-emails')).data
        .campaigns,
    staleTime: 10_000,
  });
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

type CampaignResponse = { campaign: UpdateEmailCampaignSummary; busy?: boolean };

/** How long to wait when another tab or request is sending this campaign's
 *  next chunk (the server answers `busy` instead of sending it twice). */
const BUSY_WAIT_MS = 3000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The browser asks for each chunk, so closing the page stops the sending:
 *  have it ask first. Resume in the history picks up where it stopped. */
async function warnBeforeLeaving<T>(work: () => Promise<T>): Promise<T> {
  const warn = (e: BeforeUnloadEvent) => e.preventDefault();
  window.addEventListener('beforeunload', warn);
  try {
    return await work();
  } finally {
    window.removeEventListener('beforeunload', warn);
  }
}

/** Asks for the next chunk until nothing is pending, waiting while busy. */
async function sendRemaining(
  campaign: UpdateEmailCampaignSummary,
  onProgress?: (c: UpdateEmailCampaignSummary) => void
): Promise<UpdateEmailCampaignSummary> {
  while (campaign.pending > 0) {
    const data = (
      await api.post<CampaignResponse>(`/api/admin/update-emails/${campaign._id}/continue`)
    ).data;
    campaign = data.campaign;
    onProgress?.(campaign);
    if (data.busy) await wait(BUSY_WAIT_MS);
  }
  return campaign;
}

/** Creates the campaign (first chunk goes out with it), then keeps asking the
 * server for the next chunk until nothing is pending. Progress is reported so
 * the page can show "sent 40 of 130". */
export function useSendUpdateEmail(onProgress?: (c: UpdateEmailCampaignSummary) => void) {
  const qc = useQueryClient();
  return useMutation({
    meta: { showsError: true },
    mutationFn: (input: SendUpdateInput) =>
      warnBeforeLeaving(async () => {
        const { campaign } = (await api.post<CampaignResponse>('/api/admin/update-emails', input))
          .data;
        onProgress?.(campaign);
        return sendRemaining(campaign, onProgress);
      }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['admin', 'update-emails'] }),
  });
}

export function useRetryFailedUpdateEmail(onProgress?: (c: UpdateEmailCampaignSummary) => void) {
  const qc = useQueryClient();
  return useMutation({
    meta: { showsError: true },
    mutationFn: (id: string) =>
      warnBeforeLeaving(async () => {
        const { campaign } = (
          await api.post<CampaignResponse>(`/api/admin/update-emails/${id}/retry-failed`)
        ).data;
        return sendRemaining(campaign, onProgress);
      }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['admin', 'update-emails'] }),
  });
}

/** Finishes a campaign whose sending stopped (tab closed, connection lost):
 *  only the people still waiting get it. */
export function useResumeUpdateEmail(onProgress?: (c: UpdateEmailCampaignSummary) => void) {
  const qc = useQueryClient();
  return useMutation({
    meta: { showsError: true },
    mutationFn: (campaign: UpdateEmailCampaignSummary) =>
      warnBeforeLeaving(() => sendRemaining(campaign, onProgress)),
    onSettled: () => void qc.invalidateQueries({ queryKey: ['admin', 'update-emails'] }),
  });
}
