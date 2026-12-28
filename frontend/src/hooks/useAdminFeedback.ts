import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';
import { searchHeader } from '../utils/adminSearch.js';

type FeedbackKind = 'feedback' | 'contact';
export type FeedbackStatus = 'open' | 'replied' | 'archived';
/** A language and a calendar request come from a button, without a person. */
type FeedbackType = 'feedback' | 'contact' | 'language' | 'calendar';
export type FeedbackSort = 'newest' | 'oldest';

export interface AdminFeedbackMessage {
  _id: string;
  name: string;
  email: string;
  message: string;
  category: string[];
  kind: FeedbackKind;
  userId: string | null;
  /** Set when the sender's account was closed or deleted, and by whom. */
  accountDeletedBy?: 'user' | 'admin' | null;
  /** The language they used the site in. Not on messages from before v5.243.0. */
  lang?: 'en' | 'bn';
  status: FeedbackStatus;
  /** For the team only, never sent. */
  adminNote?: string | null;
  /** What was answered from the panel. Answers before v5.216.0 were not kept. */
  replies?: { body: string; sentAt: string; sentBy: string }[];
  repliedAt?: string | null;
  repliedBy?: string | null;
  createdAt: string;
}

interface FeedbackListResult {
  messages: AdminFeedbackMessage[];
  /** By message id: how many other open messages the same person sent. */
  moreOpen?: Record<string, number>;
  total: number;
  page: number;
  limit: number;
}

const KEY = ['admin', 'feedback'] as const;

/** What waits is read oldest first, so nobody is forgotten behind newer messages. */
export const defaultFeedbackSort = (status: FeedbackStatus | 'all'): FeedbackSort =>
  status === 'open' ? 'oldest' : 'newest';

export interface FeedbackQuery {
  status: FeedbackStatus | 'all';
  sort?: FeedbackSort;
  type?: FeedbackType | '';
  /** Words in the name, email, message, answers or note. */
  search?: string;
  /** One message, from a link in the audit log. */
  id?: string;
}

export function useAdminFeedback(
  { status, sort = defaultFeedbackSort(status), type = '', search = '', id = '' }: FeedbackQuery,
  page: number,
  limit: number
) {
  return useQuery<FeedbackListResult>({
    queryKey: [...KEY, 'list', status, type, search, id, page, limit, sort],
    queryFn: async () => {
      const res = await api.get<FeedbackListResult>('/api/admin/feedback', {
        params: {
          status: status === 'all' ? undefined : status,
          type: type || undefined,
          id: id || undefined,
          page,
          limit,
          sort,
        },
        headers: searchHeader(search),
      });
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}

/** The other open messages of the person who sent this one. */
export function useSameSender(id: string) {
  return useQuery({
    queryKey: [...KEY, 'same-sender', id],
    queryFn: async () => {
      const res = await api.get<{ messages: AdminFeedbackMessage[] }>(
        `/api/admin/feedback/${id}/same-sender`
      );
      return res.data.messages;
    },
    staleTime: 10_000,
  });
}

export function useReplyFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Reply sent.' },
    mutationFn: async ({ id, body, also }: { id: string; body: string; also: string[] }) => {
      const res = await api.post<{ message: AdminFeedbackMessage }>(
        `/api/admin/feedback/${id}/reply`,
        { body, also }
      );
      return res.data.message;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

/** The team's own note. Empty removes it. */
export function useFeedbackNote() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Note saved.' },
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      api.patch(`/api/admin/feedback/${id}/note`, { note }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useMarkRepliedExternal() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Marked as replied.' },
    mutationFn: async (id: string) => {
      const res = await api.patch<{ message: AdminFeedbackMessage }>(
        `/api/admin/feedback/${id}/mark-replied-external`
      );
      return res.data.message;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useArchiveFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Archived.' },
    mutationFn: async (id: string) => {
      const res = await api.patch<{ message: AdminFeedbackMessage }>(
        `/api/admin/feedback/${id}/archive`
      );
      return res.data.message;
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Message deleted.' },
    mutationFn: async (id: string) => {
      await api.delete(`/api/admin/feedback/${id}`);
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

// ---- Founder mailbox (Servant-only; istiak@bustandeen.com via IMAP sync) ----

interface MailboxSyncStatus {
  /** Master switch (server env MAILBOX_SYNC_ENABLED). Off = paused, no Zoho calls. */
  enabled: boolean;
  configured: boolean;
  lastSyncAt: string | null;
  lastError: string | null;
}

export interface AdminMailboxMessage {
  _id: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  text: string;
  receivedAt: string;
  status: FeedbackStatus;
  feedbackId: string | null;
  repliedAt?: string | null;
  repliedBy?: string | null;
}

interface MailboxListResult {
  messages: AdminMailboxMessage[];
  total: number;
  page: number;
  limit: number;
  sync: MailboxSyncStatus;
}

const MAILBOX_KEY = ['admin', 'mailbox'] as const;

export function useAdminMailbox(status: FeedbackStatus | 'all', enabled: boolean) {
  return useQuery<MailboxListResult>({
    queryKey: [...MAILBOX_KEY, 'list', status],
    queryFn: async () => {
      const res = await api.get<MailboxListResult>('/api/admin/feedback/mailbox', {
        params: { status: status === 'all' ? undefined : status, limit: 50 },
      });
      return res.data;
    },
    enabled,
    staleTime: 10_000,
  });
}

/** Pulls new mail from the real mailbox; refreshes the list when done. */
export function useSyncMailbox() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await api.post<{ ok: boolean; added: number; error?: string }>(
        '/api/admin/feedback/mailbox/sync'
      );
      return res.data;
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: MAILBOX_KEY }),
  });
}

const useMailboxAction = <V>(run: (v: V) => Promise<unknown>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: MAILBOX_KEY }),
  });
};

export const useReplyMailbox = () =>
  useMailboxAction(({ id, body }: { id: string; body: string }) =>
    api.post(`/api/admin/feedback/mailbox/${id}/reply`, { body })
  );
export const useMarkMailboxRepliedExternal = () =>
  useMailboxAction((id: string) =>
    api.patch(`/api/admin/feedback/mailbox/${id}/mark-replied-external`)
  );
export const useArchiveMailbox = () =>
  useMailboxAction((id: string) => api.patch(`/api/admin/feedback/mailbox/${id}/archive`));
export const useDeleteMailbox = () =>
  useMailboxAction((id: string) => api.delete(`/api/admin/feedback/mailbox/${id}`));
