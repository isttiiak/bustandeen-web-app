import { noteModeChange } from './prayerDateSwitch.service.js';
import PendingSignup from '../models/PendingSignup.js';
import admin from 'firebase-admin';
import { isFirebaseInitialized } from '../config/firebaseAdmin.js';
import User, { type AccountCloser, IUser, ILinkedProvider } from '../models/User.js';
import { isAvatarId, type AvatarId } from '../utils/avatars.js';
import ZikrDaily from '../models/ZikrDaily.js';
import ZikrGoal from '../models/ZikrGoal.js';
import ZikrStreak from '../models/ZikrStreak.js';
import SalatLog from '../models/SalatLog.js';
import SalatAutoMark from '../models/SalatAutoMark.js';
import SalatDebt from '../models/SalatDebt.js';
import SalatDebtEvent from '../models/SalatDebtEvent.js';
import KazaUnit from '../models/KazaUnit.js';
import FastingLog from '../models/FastingLog.js';
import AdhkarDay from '../models/AdhkarDay.js';
import FastingProfile from '../models/FastingProfile.js';
import QuranLog from '../models/QuranLog.js';
import QuranProfile from '../models/QuranProfile.js';
import HifzEntry from '../models/HifzEntry.js';
import HifzProfile from '../models/HifzProfile.js';
import HifzLog from '../models/HifzLog.js';
import CycleLog from '../models/CycleLog.js';
import CycleDay from '../models/CycleDay.js';
import CycleProfile from '../models/CycleProfile.js';
import SocialProfile from '../models/SocialProfile.js';
import { removeNudgesOf } from './nudgeStore.service.js';
import QuranReadingSession from '../models/QuranReadingSession.js';
import QuranNote from '../models/QuranNote.js';
import ZikrEvent from '../models/ZikrEvent.js';
import NaseehPlan from '../models/NaseehPlan.js';
import ClientOp from '../models/ClientOp.js';
import FeedbackMessage from '../models/FeedbackMessage.js';
import ZikrRequest from '../models/ZikrRequest.js';
import Donation from '../models/Donation.js';
import UpdateEmailCampaign from '../models/UpdateEmailCampaign.js';

/** Stands in for a deleted account on admin records that are kept
 * (ZikrRequest.userId is required, campaign recipients need a uid). */
export const DELETED_ACCOUNT_ID = 'deleted-account';
const DELETED_ACCOUNT_NAME = 'Deleted account';
/** What is left of a feedback message when its sender deletes their account. */
const anonymousFeedback = (by?: AccountCloser) => ({
  $set: {
    ...(by ? { accountDeletedBy: by } : {}),
    userId: null,
    name: DELETED_ACCOUNT_NAME,
    email: '',
    ipAddress: null,
    // The team's own words about the person, and answers that name them.
    adminNote: null,
    replies: [],
  },
});
/** Email addresses are matched whatever their capitals. */
const ANY_CASE = { locale: 'en', strength: 2 };

// Belt-and-braces: the Zod schema catches invalid photoUrls at the HTTP boundary;
// this helper protects direct service calls (backup restore, future callers).
// Rules mirror the Zod schema in validation/user.schemas.ts — keep in sync.
const PHOTO_SAFE_DATA_RE = /^data:image\/(jpeg|png|webp);base64,/;
function isValidPhotoUrl(url: string): boolean {
  if (url.startsWith('https://')) return url.length <= 2048;
  return PHOTO_SAFE_DATA_RE.test(url) && url.length <= 2048;
}

/** The User fields the browser is allowed to see. A whitelist, not a
 * blacklist: every field added to the schema stays server-only until it is
 * listed here. Readers: pages/Profile.tsx (DBUser), hooks/useUserProfile.ts,
 * Settings (export overview), App.tsx (auth/verify reconcile). Server-only
 * fields (admin email bookkeeping, disabled*, zikrTotals, ...)
 * must never be added. */
