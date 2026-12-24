import { useMutation } from '@tanstack/react-query';
import api from '../lib/api.js';
import { searchHeader } from '../utils/adminSearch.js';

const ADDRESS = {
  donations: '/api/admin/sadaqah/export',
  costs: '/api/admin/sadaqah/expenses/export',
  'audit-log': '/api/admin/audit-log/export',
};
export type AdminExportKind = keyof typeof ADDRESS;

interface AdminExport {
  csv: string;
  rows: number;
  /** There are more; the file has only the newest. */
  cut: boolean;
}

/** A CSV file, made and recorded by the server. Servant only, with a recent password. */
export function useAdminExport(what: AdminExportKind) {
  return useMutation({
    mutationFn: async ({
      filters,
      search = '',
    }: {
      filters?: Record<string, string | undefined> | undefined;
      search?: string | undefined;
    }) => {
      const body = Object.fromEntries(Object.entries(filters ?? {}).filter(([, v]) => v));
      const res = await api.post<AdminExport>(ADDRESS[what], body, {
        headers: searchHeader(search),
      });
      return res.data;
    },
  });
}
