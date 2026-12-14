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

/** Writes the note on an āyah. Empty text removes it. Safe to repeat. */
export async function saveNote(
  userId: string,
  surah: number,
  ayah: number,
  text: string
): Promise<{ saved: boolean }> {
  if (!text.trim()) {
    await QuranNote.deleteOne({ userId, surah, ayah });
    return { saved: false };
  }
  const exists = await QuranNote.exists({ userId, surah, ayah });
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
  await QuranNote.updateOne(
    { userId, surah, ayah },
    { $set: { enc, writtenAt: new Date() } },
    { upsert: true }
  );
  return { saved: true };
}
