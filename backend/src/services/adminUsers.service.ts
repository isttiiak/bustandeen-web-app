import AdminAuditLog from '../models/AdminAuditLog.js';
import User, { IUser } from '../models/User.js';
import { sendWelcomeEmail } from './welcomeEmail.service.js';
import { welcomeEmail } from './welcomeEmail.templates.js';
import { deleteAccount } from './user.service.js';
import { WELCOME_BACKFILL_MAX } from '../validation/adminUsers.schemas.js';
import { sendMail, type SendMailOptions } from './email.service.js';
import {
  excludeAdminUids,
  getAdminTagsByUid,
  isActiveAdminUid,
  type AdminTag,
} from './adminAccount.service.js';
import { REENGAGEMENT_SUBJECT, reengagementDraft, toSimpleHtml } from './userEmail.templates.js';
import { withUnsubscribe } from './emailUpdates.service.js';
import { httpError } from '../utils/httpError.js';
import { escapeRegex } from '../utils/escapeRegex.js';

// Welcome email became fully manual/admin-triggered on this date (see
// auth.controller.ts — no more auto-send on first sign-in). The bulk
// backfill below predates that change and exists only to catch accounts
// created before welcomeEmailSentAt existed at all; without this cutoff,
// every new signup after the manual switch would also match "missing
// welcomeEmailSentAt" and get silently swept into a one-click generic send,
// defeating the whole point of reviewing/customizing each one.
const WELCOME_MANUAL_SINCE = new Date('2026-09-18T00:00:00.000Z');
const MISSING_WELCOME_FILTER = {
  welcomeEmailSentAt: { $exists: false },
  emailOptOutAt: null,
  // Genuinely old accounts predate `timestamps: true` too and may have no
  // createdAt at all — treat "missing createdAt" the same as "old enough".
  $or: [{ createdAt: { $exists: false } }, { createdAt: { $lt: WELCOME_MANUAL_SINCE } }],
};

const USER_LIST_FIELDS =
  'uid email displayName firstName lastName gender country city createdAt lastActiveAt welcomeEmailSentAt disabled';

export interface UserListResult {
  users: (Pick<
    IUser,
    | 'uid'
    | 'email'
    | 'displayName'
    | 'firstName'
    | 'lastName'
    | 'gender'
    | 'country'
    | 'city'
    | 'createdAt'
    | 'lastActiveAt'
    | 'welcomeEmailSentAt'
    | 'disabled'
  > & { admin: AdminTag | null })[];
  total: number;
  page: number;
  limit: number;
}

export type UserListSort = 'newest' | 'inactive';

/** Narrows the directory: blocked accounts, staff logins, or accounts that
 *  have never been sent the welcome email. */
export type UserListShow = 'all' | 'disabled' | 'staff' | 'neverWelcomed';

/** As on the profile: brother, sister, or neither answered. */
export type UserListGender = 'brother' | 'sister' | 'notSet';

