import type { QuranReaderState } from '../useQuranReader.js';
import { ReaderHeaderRows } from '../ReaderHeader.js';
import { PageLookBar } from './PageLookBar.js';
import type { PageLookState } from './usePageLook.js';

/** The reader's header over a scrolling view. It slides away while reading on
 * (and out of the tab order with it); the text passes blurred underneath. */
export function ScrollHeader({
  reader,
  away,
  page,
}: {
  reader: QuranReaderState;
  away: boolean;
  /** In the Page view: how it looks */
  page: PageLookState | null;
}) {
  return (
    <header
      className={`absolute inset-x-0 top-0 z-20 border-b border-brand-border/70 bg-reader-via/80 backdrop-blur-md backdrop-saturate-150 transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none ${away ? '-translate-y-full invisible' : ''}`}
    >
      <div className="max-w-3xl mx-auto px-2">
        <ReaderHeaderRows reader={reader} />
        {page && <PageLookBar page={page} />}
      </div>
    </header>
  );
}
