import mongoose, { Schema, Document } from 'mongoose';
import type { DhikrCredit } from '../utils/postSalatDhikr.js';

export type PrayerStatus = 'completed' | 'kaza' | 'missed' | 'pending';
export type PrayerLocation = 'home' | 'mosque' | 'jamat';

export const MISSED_REASONS = ['sleep', 'travel', 'forgot', 'busy', 'other'] as const;
export type MissedReason = (typeof MISSED_REASONS)[number];

export const NAFL_TYPE_IDS = [
  'tahajjud',
  'ishraq',
  'duha',
  'awwabin',
  'witr',
  'tahiyyat_wudu',
  'tahiyyat_masjid',
  'hajat',
  'istikharah',
  'tarawih',
] as const;
export type NaflType = (typeof NAFL_TYPE_IDS)[number];

/** How a traveller joined this prayer with its pair (Ẓuhr+ʿAṣr or
 * Maghrib+ʿIshā): taqdīm = both in the earlier prayer's time, ta'khīr = both
 * in the later one's. See frontend utils/musafir.ts for the evidence. */
export const JAM_KINDS = ['taqdim', 'takhir'] as const;
export type JamKind = (typeof JAM_KINDS)[number];

export const PRAYER_IDS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerId = (typeof PRAYER_IDS)[number];

export interface IPrayerEntry {
  status: PrayerStatus;
  prayedAt?: Date;
  location?: PrayerLocation;
  tasbeeh?: boolean;
  ayatulKursi?: boolean;
  /** Start/end of this prayer's valid window on the day it was marked — sent
   * by the client (it already computes these via the adhan library for
   * display) only when status becomes completed/kaza. Powers the "prayed
   * early/mid/late in the window" analytics; absent for logs written before
   * this field existed or when the client had no location set. */
  windowStart?: Date;
  windowEnd?: Date;
  /** Optional, user-chosen context for why a prayer was missed — set only
   * when status is 'missed'. Never required; purely for the user's own
   * pattern analysis (see salatAnalytics.missedReasons). */
  missedReason?: MissedReason;
  /** Musafir mode: prayed shortened (qaṣr), 2 rak'ahs instead of 4. Only
   * meaningful for Ẓuhr/ʿAṣr/ʿIshā; on a Friday it means the traveller prayed
   * Ẓuhr, not Jumu'ah. */
  qasr?: boolean;
  /** Musafir mode: combined with its pair prayer (jamʿ). */
  jam?: JamKind;
  /** Marked by the app, not by the person: `missed` by the automatic sweep (an unlogged
   * prayer counted as owed), or `completed` by "Auto-mark prayers". Cleared by any mark of
   * their own. Absent on rows swept before WEB-04. */
  auto?: boolean;
  /** The zikr counts "Auto-mark prayers" added for this prayer (salatAuto.service). */
  credit?: DhikrCredit;
}

/** The nafl of one Hijri day (Maghrib to Maghrib) on a row: the row's date or the next one. */
export interface INaflDayPart {
  day: string;
  types: NaflType[];
  rakat: number;
  completedAt?: Date;
}

/** The total of the prayer date. `byDay` is the part whose Hijri day is known (utils/naflDays.ts). */
export interface INaflEntry {
  completed: boolean;
  types: NaflType[];
  rakat: number;
  completedAt?: Date;
  byDay?: INaflDayPart[];
}

/** Tahajjud of the night BEFORE this row's date (the night is named after the daylight
 * that follows it), whatever hour it was prayed. Older marks are in `nafl.types`. */
export interface ITahajjudEntry {
  rakat: number;
  /** The moment, and its real date at the place: only when marked that night. */
  at?: Date;
  date?: string;
}

export interface ISalatLog extends Document {
  userId: string;
  date: string;
  prayers: Record<PrayerId, IPrayerEntry>;
  nafl: INaflEntry;
  tahajjud?: ITahajjudEntry;
  createdAt: Date;
  updatedAt: Date;
}

const creditSchema = new Schema<DhikrCredit>(
  {
    day: { type: String, required: true },
    tasbeeh: { type: String, enum: ['tahlil', 'takbir34'] },
    ayatulKursi: { type: Boolean },
  },
  { _id: false }
);

const prayerEntrySchema = new Schema<IPrayerEntry>(
  {
    status: { type: String, enum: ['completed', 'kaza', 'missed', 'pending'], default: 'pending' },
    prayedAt: { type: Date },
    location: { type: String, enum: ['home', 'mosque', 'jamat'] },
    tasbeeh: { type: Boolean, default: false },
    ayatulKursi: { type: Boolean, default: false },
    windowStart: { type: Date },
    windowEnd: { type: Date },
    missedReason: { type: String, enum: MISSED_REASONS },
    qasr: { type: Boolean },
    jam: { type: String, enum: JAM_KINDS },
    auto: { type: Boolean },
    credit: { type: creditSchema },
  },
  { _id: false }
);

const naflDaySchema = new Schema<INaflDayPart>(
  {
    day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    types: [{ type: String, enum: NAFL_TYPE_IDS }],
    rakat: { type: Number, required: true, min: 0, max: 400 },
    completedAt: { type: Date },
  },
  { _id: false }
);

const naflEntrySchema = new Schema<INaflEntry>(
  {
    completed: { type: Boolean, default: false },
    types: [{ type: String, enum: NAFL_TYPE_IDS }],
    rakat: { type: Number, default: 2, min: 2 },
    completedAt: { type: Date },
    byDay: { type: [naflDaySchema], default: undefined },
  },
  { _id: false }
);

const tahajjudSchema = new Schema<ITahajjudEntry>(
  {
    rakat: { type: Number, required: true, min: 2, max: 200 },
    at: { type: Date },
    date: { type: String },
  },
  { _id: false }
);

const defaultEntry = (): IPrayerEntry => ({ status: 'pending' });
const defaultNafl = (): INaflEntry => ({ completed: false, types: [], rakat: 2 });

const salatLogSchema = new Schema<ISalatLog>(
  {
    userId: { type: String, required: true },
    date: { type: String, required: true },
    prayers: {
      fajr: { type: prayerEntrySchema, default: defaultEntry },
      dhuhr: { type: prayerEntrySchema, default: defaultEntry },
      asr: { type: prayerEntrySchema, default: defaultEntry },
      maghrib: { type: prayerEntrySchema, default: defaultEntry },
      isha: { type: prayerEntrySchema, default: defaultEntry },
    },
    nafl: { type: naflEntrySchema, default: defaultNafl },
    tahajjud: { type: tahajjudSchema, default: undefined },
  },
  { timestamps: true }
);

salatLogSchema.index({ userId: 1, date: 1 }, { unique: true });

export default mongoose.model<ISalatLog>('SalatLog', salatLogSchema);
