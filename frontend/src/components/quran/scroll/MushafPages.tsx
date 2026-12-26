import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowUpIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_SECONDARY } from '../../bustanStyles.js';
import { formatLocaleNumber } from '../../../utils/localeDate.js';
import type { MushafLook } from '../../../utils/mushafFont.js';
import { MushafPage } from './MushafPage.js';
import type { MushafPagesState } from './useMushafPages.js';
import type { ScrollSpot } from './useScrollPlace.js';

/** The muṣḥaf pages one under another, and a button for the page before the first. */
export function MushafPages({
  mushaf,
  boxRef,
  addedAbove,
  ...rest
}: {
  mushaf: MushafPagesState;
  boxRef: RefObject<HTMLDivElement | null>;
  addedAbove: (px: number) => void;
  look: MushafLook;
  picked: ScrollSpot | null;
  reciting: ScrollSpot | null;
  onPick: (spot: ScrollSpot) => void;
  nameOf: (surah: number) => string;
  onKey: () => void;
}) {
  const { t } = useTranslation();
  const { pages, sections, pageBefore, loadBefore } = mushaf;
  const texts = useMemo(() => new Map(sections.map((s) => [s.surah, s.ayat])), [sections]);

  // A page added above must not push away the one being read.
  const topPage = pages[0]?.page;
  const seenRef = useRef<{ page: number | undefined; height: number }>({ page: 0, height: 0 });
  useLayoutEffect(() => {
    const height = boxRef.current?.scrollHeight ?? 0;
    const before = seenRef.current;
    if (before.page && topPage === before.page - 1) addedAbove(height - before.height);
    seenRef.current = { page: topPage, height };
  }, [topPage, pages, addedAbove, boxRef]);

  return (
    <>
      {pageBefore && (
        <div className="grid place-items-center pb-2">
          <button type="button" className={`${BTN_SECONDARY} min-h-[44px]`} onClick={loadBefore}>
            <ArrowUpIcon className="w-4 h-4" aria-hidden="true" />
            {t('quranReader.mushaf.page', { n: formatLocaleNumber(pageBefore) })}
          </button>
        </div>
      )}
      {pages.map(({ page, lines }) => (
        <MushafPage key={page} page={page} lines={lines} texts={texts} {...rest} />
      ))}
    </>
  );
}

/** The page cannot be had: offline and not opened before, or our copy is not there. */
export function MushafMissing({ onRetry, onText }: { onRetry: () => void; onText: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="alert" className="space-y-4">
      <p className="text-white/80 text-sm">{t('quranReader.mushaf.missing')}</p>
      <div className="flex flex-wrap justify-center gap-2.5">
        <button type="button" className={`${BTN_PRIMARY} min-h-[44px]`} onClick={onText}>
          {t('quranReader.mushaf.readText')}
        </button>
        <button type="button" className={`${BTN_SECONDARY} min-h-[44px]`} onClick={onRetry}>
          {t('common.retry')}
        </button>
      </div>
    </div>
  );
}
