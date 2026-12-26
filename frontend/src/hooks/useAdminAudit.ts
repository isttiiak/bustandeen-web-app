import { keepPreviousData, useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';
import type { AUDIT_AREAS } from '../utils/adminAuditLabels.js';
import { searchHeader } from '../utils/adminSearch.js';

export interface AdminAuditLogEntry {
  _id: string;
  actorEmail: string;
  actorRole: 'servant' | 'ansar';
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

interface AdminAuditLogResult {
  entries: AdminAuditLogEntry[];
  total: number;
  page: number;
  limit: number;
}

/** The server's area filter (adminAudit.service AUDIT_AREAS); '' is all. */
type AuditArea = '' | keyof typeof AUDIT_AREAS;

export interface AuditLogQuery {
  /** Part of an admin's email address. */
  actor: string;
  area: AuditArea;
  action: string;
  from: string | undefined;
  before: string | undefined;
}

/** Servant-only trail of every mutating /api/admin/* action. */
export function useAdminAuditLog({ actor, ...filters }: AuditLogQuery, page: number, limit = 50) {
  return useQuery<AdminAuditLogResult>({
    queryKey: ['admin', 'audit-log', actor, filters, page, limit],
    queryFn: async () => {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
      const res = await api.get<AdminAuditLogResult>('/api/admin/audit-log', {
        params: { ...params, page, limit },
        headers: searchHeader(actor),
      });
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}
