import { useMutation, useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';

/** Which email it is. 'founder': welcome, custom and composed ones. */
export interface EmailDraft {
  kind: 'update' | 'reengagement' | 'founder';
  subject: string;
  body: string;
}

interface EmailPreview {
  /** Null when this server cannot send email. */
  from: string | null;
  /** The admin's own address, where a test goes. */
  to: string;
  html: string;
}

const PATH = '/api/admin/email-preview';

/** The email as the server would send it, from the same code. */
export function useEmailPreview(draft: EmailDraft) {
  return useQuery<EmailPreview>({
    queryKey: ['admin', 'email-preview', draft],
    queryFn: async () => (await api.post<EmailPreview>(PATH, draft)).data,
    // The text may name a person: forgotten as soon as the preview is closed.
    gcTime: 0,
  });
}

export function useSendTestEmail() {
  return useMutation({
    meta: { showsError: true },
    mutationFn: async (draft: EmailDraft) =>
      (await api.post<{ to: string }>(`${PATH}/test`, draft)).data,
  });
}
