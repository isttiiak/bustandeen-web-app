import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';
import { downloadBlob } from '../utils/pdfFile.js';
import type {
  DonationStatsResponse,
  OwnDonation,
  SadaqahConfigResponse,
  SubmitDonationRequest,
} from '../types/api.js';

export function useSadaqahStats() {
  return useQuery<DonationStatsResponse>({
    queryKey: ['sadaqah', 'stats'],
    queryFn: async () => {
      const res = await api.get<DonationStatsResponse>('/api/sadaqah/stats');
      return res.data;
    },
    staleTime: 60_000,
  });
}

export function useSadaqahConfig() {
  return useQuery<SadaqahConfigResponse>({
    queryKey: ['sadaqah', 'config'],
    queryFn: async () => {
      const res = await api.get<SadaqahConfigResponse>('/api/sadaqah/config');
      return res.data;
    },
    staleTime: 5 * 60_000,
  });
}

export interface ReceiptCheckResponse {
  ok: boolean;
  valid: boolean;
  receiptNo?: string;
  amount?: number;
  verifiedAt?: string;
}

/** Public check behind a receipt's QR code — needs no sign-in. */
export function useReceiptCheck(id: string | undefined, sig: string) {
  return useQuery<ReceiptCheckResponse>({
    queryKey: ['sadaqah', 'receipt-check', id, sig],
    enabled: !!id && !!sig,
    queryFn: async () => {
      const res = await api.get<ReceiptCheckResponse>(`/api/sadaqah/verify/${id}`, {
        params: { s: sig },
      });
      return res.data;
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useSubmitDonation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SubmitDonationRequest) => {
      const res = await api.post<{ savedToHistory?: boolean }>('/api/sadaqah/submit', payload);
      return { savedToHistory: res.data.savedToHistory === true };
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: MINE }),
  });
}

// Its own key root: persistPolicy.ts keeps it out of the on-device cache.
const MINE = ['sadaqah-mine'] as const;

/** The donations a signed-in donor chose to keep. */
export function useMySadaqah() {
  return useQuery({
    queryKey: MINE,
    queryFn: async () => {
      const res = await api.get<{ donations: OwnDonation[]; totalVerified: number }>(
        '/api/sadaqah/mine'
      );
      return res.data;
    },
    // A donation is verified by a person, at any moment: always look again.
    staleTime: 0,
  });
}

export function useDownloadMyReceipt() {
  return useMutation({
    mutationFn: async (d: OwnDonation) => {
      const res = await api.get<Blob>(`/api/sadaqah/mine/${d.id}/receipt`, {
        responseType: 'blob',
      });
      downloadBlob(res.data, `Bustandeen-Sadaqah-Receipt-${d.receiptNo}.pdf`);
    },
  });
}

/** Unlinks a donation from the account; the donation itself is not touched. */
export function useRemoveMySadaqah() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/sadaqah/mine/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: MINE }),
  });
}
