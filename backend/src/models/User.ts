import mongoose, { Document, Schema } from 'mongoose';
import { AVATAR_IDS, type AvatarId } from '../utils/avatars.js';

export interface IZikrTypeItem {
  _id: mongoose.Types.ObjectId;
  name: string;
  createdAt: Date;
}

export interface ILinkedProvider {
  provider: string; // 'google.com'
  email: string;
  providerUid: string; // Google's sub-UID
}

/** Who asked for an account to be deleted. */
export type AccountCloser = 'user' | 'admin';

interface ISalatResetEntry {
  date: string; // YYYY-MM-DD — first day of the new phase
  note: string;
  resetAt: Date;
  /** Made by "Reset all stats" (Settings), not this area's own reset. */
  all?: boolean;
}

/** One "fresh start" of a stats area (U7). Nothing is deleted: totals,
 * streaks and averages count from `date`; `prev*` hold what the reset set
 * aside so Undo can put it back. */
export interface IStatsResetEntry {
  date: string; // YYYY-MM-DD tracking day the new count starts
  note: string;
  resetAt: Date;
  /** zikr: the ZikrStreak fields before the reset */
  prevStreak?: Record<string, unknown> | null;
  /** quran: surahCounts at the reset (top surahs count above it) */
  surahBaseline?: Record<string, number> | null;
  /** Made by "Reset all stats" (Settings), not this area's own reset. */
  all?: boolean;
  /** kaza: prayers owed in total just before the debt was set to 0 */
  owedBefore?: number;
}

interface IStatsResets {
  zikr?: IStatsResetEntry[];
  fasting?: IStatsResetEntry[];
  quran?: IStatsResetEntry[];
  /** Kaza debt resets (a log only: the debt itself lives in SalatDebt). */
  kaza?: IStatsResetEntry[];
}

export interface IUser extends Document {
  uid: string;
  email: string;
  primaryEmail?: string;
  linkedProviders?: ILinkedProvider[];
  displayName?: string;
  photoUrl?: string;
  /** Preset avatar (utils/avatars.ts); mutually exclusive with photoUrl. */
  avatarId?: AvatarId;
  firstName?: string;
  lastName?: string;
  occupation?: string;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_say';
  birthDate?: Date;
  bio?: string;
  city?: string;
  country?: string;
  hijriOffset: number;
  /** true = the user picked hijriOffset themselves (it wins over their
   * country's moon-sighting record); false = Automatic. Absent on accounts
   * from before T4.1: read via hijriIsManual() (a non-zero offset was chosen). */
  hijriOffsetSet?: boolean;
  /** How the user's counter day begins for zikr/quran/adhkar/hifz (see
   * frontend/src/utils/dayModel.ts) — mirrored to localStorage for the
   * offline-first client calc. Prayers and fasts do not follow it. */
  dayStartMode: 'fajr' | 'midnight' | 'maghrib';
  /** The prayer date from which someone of the old Maghrib mode stores prayers by prayer
   * date; null = chose that mode later, so no old rows; absent = not known yet
   * (services/prayerDateSwitch.service.ts). Never sent to clients. */
  prayerDatesFrom?: string | null;
  /** Retired with Naseeh (2026-11-28): always false after migration 003. Kept only so old
   * clients and old backup files that still send it keep validating. */
  aiEnabled: boolean;
  /** Cross-device app preferences (see services/userPrefs.service.ts). Keyed by
   * the whitelisted localStorage key; each entry carries the raw string value
   * and the client-side timestamp of the change, so the newest edit wins per
   * key. `select: false` — never leaks through /me or the admin views. */
  prefs?: Record<string, { v: string; t: number }>;
  /** Set once the one-time welcome email has been attempted for this account
   * (auth.controller.ts, on the very first /api/auth/verify). Unset on every
   * account that existed before that feature shipped — used to find
   * candidates for the admin's one-time backfill send (adminUsers.service.ts),
   * not to guarantee delivery (email.service.ts never throws either way). */
  welcomeEmailSentAt?: Date | null;
  /** Dedicated "real activity" signal, decoupled from Mongoose's generic
   * `updatedAt` — set only by genuine usage (zikr increments, zikr.service.ts;
   * sign-in, auth.controller.ts), never by admin writes (disable/enable,
   * welcome/re-engagement email sends). `updatedAt` used to double as this
   * proxy, but admin actions bumping it made "days inactive" reset falsely
   * (see adminUsers.service.ts's getDaysInactive). Null for accounts that
   * existed before this field shipped, until their next real activity. */
  lastActiveAt?: Date | null;
  /** Bangladesh day of the last counted activity (T4.6 daily counts only). */
  activeDay?: string | null;
  /** Set every time an admin sends a re-engagement email (adminUsers.service.ts)
   * — never implies the user actually came back, only that one was sent.
   * Paired with reengagementEmailCount so the admin can see "already emailed
   * 2 times, most recently 4 days ago" instead of re-drafting blind. */
  reengagementEmailSentAt?: Date | null;
  reengagementEmailCount: number;
  /** When the person turned update and re-engagement emails off (Settings, the
   * email's own link, or their mail app); null or absent = they get them.
   * Service emails (receipts, replies, sign-in) never look at this. */
  emailOptOutAt?: Date | null;
  /** Servant-only abuse control (adminUsers.service.ts) — blocks sign-in at
   * both requireAuth (every other authenticated route) and /api/auth/verify
   * itself. Never a substitute for account deletion: the account and its
   * data stay intact, just inaccessible, so it's reversible. */
  disabled: boolean;
  disabledAt?: Date | null;
  disabledReason?: string | null;
  /** Set = closed, and deleted for good after this moment (accountDeletion.service.ts).
   * Until then it cannot be used, friends do not see it and it gets no update emails. */
  deleteAfter?: Date | null;
  closedAt?: Date | null;
  closedBy?: AccountCloser | null;
  /** First-run onboarding (audit T3.3). Set to true only on accounts created
   * after onboarding shipped (auth.controller.ts $setOnInsert), so those get
   * the full-screen flow; older accounts leave it unset and are offered a
   * Home card instead. */
  onboardingRequired?: boolean;
  /** When the user finished, skipped or dismissed onboarding (first time
   * only, see user.service.ts updateUser). Null until then. */
  onboardedAt?: Date | null;
  salatResetDate?: string;
  salatResetHistory: ISalatResetEntry[];
  /** Fresh starts for zikr / fasting / quran (salat keeps salatReset*). */
  statsResets?: IStatsResets;
  totalCount: number;
  zikrTotals: Map<string, number>;
  zikrTypes: mongoose.Types.DocumentArray<IZikrTypeItem & Document>;
  createdAt: Date;
  updatedAt: Date;
}

