import QuranNote, { QURAN_NOTES_MAX, type IQuranNoteContent } from '../models/QuranNote.js';
import { decryptJsonForDisplay, encryptJson, fieldContexts } from '../utils/fieldCrypto.js';

export interface QuranNoteView {
  surah: number;
  ayah: number;
  text: string;
  writtenAt: Date;
  /** The stored text could not be opened. It is kept, not shown as empty. */
  unreadable?: true;
}

/** Every note of this person, the newest first. */
export async function listNotes(userId: string): Promise<QuranNoteView[]> {
  const rows = await QuranNote.find({ userId }).sort({ writtenAt: -1 }).lean();
  return rows.map((r) => {
    const content = decryptJsonForDisplay<IQuranNoteContent>(
      r.enc,
      fieldContexts.quranNote(userId, r.surah, r.ayah)
    );
    return {
      surah: r.surah,
      ayah: r.ayah,
      text: content?.text ?? '',
      writtenAt: r.writtenAt,
      ...(content ? {} : { unreadable: true as const }),
    };
  });
}

/**
 * The query filter for one note. The route already validated the numbers; this
 * checks again so the service is safe on its own, and `$eq` makes MongoDB read
 * them as plain values, never as operators (CodeQL js/sql-injection, PR 491).
 */
function byAyah(userId: string, surah: unknown, ayah: unknown) {
  if (
    typeof surah !== 'number' ||
    typeof ayah !== 'number' ||
    !Number.isInteger(surah) ||
    !Number.isInteger(ayah)
  ) {
    throw Object.assign(new Error('Not an āyah'), { statusCode: 400 });
  }
  return { userId, surah: { $eq: surah }, ayah: { $eq: ayah } };
}

/** Writes the note on an āyah. Empty text removes it. Safe to repeat. */
export async function saveNote(
  userId: string,
  surah: number,
  ayah: number,
  text: string
): Promise<{ saved: boolean }> {
  const note = byAyah(userId, surah, ayah);
  if (!text.trim()) {
    await QuranNote.deleteOne(note);
    return { saved: false };
  }
  const exists = await QuranNote.exists(note);
  if (!exists && (await QuranNote.countDocuments({ userId })) >= QURAN_NOTES_MAX) {
    // Not 409: the app's offline queue would keep retrying that one.
    throw Object.assign(new Error(`You can keep up to ${QURAN_NOTES_MAX} notes`), {
      statusCode: 422,
    });
  }
  const enc = encryptJson(
    { text } satisfies IQuranNoteContent,
    fieldContexts.quranNote(userId, surah, ayah)
  );
  await QuranNote.updateOne(note, { $set: { enc, writtenAt: new Date() } }, { upsert: true });
  return { saved: true };
}
