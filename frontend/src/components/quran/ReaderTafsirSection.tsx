import { DuaContext } from './DuaContext.js';
import { TafsirPanel } from './TafsirPanel.js';
import type { QuranReaderState } from './useQuranReader.js';

/** Under the card: the story behind a duʿā, and the tafsir once its button on
 * the card is pressed (authentic, sourced; the Quran rooms carry NO AI). */
export function ReaderTafsirSection({ reader }: { reader: QuranReaderState }) {
  const { loading, current, user, tafsirOpen, setTafsirOpen } = reader;
  if (loading || !current || !user) return null;
  return (
    <div className="space-y-3">
      <DuaContext reader={reader} />
      {tafsirOpen && (
        <div className="rounded-card border border-brand-border bg-brand-deep shadow-elev-1 p-4 sm:p-5">
          <TafsirPanel reader={reader} onClose={() => setTafsirOpen(false)} />
        </div>
      )}
    </div>
  );
}