export interface ClientUser {
  uid: string;
  email: string;
  primaryEmail?: string;
  linkedProviders: ILinkedProvider[];
  displayName?: string;
  photoUrl?: string;
  avatarId?: AvatarId;
  firstName?: string;
  lastName?: string;
  occupation?: string;
  gender?: IUser['gender'];
  birthDate?: Date;
  bio?: string;
  city?: string;
  country?: string;
  hijriOffset: number;
  /** false = Automatic: the device applies its country's moon-sighting record */
  hijriManual: boolean;
  dayStartMode: IUser['dayStartMode'];
  aiEnabled: boolean;
  /** false = no update or re-engagement emails */
  emailUpdates: boolean;
  onboardingRequired: boolean;
  onboardedAt: Date | null;
  totalCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/** Whether the user chose their own Hijri offset (T4.1). Accounts from before
 * the flag existed count as manual only with a non-zero offset: 0 was the
 * default almost nobody picked, so those follow their country. */
function hijriIsManual(u: Pick<IUser, 'hijriOffset' | 'hijriOffsetSet'>): boolean {
  return u.hijriOffsetSet ?? (u.hijriOffset ?? 0) !== 0;
}

export function toClientUser(user: IUser): ClientUser {
  return {
    uid: user.uid,
    email: user.email,
    primaryEmail: user.primaryEmail,
    linkedProviders: (user.linkedProviders ?? []).map((p) => ({
      provider: p.provider,
      email: p.email,
      providerUid: p.providerUid,
    })),
    displayName: user.displayName,
    photoUrl: user.photoUrl,
    avatarId: user.avatarId,
    firstName: user.firstName,
    lastName: user.lastName,
    occupation: user.occupation,
    gender: user.gender,
    birthDate: user.birthDate,
    bio: user.bio,
    city: user.city,
    country: user.country,
    hijriOffset: user.hijriOffset,
    hijriManual: hijriIsManual(user),
    dayStartMode: user.dayStartMode,
    aiEnabled: user.aiEnabled,
    emailUpdates: !user.emailOptOutAt,
    onboardingRequired: user.onboardingRequired === true,
    onboardedAt: user.onboardedAt ?? null,
    totalCount: user.totalCount,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function getUserById(uid: string): Promise<IUser | null> {
  return User.findOne({ uid });
}

export interface UserUpdateFields {
  displayName?: string;
  photoUrl?: string;
  avatarId?: AvatarId | null;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_say';
  /** null removes it */
  birthDate?: Date | string | null;
  firstName?: string;
  lastName?: string;
  occupation?: string;
  bio?: string;
  city?: string;
  country?: string;
  /** A number = the user's own offset; null = Automatic (T4.1) */
  hijriOffset?: number | null;
  dayStartMode?: 'fajr' | 'midnight' | 'maghrib';
  prayerDatesFrom?: string;
  aiEnabled?: boolean;
  /** Update and re-engagement emails: false turns them off. */
  emailUpdates?: boolean;
  /** true = onboarding finished, skipped or dismissed. Only the first one is
   * recorded; it can't be un-set (the flow stays reachable from Settings). */
  onboarded?: true;
}

export async function linkGoogleProvider(
  uid: string,
  googleEmail: string,
  googleUid: string
): Promise<IUser | null> {
  // Prevent the same Google account being linked to two Bustandeen accounts
  const duplicate = await User.findOne({
    'linkedProviders.providerUid': googleUid,
    uid: { $ne: uid },
  });
  if (duplicate) {
    const err = Object.assign(
      new Error('This Google account is already linked to another Bustandeen account.'),
      { statusCode: 409 }
    );
    throw err;
  }

  const entry: ILinkedProvider = {
    provider: 'google.com',
    email: googleEmail,
    providerUid: googleUid,
  };
  return User.findOneAndUpdate(
    { uid },
    { $addToSet: { linkedProviders: entry } },
    { returnDocument: 'after' }
  );
}

export async function unlinkGoogleProvider(
  uid: string,
  providerUid: string
): Promise<IUser | null> {
  return User.findOneAndUpdate(
    { uid },
    { $pull: { linkedProviders: { providerUid } } },
    { returnDocument: 'after' }
  );
}

export async function setPrimaryEmail(uid: string, email: string): Promise<IUser | null> {
  return User.findOneAndUpdate(
    { uid },
    { $set: { primaryEmail: email } },
    { returnDocument: 'after' }
  );
}

/**
 * Deletes everything personal and unlinks what the admin side keeps (/privacy
 * "Your control"): feedback and zikr requests stay as anonymous messages,
 * donations stay as money records without the account link, broadcast
 * recipient lists lose the uid, name and email. RateLimitHit keeps the uid
 * until its 30-day TTL (abuse checks); AdminAuditLog keeps the bare uid as the
 * target of past admin actions and, when an admin deleted the account, its join
 * date and the admin's reason.
 */
export async function purgeAccountData(uid: string, by?: AccountCloser): Promise<void> {
  // The sign-in record goes LAST (audit P1-11). It used to be deleted in the same
  // parallel batch, so a failure elsewhere could leave the person's data behind
  // with no account to retry the deletion from. Everything below is safe to run
  // again, so a failed attempt is finished by deleting once more.
  const email = (await User.findOne({ uid }).select('email').lean())?.email;
  await Promise.all([
    // Personal data the user logged or that was derived from it.
    QuranReadingSession.deleteMany({ userId: uid }),
    QuranNote.deleteMany({ userId: uid }),
    ZikrEvent.deleteMany({ userId: uid }),
    NaseehPlan.deleteMany({ userId: uid }),
    ClientOp.deleteMany({ uid }),
    // Other people's friend lists, requests and blocks.
    SocialProfile.updateMany(
      {
        userId: { $ne: uid },
        $or: [
          { friends: uid },
          { pendingIncoming: uid },
          { pendingOutgoing: uid },
          { blocked: uid },
        ],
      },
      {
        $pull: { friends: uid, pendingIncoming: uid, pendingOutgoing: uid, blocked: uid },
        $unset: { [`friendSince.${uid}`]: '' },
      }
    ),
    // Admin records that are kept, unlinked from the person.
    FeedbackMessage.updateMany({ userId: uid }, anonymousFeedback(by)),
    // Sent before v5.243.0 (no account was saved) or while signed out: known only
    // by the address, whatever its capitals.
    ...(email
      ? [
          FeedbackMessage.updateMany({ userId: null, email }, anonymousFeedback(by)).collation(
            ANY_CASE
          ),
        ]
      : []),
    ZikrRequest.updateMany(
      { userId: uid },
      { $set: { userId: DELETED_ACCOUNT_ID }, $unset: { userEmail: '' } }
    ),
    // The record stays for accountability with what the donor typed on the form
    // (the /privacy page says so), unlinked from the account. The network
    // address was never typed on the form, so it goes.
    Donation.updateMany({ userId: uid }, { $set: { userId: null, ipAddress: null } })
      // a soft-deleted donation is still the donor's data
      .setOptions({ withDeleted: true } as never),
    // Someone who linked this account as their partner no longer points at it.
    CycleProfile.updateMany(
      { partnerUid: uid },
      { $set: { partnerSyncEnabled: false }, $unset: { partnerUid: '' } }
    ),
    // A sign-up for this email still waiting for its confirmation link.
    ...(email ? [PendingSignup.deleteMany({ email: { $in: [email, email.toLowerCase()] } })] : []),
    scrubCampaignRecipients(uid),

    ZikrDaily.deleteMany({ userId: uid }),
    ZikrGoal.deleteMany({ userId: uid }),
    ZikrStreak.deleteMany({ userId: uid }),
    SalatLog.deleteMany({ userId: uid }),
    SalatDebt.deleteMany({ userId: uid }),
    SalatAutoMark.deleteMany({ userId: uid }),
    SalatDebtEvent.deleteMany({ userId: uid }),
    KazaUnit.deleteMany({ userId: uid }),
    FastingLog.deleteMany({ userId: uid }),
    FastingProfile.deleteMany({ userId: uid }),
    AdhkarDay.deleteMany({ userId: uid }),
    QuranLog.deleteMany({ userId: uid }),
    QuranProfile.deleteMany({ userId: uid }),
    HifzEntry.deleteMany({ userId: uid }),
    HifzProfile.deleteMany({ userId: uid }),
    HifzLog.deleteMany({ userId: uid }),
    CycleLog.deleteMany({ userId: uid }),
    CycleDay.deleteMany({ userId: uid }),
    CycleProfile.deleteMany({ userId: uid }),
    SocialProfile.deleteMany({ userId: uid }),
    removeNudgesOf(uid),
  ]);
  await User.deleteOne({ uid });
}

/** Marks the messages of an account that closed, for the admins; null takes the mark off. */
export async function tagFeedbackOf(
  uid: string,
  email: string | undefined,
  by: AccountCloser | null
): Promise<void> {
  const tag = { $set: { accountDeletedBy: by } };
  await FeedbackMessage.updateMany({ userId: uid }, tag);
  if (email) await FeedbackMessage.updateMany({ userId: null, email }, tag).collation(ANY_CASE);
}

/** Removes the Firebase sign-in. */
export async function deleteLogin(uid: string): Promise<void> {
  // Skip in environments without Firebase Admin credentials (local dev without
  // a service account, DEV_AUTH_BYPASS): admin.auth() throws synchronously there
  // ("app/no-app").
  if (!isFirebaseInitialized()) return;
  try {
    await admin.auth().deleteUser(uid);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    // auth/user-not-found is fine: the Firebase user may already be gone
    if (code !== 'auth/user-not-found') throw err;
  }
}

/** A recipient still pending in a campaign that is mid-send is marked failed
 * first, so the chunked sender never mails the cleared address. */
async function scrubCampaignRecipients(uid: string): Promise<void> {
  await UpdateEmailCampaign.updateMany(
    { recipients: { $elemMatch: { uid, status: 'pending' } } },
    { $set: { 'recipients.$[r].status': 'failed', 'recipients.$[r].error': 'Account deleted' } },
    { arrayFilters: [{ 'r.uid': uid, 'r.status': 'pending' }] }
  );
  await UpdateEmailCampaign.updateMany(
    { 'recipients.uid': uid },
    {
      $set: {
        'recipients.$[r].uid': DELETED_ACCOUNT_ID,
        'recipients.$[r].email': '',
        'recipients.$[r].name': DELETED_ACCOUNT_NAME,
      },
    },
    { arrayFilters: [{ 'r.uid': uid }] }
  );
}

export async function updateUser(uid: string, fields: UserUpdateFields): Promise<IUser | null> {
  const updates: Partial<IUser> = {};
  if (fields.displayName !== undefined) updates.displayName = fields.displayName;
  if (fields.photoUrl !== undefined) {
    if (!isValidPhotoUrl(fields.photoUrl)) {
      const err = Object.assign(
        new Error('photoUrl must be an https URL (≤2 KB) or base64 image/jpeg|png|webp (≤2 KB).'),
        { statusCode: 400 }
      );
      throw err;
    }
    updates.photoUrl = fields.photoUrl;
  }
  // A photo and a preset avatar are mutually exclusive: choosing one clears
  // the other, so every client shows the same picture.
  const unset: Record<string, ''> = {};
  if (fields.avatarId !== undefined) {
    if (fields.avatarId === null) {
      unset.avatarId = '';
    } else if (isAvatarId(fields.avatarId)) {
      updates.avatarId = fields.avatarId;
      if (fields.photoUrl === undefined) unset.photoUrl = '';
    } else {
      throw Object.assign(new Error('Unknown avatarId.'), { statusCode: 400 });
    }
  } else if (fields.photoUrl !== undefined) {
    unset.avatarId = '';
  }
  if (fields.gender !== undefined) updates.gender = fields.gender;
  if (fields.birthDate === null) unset.birthDate = '';
  else if (fields.birthDate !== undefined) updates.birthDate = new Date(fields.birthDate);
  if (fields.firstName !== undefined) updates.firstName = fields.firstName;
  if (fields.lastName !== undefined) updates.lastName = fields.lastName;
  if (fields.occupation !== undefined) updates.occupation = fields.occupation;
  if (fields.bio !== undefined) updates.bio = fields.bio;
  if (fields.city !== undefined) updates.city = fields.city;
  if (fields.country !== undefined) updates.country = fields.country;
  if (fields.hijriOffset !== undefined) {
    (updates as Record<string, unknown>).hijriOffset = fields.hijriOffset ?? 0;
    (updates as Record<string, unknown>).hijriOffsetSet = fields.hijriOffset !== null;
  }
  if (fields.dayStartMode !== undefined) {
    (updates as Record<string, unknown>).dayStartMode = fields.dayStartMode;
    // Before the mode is replaced: the switch needs the mode being left.
    if (fields.prayerDatesFrom)
      await noteModeChange(uid, fields.dayStartMode, fields.prayerDatesFrom);
  }
  if (fields.aiEnabled !== undefined) updates.aiEnabled = fields.aiEnabled;
  if (fields.emailUpdates !== undefined)
    updates.emailOptOutAt = fields.emailUpdates ? null : new Date();
  if (fields.onboarded) {
    // Separate conditional write so a repeat call keeps the first timestamp.
    await User.updateOne({ uid, onboardedAt: null }, { $set: { onboardedAt: new Date() } });
  }

  return User.findOneAndUpdate(
    { uid },
    Object.keys(unset).length ? { $set: updates, $unset: unset } : updates,
    { returnDocument: 'after', runValidators: true }
  );
}
