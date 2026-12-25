import { z } from 'zod';
import { clientToday } from './clientDay.js';
import { AVATAR_IDS } from '../utils/avatars.js';

export const linkGoogleSchema = z.object({
  body: z.object({
    // Ignored when Firebase is configured: the server reads the real Google account from
    // Firebase (audit P2-4). Still accepted so an older open tab keeps working, and used
    // only by local development without Firebase credentials.
    googleEmail: z.string().email().optional(),
    googleUid: z.string().min(1).optional(),
  }),
});

// The backup file (POST /api/user/import). Only the envelope is checked here: it must be an
// object saying it is a Bustandeen backup of some version. Every section inside is read
// leniently by the importer (a damaged row is skipped, not fatal), and those rules stay there.
// Keys that are not named here are kept (loose object): the file has many sections.
export const importBackupSchema = z.object({
  body: z.looseObject({
    app: z.literal('ihsan'),
    version: z.number().int().min(1).max(1000),
  }),
});

export const unlinkGoogleSchema = z.object({
  body: z.object({
    providerUid: z.string().min(1),
  }),
});

export const setPrimaryEmailSchema = z.object({
  body: z.object({
    email: z.string().email(),
  }),
});

// photoUrl must be either:
//   (a) an https URL (≤ 2 KB) — the normal path after the Firebase Storage migration, or
//   (b) a base64 data URL with MIME image/jpeg|png|webp only, total ≤ 2 KB — tiny
//       legacy avatars; reject data:text/* and any non-image MIME outright (XSS risk).
//       New uploads must go through Firebase Storage; only the https URL comes here.
const PHOTO_SAFE_DATA_RE = /^data:image\/(jpeg|png|webp);base64,/;
const photoUrlSchema = z
  .string()
  .min(1)
  .refine(
    (val) => {
      if (val.startsWith('https://')) return val.length <= 2048;
      // Reject data:text/* and any non-image MIME (SVG, HTML, etc.) — they can
      // carry executable content and must never land in the User document.
      if (!PHOTO_SAFE_DATA_RE.test(val)) return false;
      return val.length <= 2048;
    },
    {
      message: 'photoUrl must be an https URL (≤2 KB) or a base64 image/jpeg|png|webp (≤2 KB).',
    }
  );

export const updateUserSchema = z.object({
  body: z.object({
    displayName: z.string().min(1).max(100).optional(),
    photoUrl: photoUrlSchema.optional(),
    // A preset avatar id, or null to drop it. Setting one clears photoUrl and
    // vice versa (see user.service updateUser).
    avatarId: z.enum(AVATAR_IDS).nullable().optional(),
    firstName: z.string().max(100).optional(),
    lastName: z.string().max(100).optional(),
    gender: z.enum(['male', 'female', 'other', 'prefer_not_say']).optional(),
    // null = cleared in Profile
    birthDate: z.string().date().nullable().optional(),
    occupation: z.string().max(100).optional(),
    bio: z.string().max(250).optional(),
    city: z.string().max(100).optional(),
    country: z.string().max(100).optional(),
    // null = Automatic: follow the country's moon-sighting record (T4.1)
    hijriOffset: z.number().int().min(-2).max(2).nullable().optional(),
    dayStartMode: z.enum(['fajr', 'midnight', 'maghrib']).optional(),
    // The prayer date now, sent with a mode change by apps that store prayers by it.
    prayerDatesFrom: clientToday.optional(),
    aiEnabled: z.boolean().optional(),
    emailUpdates: z.boolean().optional(),
    onboarded: z.literal(true).optional(),
  }),
});

// Cross-device preferences. Keys are checked against the whitelist in the
// service (unknown keys are dropped, not rejected, so an older server never
// breaks a newer client); this only bounds the shape and size.
export const putPrefsSchema = z.object({
  body: z.object({
    prefs: z
      .record(
        z.string().max(64),
        z.object({
          v: z.string().max(4000),
          t: z.number().int().nonnegative(),
        })
      )
      .refine((r) => Object.keys(r).length <= 64, 'Too many keys'),
  }),
});
