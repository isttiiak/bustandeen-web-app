import { useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';

/** Ops health looks again every minute while it is open and in front. */
const REFRESH_MS = 60_000;

export interface SenderDiagnostics {
  configured: boolean;
  resolvedUser: string | null;
}

export interface OpsHealth {
  emailSenders: Record<'sadaqah' | 'ansar' | 'istiak', SenderDiagnostics>;
  senderCollisions: { resolvedUser: string; senders: string[] }[];
  recentEmailFailures: {
    sender: string;
    to: string;
    subject: string;
    error: string;
    createdAt: string;
  }[];
  mongoConnected: boolean;
  firebaseInitialized: boolean;
  /** Last run of every scheduled job (LT-1, NL2), and of the backup (NL6). */
  cronRuns?: CronRunSummary[];
}

export interface CronRunSummary {
  job: string;
  name: string;
  ok: boolean;
  detail: string;
  /** Null: it has never run. */
  ranAt: string | null;
  lastOkAt: string | null;
  /** Why it counts as late, in plain words; null when it is on time. */
  late: string | null;
}

export function useOpsHealth() {
  return useQuery<OpsHealth>({
    queryKey: ['admin', 'ops', 'health'],
    queryFn: async () => {
      const res = await api.get<{ ok: boolean } & OpsHealth>('/api/admin/ops/health');
      return res.data;
    },
    staleTime: 15_000,
    refetchInterval: REFRESH_MS,
  });
}

export interface RateLimitHitSummary {
  limiterName: string;
  path: string;
  count: number;
  lastHit: string;
}

export function useRateLimitHits() {
  return useQuery<RateLimitHitSummary[]>({
    queryKey: ['admin', 'ops', 'rate-limit-hits'],
    queryFn: async () => {
      const res = await api.get<{ hits: RateLimitHitSummary[] }>('/api/admin/ops/rate-limit-hits');
      return res.data.hits;
    },
    staleTime: 15_000,
    refetchInterval: REFRESH_MS,
  });
}

interface CollectionSize {
  name: string;
  documents: number;
  dataBytes: number;
  indexBytes: number;
  totalBytes: number;
}

export interface StorageUsage {
  collections: CollectionSize[];
  otherDatabases: { name: string; totalBytes: number }[];
  dataBytes: number;
  indexBytes: number;
  totalBytes: number;
  capBytes: number;
  usedRatio: number;
  warn: boolean;
}

export function useStorageUsage() {
  return useQuery<StorageUsage>({
    queryKey: ['admin', 'ops', 'storage'],
    queryFn: async () => {
      const res = await api.get<{ ok: boolean } & StorageUsage>('/api/admin/ops/storage');
      return res.data;
    },
    staleTime: 60_000,
    refetchInterval: REFRESH_MS,
  });
}

interface CspViolationSummary {
  directive: string;
  blocked: string;
  source: string;
  disposition: string;
  count: number;
  days: number;
  lastSeen: string;
}

export interface CspViolationReport {
  sinceDay: string;
  daily: { day: string; count: number }[];
  top: CspViolationSummary[];
}

/** Daily CSP report counts, origins only (audit T1.3b). */
export function useCspViolations() {
  return useQuery<CspViolationReport>({
    queryKey: ['admin', 'ops', 'csp-violations'],
    queryFn: async () => {
      const res = await api.get<{ ok: boolean } & CspViolationReport>(
        '/api/admin/ops/csp-violations'
      );
      return res.data;
    },
    staleTime: 60_000,
    refetchInterval: REFRESH_MS,
  });
}

interface ClientErrorSummary {
  kind: 'error' | 'rejection' | 'render';
  message: string;
  where: string;
  route: string;
  version: string;
  count: number;
  days: number;
  lastSeen: string;
}

export interface ClientErrorReport {
  sinceDay: string;
  daily: { day: string; count: number }[];
  top: ClientErrorSummary[];
}

/** Servant-only: errors the app hit in visitors' browsers (scrubbed counts). */
export function useClientErrors() {
  return useQuery<ClientErrorReport>({
    queryKey: ['admin', 'ops', 'client-errors'],
    queryFn: async () => {
      const res = await api.get<{ ok: boolean } & ClientErrorReport>(
        '/api/admin/ops/client-errors'
      );
      return res.data;
    },
    staleTime: 60_000,
    refetchInterval: REFRESH_MS,
  });
}

interface ServerErrorSummary {
  method: string;
  route: string;
  status: number;
  message: string;
  where: string;
  version: string;
  count: number;
  days: number;
  lastSeen: string;
}

export interface ServerErrorReport {
  sinceDay: string;
  daily: { day: string; count: number }[];
  top: ServerErrorSummary[];
  /** Answers that took longer than 3 seconds. */
  slow: Pick<ServerErrorSummary, 'method' | 'route' | 'count' | 'days' | 'lastSeen'>[];
}

/** Servant-only: failed and slow answers of our server (NL3, scrubbed counts). */
export function useServerErrors() {
  return useQuery<ServerErrorReport>({
    queryKey: ['admin', 'ops', 'server-errors'],
    queryFn: async () => {
      const res = await api.get<{ ok: boolean } & ServerErrorReport>(
        '/api/admin/ops/server-errors'
      );
      return res.data;
    },
    staleTime: 60_000,
    refetchInterval: REFRESH_MS,
  });
}
