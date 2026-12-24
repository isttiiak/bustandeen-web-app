import { keepPreviousData, useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';

interface AdminAuditLogEntry {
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
export type AuditArea =
  '' | 'sadaqah' | 'zikr' | 'users' | 'accounts' | 'messages' | 'broadcast' | 'references';

/** Servant-only trail of every mutating /api/admin/* action. */
export function useAdminAuditLog(actor: string, page: number, limit = 50, area: AuditArea = '') {
  return useQuery<AdminAuditLogResult>({
    queryKey: ['admin', 'audit-log', actor, area, page, limit],
    queryFn: async () => {
      const res = await api.get<AdminAuditLogResult>('/api/admin/audit-log', {
        params: { actor: actor.trim() || undefined, area: area || undefined, page, limit },
      });
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 10_000,
  });
}