export interface UserListFilter {
  /** Words in the email or a name, or one exact uid. */
  search?: string;
  show?: UserListShow;
  gender?: UserListGender;
  country?: string;
  /** Joined at or after this moment. */
  joinedFrom?: Date;
  /** Joined before this moment. */
  joinedBefore?: Date;
  /** Not seen for at least this many days. */
  inactiveDays?: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const SEARCH_FIELDS = ['email', 'displayName', 'firstName', 'lastName'];
const SEARCH_WORDS_MAX = 5;

/** Every word must be somewhere in the email or the names, in any order. */
const searchFilter = (search: string): Record<string, unknown> => ({
  $or: [
    { uid: { $eq: search } },
    {
      $and: search
        .split(/\s+/)
        .slice(0, SEARCH_WORDS_MAX)
        .map((word) => ({
          $or: SEARCH_FIELDS.map((f) => ({ [f]: { $regex: escapeRegex(word), $options: 'i' } })),
        })),
    },
  ],
});

const userListQuery = async (filter: UserListFilter): Promise<Record<string, unknown>> => {
  const { search, show, gender, country, joinedFrom, joinedBefore, inactiveDays } = filter;
  const and: Record<string, unknown>[] = [];
  if (search) and.push(searchFilter(search));
  if (show === 'disabled') and.push({ disabled: true });
  if (show === 'neverWelcomed') and.push({ welcomeEmailSentAt: null });
  if (show === 'staff') and.push({ uid: { $in: [...(await getAdminTagsByUid()).keys()] } });
  if (gender === 'brother') and.push({ gender: 'male' });
  if (gender === 'sister') and.push({ gender: 'female' });
  if (gender === 'notSet') and.push({ gender: { $nin: ['male', 'female'] } });
  if (country) and.push({ country: { $eq: country } });
  if (joinedFrom) and.push({ createdAt: { $gte: joinedFrom } });
  if (joinedBefore) and.push({ createdAt: { $lt: joinedBefore } });
  if (inactiveDays) {
    // Someone never seen since they joined counts from the day they joined,
    // as in the list's "Last active" column.
    const since = new Date(Date.now() - inactiveDays * DAY_MS);
    and.push({
      $or: [{ lastActiveAt: { $lte: since } }, { lastActiveAt: null, createdAt: { $lte: since } }],
    });
  }
  return and.length ? { $and: and } : {};
};

/**
 * Servant-only user directory: a paginated list with search and filters, not
 * a full analytics view. Never returns anything encrypted or otherwise
 * sensitive beyond what's already shown in this field list.
 */
export const listUsers = async (
  filter: UserListFilter,
  page: number,
  limit: number,
  sortBy: UserListSort = 'newest'
): Promise<UserListResult> => {
  const query = await userListQuery(filter);
  // 'inactive' sorts oldest-lastActiveAt-first — the least-recently-active
  // users surface at the top. Accounts with no lastActiveAt yet (never had a
  // real activity event since the field shipped) sort as missing/null, which
  // Mongo places first in ascending order — a reasonable default since
  // "never recorded" is at least as stale as any recorded date. _id settles
  // ties, so nobody is on two pages or on none.
  const sort: Record<string, 1 | -1> =
    sortBy === 'inactive' ? { lastActiveAt: 1, _id: 1 } : { createdAt: -1, _id: -1 };

  const [users, total, adminTags] = await Promise.all([
    User.find(query)
      .select(USER_LIST_FIELDS)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(query),
    getAdminTagsByUid(),
  ]);

  // Staff accounts stay listed (searchable) but carry an Admin badge.
  return {
    users: users.map((u) => ({ ...u.toJSON(), admin: adminTags.get(u.uid) ?? null })),
    total,
    page,
    limit,
  };
};

/** The countries people have on their profile, for the directory's filter. */
export const listUserCountries = async (): Promise<string[]> => {
  const countries = (await User.distinct('country')) as (string | null)[];
  return countries.filter((c): c is string => !!c).sort((a, b) => a.localeCompare(b));
};

export const countMissingWelcomeEmail = async (): Promise<number> =>
  User.countDocuments({ ...MISSING_WELCOME_FILTER, ...(await excludeAdminUids()) });

const USER_DETAIL_FIELDS =
  'uid email displayName firstName lastName gender country city createdAt lastActiveAt welcomeEmailSentAt reengagementEmailSentAt reengagementEmailCount emailOptOutAt totalCount salatResetDate disabled disabledAt disabledReason';

export type UserDetail = Pick<
  IUser,
  | 'uid'
  | 'email'
  | 'displayName'
  | 'firstName'
  | 'lastName'
  | 'gender'
  | 'country'
  | 'city'
  | 'createdAt'
  | 'lastActiveAt'
  | 'welcomeEmailSentAt'
  | 'reengagementEmailSentAt'
  | 'reengagementEmailCount'
  | 'emailOptOutAt'
  | 'totalCount'
  | 'salatResetDate'
  | 'disabled'
  | 'disabledAt'
  | 'disabledReason'
> & { admin: AdminTag | null };

/** Single-user profile summary for the Servant-only detail view — not a full
 * data editor (zikr counts, Rayhanah cycle data, etc. stay out of reach
 * without a much more deliberate privacy pass, per TODO-v3.md). Deliberately
 * excludes per-type zikr counts — that's the user's own worship data, not
 * something the admin needs to see beyond the lifetime total. */
export const getUserDetail = async (uid: string): Promise<UserDetail> => {
  const [user, adminTags] = await Promise.all([
    User.findOne({ uid }).select(USER_DETAIL_FIELDS),
    getAdminTagsByUid(),
  ]);
  if (!user) throw httpError(404, 'User not found');
  return { ...user.toJSON(), admin: adminTags.get(uid) ?? null };
};

const EMAIL_ACTIONS = {
  'user.resendWelcome': 'welcome',
  'user.reengagementEmail': 'reengagement',
  'user.customEmail': 'custom',
} as const;

export interface UserEmailEntry {
  kind: (typeof EMAIL_ACTIONS)[keyof typeof EMAIL_ACTIONS];
  sentAt: Date;
  /** Null: sent by the system, or before the audit log had it. */
  sentBy: string | null;
}

const EMAIL_HISTORY_MAX = 50;

/** The welcome, re-engagement and custom emails one person was sent, newest
 *  first, from the audit log. */
export const getUserEmails = async (uid: string): Promise<UserEmailEntry[]> => {
  const [user, log] = await Promise.all([
    User.findOne({ uid: { $eq: uid } }).select('welcomeEmailSentAt'),
    AdminAuditLog.find({ targetId: { $eq: uid }, action: { $in: Object.keys(EMAIL_ACTIONS) } })
      .sort({ createdAt: -1 })
      .limit(EMAIL_HISTORY_MAX)
      .lean(),
  ]);
  if (!user) throw httpError(404, 'User not found');
  const emails: UserEmailEntry[] = log.map((e) => ({
    kind: EMAIL_ACTIONS[e.action as keyof typeof EMAIL_ACTIONS],
    sentAt: e.createdAt,
    sentBy: e.actorEmail,
  }));
  // The batch for older accounts is one audit entry for everyone, and the
  // first welcome emails went out by themselves: only the stamp knows them.
  if (user.welcomeEmailSentAt && !emails.some((e) => e.kind === 'welcome')) {
    emails.push({ kind: 'welcome', sentAt: user.welcomeEmailSentAt, sentBy: null });
    emails.sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime());
  }
  return emails;
};

