import { z } from 'zod';

export const createAdminAccountSchema = z.object({
  body: z
    .object({
      email: z.string().trim().email().max(200),
      password: z.string().min(8).max(200),
      displayName: z.string().trim().max(100).optional(),
      role: z.enum(['servant', 'ansar']),
      ansarDomain: z.enum(['sadaqah', 'general']).optional(),
    })
    .refine((data) => data.role !== 'ansar' || !!data.ansarDomain, {
      message: 'ansarDomain is required when role is ansar',
      path: ['ansarDomain'],
    }),
});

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
