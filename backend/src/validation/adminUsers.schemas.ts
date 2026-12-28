import { z } from 'zod';

/** The waits an admin may choose besides deleting at once. */
const ADMIN_WAIT_DAYS = [7, 15, 30] as const;

/** Firebase uids are at most 128 characters. */
const uidParams = z.object({ uid: z.string().trim().min(1).max(128) });

/** One email to one user: welcome, re-engagement or free-form. */
export const adminUserEmailSchema = z.object({
  params: uidParams,
  body: z.object({
    subject: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(10000),
  }),
});

/** Disabling or deleting someone: an optional internal note, kept in the audit log. */
export const adminUserReasonSchema = z.object({
  params: uidParams,
  body: z.object({ reason: z.string().trim().max(500).optional() }).optional(),
});

/** Deleting after a wait. The days have no default: an incomplete request does nothing. */
export const adminUserDeleteLaterSchema = z.object({
  params: uidParams,
  body: z.object({
    days: z.union(ADMIN_WAIT_DAYS.map((d) => z.literal(d))),
    reason: z.string().trim().max(500).optional(),
  }),
});

export const adminUserParamSchema = z.object({ params: uidParams });

/** Sends go out one at a time inside one serverless request (30 s limit), so
 *  a call sends a small batch and the caller repeats until none remain. */
export const WELCOME_BACKFILL_MAX = 20;

export const welcomeBackfillSchema = z.object({
  body: z
    .object({ limit: z.coerce.number().int().min(1).max(WELCOME_BACKFILL_MAX).optional() })
    .optional(),
});
