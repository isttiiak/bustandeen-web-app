import { useQuranNotes, noteKey } from '../../hooks/useQuranNotes.js';
import type { AyahText } from '../../utils/quranData.js';
import type { useSignInGate } from '../SignInSheet.js';
import type { AyahAction } from './AyahActions.js';
import type { QuranReaderState } from './useQuranReader.js';

/** Save, note, share and tafsir of one āyah, the same in every view. Reciting
 * belongs to the view. A guest's first save or note asks to sign in (U10). */
export function useAyahActions(reader: QuranReaderState, gate: ReturnType<typeof useSignInGate>) {
  const { summary, toggleBookmark, setTarget, setNoteOpen, setShareOpen, setTafsirOpen } = reader;
  const { byAyah } = useQuranNotes();

  const act = (action: AyahAction, surah: number, ayah: AyahText) => {
    if (action === 'save') {
      if (gate.canSave()) toggleBookmark.mutate({ surah, ayah: ayah.numberInSurah });
    } else if (action === 'note') {
      if (!gate.canSave()) return;
      setTarget({ surah, ayah });
      setNoteOpen(true);
    } else if (action === 'share') {
      setTarget({ surah, ayah });
      setShareOpen(true);
    } else if (action === 'tafsir') {
      setTarget({ surah, ayah });
      setTafsirOpen(true);
    }
  };
  const isSaved = (surah: number, ayah: number) =>
    !!summary?.bookmarks?.some((b) => b.surah === surah && b.ayah === ayah);
  const isNoted = (surah: number, ayah: number) => byAyah.has(noteKey(surah, ayah));
  return { act, isSaved, isNoted };
}
