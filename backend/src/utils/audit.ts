import type { Request } from 'express';
import { logAdminAction } from '../services/adminAudit.service.js';

/**
 * Records what the signed-in admin just did. Every controller writes its
 * entry through this, so who did it (uid, email and role) is never left out.
 * Await it: see logAdminAction.
 */
export const audit = (
  req: Request,
  action: string,
  targetType: string,
  targetId: string,
  metadata?: Record<string, unknown>
): Promise<void> =>
  logAdminAction({
    actorEmail: req.admin!.email,
    actorUid: req.admin!.uid,
    actorRole: req.admin!.role,
    action,
    targetType,
    targetId,
    metadata,
  });

/** A date in an entry, as 2026-12-24. Some old accounts have no join date. */
export const isoDate = (date: Date | null | undefined): string | undefined =>
  date?.toISOString().slice(0, 10);