const statsResetEntrySchema = new Schema(
  {
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    note: { type: String, default: '', maxlength: 200 },
    resetAt: { type: Date, default: Date.now },
    prevStreak: { type: Schema.Types.Mixed, default: undefined },
    surahBaseline: { type: Schema.Types.Mixed, default: undefined },
    all: { type: Boolean, default: undefined },
    owedBefore: { type: Number, default: undefined, min: 0 },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    uid: { type: String, required: true, unique: true },
    email: { type: String, required: true },
    primaryEmail: { type: String },
    linkedProviders: {
      type: [
        {
          provider: { type: String, required: true },
          email: { type: String, required: true },
          providerUid: { type: String, required: true },
        },
      ],
      default: [],
    },
    displayName: { type: String },
    photoUrl: { type: String },
    avatarId: { type: String, enum: AVATAR_IDS },
    firstName: { type: String },
    lastName: { type: String },
    occupation: { type: String },
    bio: { type: String, maxlength: 250 },
    city: { type: String },
    country: { type: String },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_say'],
      default: undefined,
    },
    birthDate: { type: Date },
    hijriOffset: { type: Number, default: 0, min: -2, max: 2 },
    hijriOffsetSet: { type: Boolean },
    dayStartMode: {
      type: String,
      enum: ['fajr', 'midnight', 'maghrib'],
      default: 'fajr',
    },
    prayerDatesFrom: { type: String, default: undefined },
    aiEnabled: { type: Boolean, default: false },
    prefs: { type: Schema.Types.Mixed, default: {}, select: false },
    welcomeEmailSentAt: { type: Date, default: null },
    lastActiveAt: { type: Date, default: null },
    activeDay: { type: String, default: null },
    reengagementEmailSentAt: { type: Date, default: null },
    reengagementEmailCount: { type: Number, default: 0 },
    emailOptOutAt: { type: Date, default: null },
    disabled: { type: Boolean, default: false },
    disabledAt: { type: Date, default: null },
    disabledReason: { type: String, default: null, maxlength: 500 },
    deleteAfter: { type: Date, default: null },
    closedAt: { type: Date, default: null },
    closedBy: { type: String, enum: ['user', 'admin', null], default: null },
    onboardingRequired: { type: Boolean },
    onboardedAt: { type: Date, default: null },
    salatResetDate: { type: String, default: undefined },
    salatResetHistory: {
      type: [
        {
          date: { type: String, required: true },
          note: { type: String, default: '' },
          resetAt: { type: Date, default: Date.now },
          all: { type: Boolean, default: undefined },
        },
      ],
      default: [],
    },
    statsResets: {
      type: new Schema(
        {
          zikr: { type: [statsResetEntrySchema], default: undefined },
          fasting: { type: [statsResetEntrySchema], default: undefined },
          quran: { type: [statsResetEntrySchema], default: undefined },
          kaza: { type: [statsResetEntrySchema], default: undefined },
        },
        { _id: false }
      ),
      default: undefined,
    },
    totalCount: { type: Number, default: 0 },
    zikrTotals: { type: Map, of: Number, default: {} },
    zikrTypes: {
      type: [
        {
          name: { type: String, required: true },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [
        { name: 'SubhanAllah' },
        { name: 'Alhamdulillah' },
        { name: 'Allahu Akbar' },
        { name: 'La ilaha illallah' },
      ],
    },
  },
  { timestamps: true }
);

// Ensure uniqueness of zikrTypes.name per user (case-insensitive)
userSchema.pre('save', async function (this: IUser) {
  if (!this.isModified('zikrTypes')) return;
  const seen = new Set<string>();
  this.set(
    'zikrTypes',
    this.zikrTypes.filter((t) => {
      const key = t.name.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
  );
});

export default mongoose.model<IUser>('User', userSchema);
