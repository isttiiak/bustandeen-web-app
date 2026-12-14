import mongoose, { Schema, Document } from 'mongoose';

/** Where a session came from. A listening session has none. */
export const QURAN_SESSION_MODES = ['khatam', 'free', 'single', 'bundle'] as const;
export type QuranSessionMode = (typeof QURAN_SESSION_MODES)[number];

/** One surah's share of a session. */
export interface QuranSessionPart {
  surah: number;
  /** Active seconds, tafsir included */
  sec: number;
  /** Āyāt read or heard */
  ayat: number;
  /** First and last āyah reached */
  from?: number;
  to?: number;
}

/** One āyah's tafsir, opened during a session. */
export interface QuranSessionTafsir {
  surah: number;
  ayah: number;
  /** quran.com tafsir edition id */
  edition: number;
  sec: number;
}

/** One āyah's personal note, written during a session: the time, never the text. */
export interface QuranSessionNote {
  surah: number;
  ayah: number;
  sec: number;
}

/**
 * Only totals per surah and per tafsir are kept, never a trail of taps, and no
 * device, address or place. Nothing here is shown to friends or admins.
 *
 * One document per reading visit to the Reader page (not a raw event log like
 * ZikrEvent — Quran reading is one continuous activity per visit, so the
 * client tracks a single session and upserts it periodically by
 * `clientSessionId`, idempotent on retry). `activeDurationSec` excludes time
 * the tab was hidden or the reader was idle — see useQuranReadingSession on
 * the frontend for how that's measured.
 */
interface IQuranReadingSession extends Document {
  userId: string;
  clientSessionId: string;
  /** Tracking day (Fajr/Maghrib-aware, client-authoritative) the session started in */
  date: string;
  startedAt: Date;
  endedAt: Date;
  activeDurationSec: number;
  ayahCount: number;
  pagesRead: number;
  surahs: number[];
  /** 'read' (the ayah-by-ayah Reader) or 'listen' (the audio player) — same
   * collection so both show up together in session history, distinguished
   * only by this tag. Defaults 'read' so pre-existing rows stay valid. */
  source: 'read' | 'listen';
  mode?: QuranSessionMode;
  /** Seconds of activeDurationSec spent with the tafsir open */
  tafsirSec: number;
  parts: QuranSessionPart[];
  tafsir: QuranSessionTafsir[];
  /** Seconds of activeDurationSec spent writing personal notes */
  notesSec: number;
  notes: QuranSessionNote[];
  createdAt: Date;
  updatedAt: Date;
}

const quranReadingSessionSchema = new Schema<IQuranReadingSession>(
  {
    userId: { type: String, required: true },
    clientSessionId: { type: String, required: true },
    date: { type: String, required: true },
    startedAt: { type: Date, required: true },
    endedAt: { type: Date, required: true },
    activeDurationSec: { type: Number, default: 0, min: 0, max: 6 * 3600 },
    ayahCount: { type: Number, default: 0, min: 0, max: 7000 },
    pagesRead: { type: Number, default: 0, min: 0, max: 700 },
    surahs: { type: [Number], default: [] },
    source: { type: String, enum: ['read', 'listen'], default: 'read' },
    mode: { type: String, enum: QURAN_SESSION_MODES },
    tafsirSec: { type: Number, default: 0, min: 0, max: 6 * 3600 },
    parts: {
      type: [
        {
          _id: false,
          surah: { type: Number, required: true, min: 1, max: 114 },
          sec: { type: Number, default: 0, min: 0 },
          ayat: { type: Number, default: 0, min: 0 },
          from: { type: Number, min: 1, max: 286 },
          to: { type: Number, min: 1, max: 286 },
        },
      ],
      default: [],
    },
    tafsir: {
      type: [
        {
          _id: false,
          surah: { type: Number, required: true, min: 1, max: 114 },
          ayah: { type: Number, required: true, min: 1, max: 286 },
          edition: { type: Number, required: true },
          sec: { type: Number, default: 0, min: 0 },
        },
      ],
      default: [],
    },
    notesSec: { type: Number, default: 0, min: 0, max: 6 * 3600 },
    notes: {
      type: [
        {
          _id: false,
          surah: { type: Number, required: true, min: 1, max: 114 },
          ayah: { type: Number, required: true, min: 1, max: 286 },
          sec: { type: Number, default: 0, min: 0 },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

quranReadingSessionSchema.index({ userId: 1, clientSessionId: 1 }, { unique: true });
quranReadingSessionSchema.index({ userId: 1, date: 1 });

export default mongoose.model<IQuranReadingSession>(
  'QuranReadingSession',
  quranReadingSessionSchema
);
