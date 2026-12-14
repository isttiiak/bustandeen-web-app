import mongoose, { Schema, Document } from 'mongoose';

/** What is inside `enc`. */
export interface IQuranNoteContent {
  text: string;
}

/** Longest personal note, in characters. */
export const QURAN_NOTE_MAX = 4000;
/** Most notes one person can keep: the whole list is sent at once. */
export const QURAN_NOTES_MAX = 1000;

/**
 * A person's own note on one āyah (a reflection, a story, something to be
 * grateful for). Private to them: never shown to friends or admins, and the
 * text is kept only as AES-256-GCM ciphertext (utils/fieldCrypto.ts), because
 * nothing on the server needs to read or search it.
 */
interface IQuranNote extends Document {
  userId: string;
  surah: number;
  ayah: number;
  enc: string;
  /** Last time the person wrote it. Kept through a backup, unlike updatedAt. */
  writtenAt: Date;
}

const quranNoteSchema = new Schema<IQuranNote>(
  {
    userId: { type: String, required: true },
    surah: { type: Number, required: true, min: 1, max: 114 },
    ayah: { type: Number, required: true, min: 1, max: 286 },
    enc: { type: String, required: true },
    writtenAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One note per āyah. Also serves every read: they are all by person.
quranNoteSchema.index({ userId: 1, surah: 1, ayah: 1 }, { unique: true });

export default mongoose.model<IQuranNote>('QuranNote', quranNoteSchema);
