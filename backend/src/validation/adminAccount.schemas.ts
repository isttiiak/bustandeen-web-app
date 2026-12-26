import { z } from 'zod';

const displayName = z.string().trim().min(1).max(100);
const inviteToken = z.string().regex(/^[\w-]{43}$/);

export const inviteAnsarSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email().max(200),
    displayName: z.string().trim().max(100).optional(),
    ansarDomain: z.enum(['sadaqah', 'general']),
  }),
});

export const adminInviteIdSchema = z.object({
  params: z.object({ id: z.string().regex(/^[a-f0-9]{64}$/) }),
});

export const openInviteSchema = z.object({ body: z.object({ token: inviteToken }) });

export const acceptInviteSchema = z.object({
  body: z.object({
    token: inviteToken,
    displayName,
    password: z.string().min(8).max(200).optional(),
  }),
});

export const renameAdminSchema = z.object({
  params: z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }),
  body: z.object({ displayName }),
});

export const renameSelfSchema = z.object({ body: z.object({ displayName }) });

export const setAdminAccountActiveSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    active: z.boolean(),
  }),
});

export const setAdminAccountDomainSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    ansarDomain: z.enum(['sadaqah', 'general']),
  }),
});

export const adminAccountIdSchema = z.object({
  params: z.object({ id: z.string().regex(/^[a-f0-9]{24}$/) }),
});

export const adminMfaPolicySchema = z.object({
  body: z.object({ mfaRequired: z.boolean() }),
});

/** A 6-digit authenticator code or a backup code (XXXXX-XXXXX). */
export const adminMfaCodeSchema = z.object({
  body: z.object({ code: z.string().trim().min(6).max(20) }),
});

/** "Forgot password?" on the admin sign-in page. */
export const adminForgotPasswordSchema = z.object({
  body: z.object({ email: z.string().trim().toLowerCase().email().max(200) }),
});

/** An admin's own emails about the panel. One change or several. */
export const adminEmailChoicesSchema = z.object({
  body: z
    .object({
      digest: z.boolean().optional(),
      newDonation: z.boolean().optional(),
      opsAlerts: z.boolean().optional(),
    })
    .refine((body) => Object.keys(body).length > 0, { message: 'Nothing to change' }),
});