/** Drafts the (editable) welcome email for a specific user — welcome email is
 * no longer auto-sent on first sign-in (see auth.controller.ts); the admin
 * reviews/customizes it here first (e.g. calling out a user's country as a
 * "first international user" touch) then confirms with sendWelcomeEmailEdited.
 * Same draft-then-confirm shape as getReengagementDraft below. */
export const getWelcomeDraft = async (uid: string): Promise<{ subject: string; body: string }> => {
  const user = await User.findOne({ uid }).select('uid displayName firstName');
  if (!user) throw httpError(404, 'User not found');
  const name = user.displayName || user.firstName || undefined;
  const { subject, text } = welcomeEmail({ name });
  return { subject, body: text };
};

/** sendMail never throws and answers null when nothing went out. The admin
 *  pressed Send, so a failure must reach them, before anything is stamped or
 *  logged as sent. */
const sendOrThrow = async (opts: SendMailOptions): Promise<void> => {
  if (await sendMail(opts)) return;
  throw httpError(502, 'The email was not sent. Check System & ops health, then try again.');
};

export const sendWelcomeEmailEdited = async (
  uid: string,
  subject: string,
  body: string
): Promise<void> => {
  if (!subject?.trim() || !body?.trim()) throw httpError(400, 'Subject and body are required');
  const user = await User.findOne({ uid }).select('uid email');
  if (!user) throw httpError(404, 'User not found');
  if (!user.email) throw httpError(400, 'User has no email on file');
  await sendOrThrow({
    to: user.email,
    subject,
    text: body,
    html: toSimpleHtml(body),
    from: 'istiak',
  });
  await User.updateOne({ uid }, { $set: { welcomeEmailSentAt: new Date() } });
};

/** Fully free-form email to one user — subject and body are entirely
 * admin-written, no predefined draft. Deliberately doesn't touch
 * welcomeEmailSentAt/reengagementEmailSentAt/lastActiveAt: it's neither of
 * those flows, just a one-off message. */
export const sendCustomEmail = async (
  uid: string,
  subject: string,
  body: string
): Promise<void> => {
  if (!subject?.trim() || !body?.trim()) throw httpError(400, 'Subject and body are required');
  const user = await User.findOne({ uid }).select('uid email');
  if (!user) throw httpError(404, 'User not found');
  if (!user.email) throw httpError(400, 'User has no email on file');
  await sendOrThrow({
    to: user.email,
    subject,
    text: body,
    html: toSimpleHtml(body),
    from: 'istiak',
  });
};

const STAFF_ACCOUNT_MESSAGE =
  'This is an active admin login. Deactivate it under Accounts first, otherwise the admin loses access to the panel too.';

/** Refuses an action that would delete or block an active admin's login. */
const refuseActiveAdmin = async (uid: string): Promise<void> => {
  if (await isActiveAdminUid(uid)) throw httpError(409, STAFF_ACCOUNT_MESSAGE);
};

/** Servant-only — blocks sign-in without touching the account's data (see
 *  User.disabled, requireAuth, and /api/auth/verify). Reversible: use
 *  enableUser to restore access. */
