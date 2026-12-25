import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';

/** What an admin writes. Null: none; for the start, now. */
export interface BannerInput {
  title: string;
  body: string;
  titleBn: string | null;
  bodyBn: string | null;
  link: string | null;
  startsAt: string | null;
  expiresAt: string | null;
}

/** Banners from before v5.220.0 have only the text and perhaps an end. */
export interface AdminAnnouncement extends Partial<BannerInput> {
  _id: string;
  title: string;
  body: string;
  /** ISO code; none is everyone. */
  country?: string | null;
  active: boolean;
  createdBy: string;
  createdAt: string;
}

const KEY = ['admin', 'announcements'] as const;

export function useAdminAnnouncements() {
  return useQuery<AdminAnnouncement[]>({
    queryKey: KEY,
    queryFn: async () => {
      const res = await api.get<{ announcements: AdminAnnouncement[] }>('/api/admin/announcements');
      return res.data.announcements;
    },
    staleTime: 15_000,
  });
}

export function useCreateAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BannerInput & { country: string | null }) =>
      api.post('/api/admin/announcements', input),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

/** Corrects a banner that is on the site or waits for its start. */
export function useUpdateAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { success: 'Banner corrected.' },
    mutationFn: ({ id, ...change }: BannerInput & { id: string }) =>
      api.patch(`/api/admin/announcements/${id}`, change),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeactivateAnnouncement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.patch(`/api/admin/announcements/${id}/deactivate`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: KEY }),
  });
}
