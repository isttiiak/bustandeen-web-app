import AdminAuditLog from '../models/AdminAuditLog.js';
import type { AdminRole } from '../models/AdminAccount.js';
import { escapeRegex } from '../utils/escapeRegex.js';

/**
 * Awaited by every caller (never fire-and-forget — Vercel can freeze a
 * serverless function right after the response is sent, same reasoning as
 * `sendMail`), but a logging failure must never fail the underlying admin
 * action it's recording — the action itself already succeeded by the time
 * this runs.
 */
export const logAdminAction = async (params: {
  actorEmail: string;
  actorUid?: string;
  actorRole: AdminRole;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
  expiresAt?: Date;
}): Promise<void> => {
  try {
    await AdminAuditLog.create(params);
  } catch (err) {
    console.error('Failed to write admin audit log:', err);
  }
};

/**
 * Records that an admin opened a person's details, once per admin, person and
 * day (UTC): the page asks again whenever it is refreshed. Like the rest of
 * the log, a failure to write never fails the request.
 */
export const logUserView = async (
  actor: { email: string; uid: string; role: AdminRole },
  targetUid: string
): Promise<void> => {
  const now = new Date();
  const dayStart = new Date(now);
  dayStart.setUTCHours(0, 0, 0, 0);
  try {
    await AdminAuditLog.updateOne(
      {
        actorEmail: actor.email,
        action: 'user.view',
        targetId: targetUid,
        createdAt: { $gte: dayStart },
      },
      {
        $setOnInsert: {
          actorUid: actor.uid,
          actorRole: actor.role,
          targetType: 'User',
          createdAt: now,
        },
      },
      { upsert: true }
    );
  } catch (err) {
    console.error('Failed to record a user view:', err);
  }
};

export interface AuditLogListResult {
  entries: InstanceType<typeof AdminAuditLog>[];
  total: number;
  page: number;
  limit: number;
}

/** The audit log's area filter: which action prefixes each area covers. */
const AUDIT_AREAS = {
  sadaqah: ['donation', 'expense', 'quarterly', 'donor'],
  zikr: ['zikrRequest', 'library'],
  users: ['user'],
  accounts: ['account'],
  messages: ['feedback', 'mailbox', 'email', 'replyTemplate'],
  broadcast: ['announcement', 'moonSighting'],
  references: ['reference'],
} as const;

export type AuditArea = keyof typeof AUDIT_AREAS;

export const isAuditArea = (v: unknown): v is AuditArea =>
  typeof v === 'string' && Object.hasOwn(AUDIT_AREAS, v);

export interface AuditLogFilter {
  actorEmail?: string;
  area?: AuditArea;
  /** One exact action, e.g. "donation.verify". */
  action?: string;
  /** At or after this moment. */
  from?: Date;
  /** Before this moment. */
  before?: Date;
}

export const auditLogQuery = (filter: AuditLogFilter): Record<string, unknown> => {
  const query: Record<string, unknown> = {};
  // Part of the address is enough. Stored lower-case, as AdminAccount.email is.
  if (filter.actorEmail)
    query.actorEmail = { $regex: escapeRegex(filter.actorEmail.toLowerCase()) };
  // Built only from the fixed AUDIT_AREAS list, never from request text.
  if (filter.area) query.action = { $regex: `^(${AUDIT_AREAS[filter.area].join('|')})\\.` };
  if (filter.action) query.action = { $eq: filter.action };
  if (filter.from || filter.before) {
    query.createdAt = {
      ...(filter.from && { $gte: filter.from }),
      ...(filter.before && { $lt: filter.before }),
    };
  }
  return query;
};

export const listAuditLog = async (
  filter: AuditLogFilter,
  page: number,
  limit: number
): Promise<AuditLogListResult> => {
  const query = auditLogQuery(filter);
  const [entries, total] = await Promise.all([
    AdminAuditLog.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    AdminAuditLog.countDocuments(query),
  ]);
  return { entries, total, page, limit };
};