export const disableUser = async (uid: string, reason: string | undefined): Promise<void> => {
  await refuseActiveAdmin(uid);
  const result = await User.updateOne(
    { uid },
    { $set: { disabled: true, disabledAt: new Date(), disabledReason: reason ?? null } }
  );
  if (result.matchedCount === 0) throw httpError(404, 'User not found');
};

export const enableUser = async (uid: string): Promise<void> => {
  const result = await User.updateOne(
    { uid },
    { $set: { disabled: false, disabledAt: null, disabledReason: null } }
  );
  if (result.matchedCount === 0) throw httpError(404, 'User not found');
};

/** `lastActiveAt` (falling back to `createdAt` for accounts with no recorded
 * activity yet) is the "last active" proxy — see User.lastActiveAt's comment
 * for why this is a dedicated field rather than Mongoose's `updatedAt`. */
const getDaysInactive = (lastActiveAt: Date | null | undefined, createdAt: Date): number =>
  Math.max(0, Math.floor((Date.now() - (lastActiveAt ?? createdAt).getTime()) / DAY_MS));

/** Servant-only — drafts a gentle re-engagement email personalized with the
 * user's name and how long they've been away. Never sent from here: the
 * admin reviews/edits the draft first, then calls sendReengagementEmail
 * with the (possibly edited) text, matching the same draft-then-confirm
 * pattern already used for donation/zikr review emails. */
export const getReengagementDraft = async (
  uid: string
): Promise<{ subject: string; body: string }> => {
  const user = await User.findOne({ uid }).select(
    'uid email displayName firstName lastActiveAt createdAt'
  );
  if (!user) throw httpError(404, 'User not found');
  const name = user.displayName || user.firstName || 'there';
  const daysInactive = getDaysInactive(user.lastActiveAt, user.createdAt);
  return { subject: REENGAGEMENT_SUBJECT, body: reengagementDraft({ name, daysInactive }) };
};

/** Records the send on reengagementEmailSentAt/-Count only — deliberately
 * never touches lastActiveAt, so sending one of these doesn't itself make
 * the user look "active" (that was the original bug when everything shared
 * `updatedAt`: an admin action masqueraded as user activity). */
export const sendReengagementEmail = async (
  uid: string,
  subject: string,
  body: string
): Promise<void> => {
  if (!subject?.trim() || !body?.trim()) throw httpError(400, 'Subject and body are required');
  const user = await User.findOne({ uid }).select('uid email emailOptOutAt');
  if (!user) throw httpError(404, 'User not found');
  if (!user.email) throw httpError(400, 'User has no email on file');
  if (user.emailOptOutAt) throw httpError(409, 'This person has turned these emails off.');
  await sendOrThrow({
    to: user.email,
    subject,
    ...withUnsubscribe(body, uid),
    from: 'ansar',
  });
  await User.updateOne(
    { uid },
    { $set: { reengagementEmailSentAt: new Date() }, $inc: { reengagementEmailCount: 1 } }
  );
};

/** Delegates to the same full cross-collection purge + Firebase deleteUser
 * that a user's own account-deletion flow already uses (user.service.ts) —
 * no separate deletion logic to keep in sync. Single-UID only, no bulk
 * variant, per TODO-v3.md's explicit note. */
export const deleteUserByAdmin = async (uid: string): Promise<{ joined: Date }> => {
  const user = await User.findOne({ uid }).select('uid createdAt');
  if (!user) throw httpError(404, 'User not found');
  await refuseActiveAdmin(uid);
  await deleteAccount(uid);
  return { joined: user.createdAt };
};

/**
 * One-time backfill for accounts created before the welcome-email feature
 * shipped — never run automatically (sending a batch of real emails is
 * something the admin should trigger deliberately, not something that
 * happens as a side effect of a deploy). Bounded per call so a very large
 * backlog doesn't risk a Vercel function timeout; call again to keep going.
 * Sequential (not Promise.all) — a burst of concurrent sends is more likely
 * to trip Zoho's own rate limiting than a bounded batch sent one at a time.
 */
export const sendWelcomeBackfill = async (
  limit = WELCOME_BACKFILL_MAX
): Promise<{ sent: number; failed: number; remaining: number }> => {
  const users = await User.find({ ...MISSING_WELCOME_FILTER, ...(await excludeAdminUids()) })
    .select('uid email displayName')
    .limit(limit);

  let sent = 0;
  let failed = 0;
  for (const u of users) {
    if (!u.email) continue;
    if (await sendWelcomeEmail(u.uid, u.email, u.displayName || undefined)) sent++;
    else failed++;
  }

  const remaining = await countMissingWelcomeEmail();
  return { sent, failed, remaining };
};
