import mongoose, { Schema } from 'mongoose';

/**
 * Where our private copy of one Quran Foundation text stands (services/quranSync.service.ts).
 * One document per text, keyed by QF's name for it in `_id` ("tafsirs:169"), so no extra index.
 */
interface ISyncedText {
  _id: string;
  /** QF's checkpoint: what we have seen. Never log it. */
  token: string | null;
  /** Which copy in SyncedTextSurah is the current one. Null when there is none. */
  version: string | null;
  /** The last time QF told us that this copy is up to date, or gave us a new one */
  syncedAt: Date | null;
  /** The last time the copy itself was replaced */
  changedAt: Date | null;
  /** Set while a run works on this text, so that two runs cannot mix their copies */
  lockedUntil: Date | null;
}

const syncedTextSchema = new Schema<ISyncedText>(
  {
    _id: { type: String, required: true },
    token: { type: String, default: null },
    version: { type: String, default: null },
    syncedAt: { type: Date, default: null },
    changedAt: { type: Date, default: null },
    lockedUntil: { type: Date, default: null },
  },
  { versionKey: false }
);

export default mongoose.model<ISyncedText>('SyncedText', syncedTextSchema);
