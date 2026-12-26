import { useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';
import type { Banner } from '../utils/banners.js';

export async function fetchBanners(): Promise<Banner[]> {
  const res = await api.get<{ announcements?: Banner[] }>('/api/announcements/active');
  // React Query rejects undefined; a missing field means no banner.
  return res.data.announcements ?? [];
}

/** Public, no auth needed: every live banner, whoever it is for. */
export function useBanners() {
  return useQuery<Banner[]>({
    queryKey: ['announcement', 'live'],
    queryFn: fetchBanners,
    staleTime: 5 * 60_000,
  });
}
