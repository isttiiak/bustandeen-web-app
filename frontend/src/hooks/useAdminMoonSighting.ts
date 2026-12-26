import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';

/** A national month-start record as the admin sees it (T4.1). */
export interface AdminMoonSighting {
  _id: string;
  country: string;
  hijriYear: number;
  hijriMonth: number;
  startDate: string;
  note: string;
  sourceUrl?: string;
  active: boolean;
  createdBy: string;
  createdAt: string;
  deactivatedBy?: string;
  deactivatedAt?: string;
}

export interface NewMoonSighting {
  country: string;
  hijriYear: number;
  hijriMonth: number;
  startDate: string;
  note: string;
  sourceUrl?: string;
  /** The id of this month's active record, to change it in one step. */
  replaces?: string;
}

/** R11a: what the server did about rebuilding the prerendered pages. */
export interface MoonRebuild {
  ok: boolean;
  /** False when a request a moment ago already covers this change. */
  requested: boolean;
  detail: string;
}

interface SavedMoonSighting {
  record: AdminMoonSighting;
  rebuild?: MoonRebuild;
}

const KEY = ['admin', 'moon-sighting'] as const;

export function useAdminMoonSighting() {
  return useQuery<AdminMoonSighting[]>({
    queryKey: KEY,
    queryFn: async () => {
      const res = await api.get<{ records: AdminMoonSighting[] }>('/api/admin/moon-sighting');
      return res.data.records;
    },
    staleTime: 15_000,
  });
}

export function useCreateMoonSighting() {
  const queryClient = useQueryClient();
  return useMutation({
    meta: { showsError: true },
    mutationFn: async (input: NewMoonSighting) =>
      (await api.post<SavedMoonSighting>('/api/admin/moon-sighting', input)).data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      void queryClient.invalidateQueries({ queryKey: ['calendar', 'moon-sighting'] });
    },
  });
}

export function useDeactivateMoonSighting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      (await api.patch<SavedMoonSighting>(`/api/admin/moon-sighting/${id}/deactivate`)).data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      void queryClient.invalidateQueries({ queryKey: ['calendar', 'moon-sighting'] });
    },
  });
}
