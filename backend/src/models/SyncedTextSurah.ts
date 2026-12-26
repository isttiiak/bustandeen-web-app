import mongoose, { Schema } from 'mongoose';

/**
 * One surah of one Quran Foundation text, in one version of our copy. The `_id` is
 * "<text>|<version>|<surah>" ("tafsirs:169|6770…|2"), so no extra index is needed.
 * Kept compressed: the texts are about 60 MB, and the database holds 512.
 * QF's terms allow this copy only while it is synced, and never in this public repository.
 */
interface ISyncedTextSurah {
  _id: string;
  /** JSON, gzipped. Its shape per kind of text is in services/quranSync.shape.ts. */
  gz: Buffer;
}

const syncedTextSurahSchema = new Schema<ISyncedTextSurah>(
  {
    _id: { type: String, required: true },
    gz: { type: Buffer, required: true },
  },
  { versionKey: false }
);

export default mongoose.model<ISyncedTextSurah>('SyncedTextSurah', syncedTextSurahSchema);
