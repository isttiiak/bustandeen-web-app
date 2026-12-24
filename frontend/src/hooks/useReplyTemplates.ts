import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';

/** A saved answer. {{name}} becomes the person's name (utils/replyTemplate). */
export interface ReplyTemplate {
  _id: string;
  title: string;
  en: string;
  bn: string;
}

const KEY = ['admin', 'reply-templates'] as const;
const PATH = '/api/admin/reply-templates';

export function useReplyTemplates() {
  return useQuery<ReplyTemplate[]>({
    queryKey: KEY,
    queryFn: async () =>
      (await api.get<{ templates?: ReplyTemplate[] }>(PATH)).data.templates ?? [],
    staleTime: 60_000,
  });
}

/** Without an _id it is a new one. */
export function useSaveReplyTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Saved reply kept.' },
    mutationFn: ({ _id, ...template }: Omit<ReplyTemplate, '_id'> & { _id?: string }) =>
      _id ? api.put(`${PATH}/${_id}`, template) : api.post(PATH, template),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteReplyTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Saved reply deleted.' },
    mutationFn: (id: string) => api.delete(`${PATH}/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
