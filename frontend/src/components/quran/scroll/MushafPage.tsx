import {
  Fragment,
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import { ayahWithoutBasmala, juzOf, type AyahText } from '../../../utils/quranData.js';
import { formatLocaleNumber } from '../../../utils/localeDate.js';
import { partsOf, type MushafLine } from '../../../utils/mushaf.js';
import {
  loadMushafFont,
  mushafFamily,
  paletteFor,
  type MushafLook,
} from '../../../utils/mushafFont.js';
import type { ScrollSpot } from './useScrollPlace.js';

/** The page's font in this look, or null while it is on its way: only Firefox needs another
 * file for other colours, so elsewhere it is there at once. */
function useFamily(page: number, look: MushafLook): string | null {
  const [, setLoaded] = useState(0);
  const { colours, dark } = look;
  useEffect(() => {
    let alive = true;
    loadMushafFont(page, { colours, dark }).then(
      () => alive && setLoaded((n) => n + 1),
      () => {} // the page stays empty; another look or visit asks again
    );
    return () => {
      alive = false;
    };
  }, [page, colours, dark]);
  return mushafFamily(page, look);
}

/** A printed line fills about nine tenths of the width before it is spread out. One shorter than
 * this, such as the last of a surah, stands in the middle, as in print. */
const SHORT_LINE = 0.75;

/** The numbers of the short lines. The letters grow with the page, so once is enough. */
function useShortLines(family: string | null) {
  const ref = useRef<HTMLDivElement>(null);
  const [short, setShort] = useState<ReadonlySet<number>>(new Set());
  useLayoutEffect(() => {
    if (!family || !ref.current) return;
    const found = new Set<number>();
    for (const line of ref.current.querySelectorAll<HTMLElement>('[data-line]')) {
      let width = 0;
      for (const word of line.querySelectorAll('[data-ayah]')) {
        const range = document.createRange();
        range.selectNodeContents(word);
        width += range.getBoundingClientRect().width;
      }
      if (width < line.clientWidth * SHORT_LINE) found.add(Number(line.dataset.line));
    }
    setShort(found);
  }, [family]);
  return { ref, short };
}

/** One page of the muṣḥaf: its lines as printed. The drawings are for the eye only; a screen
 * reader gets our own text, an āyah at a time, and the keyboard walks through the same. */
export const MushafPage = memo(function MushafPage({
  page,
  lines,
  texts,
  look,
  picked,
  reciting,
  onPick,
  nameOf,
  onKey,
}: {
  page: number;
  lines: MushafLine[];
  texts: ReadonlyMap<number, AyahText[]>;
  look: MushafLook;
  picked: ScrollSpot | null;
  reciting: ScrollSpot | null;
  onPick: (spot: ScrollSpot) => void;
  nameOf: (surah: number) => string;
  /** Opens the colour key */
  onKey: () => void;
}) {
  const { t } = useTranslation();
  const own = useFamily(page, look);
  const first = useFamily(1, look);
  const { ref, short } = useShortLines(own);
  const [focused, setFocused] = useState<ScrollSpot | null>(null);
  const palette = { fontPalette: paletteFor(look) };

  const is = (spot: ScrollSpot | null, surah: number, idx: number) =>
    spot?.surah === surah && spot.idx === idx;
  const tintOf = (surah: number, idx: number) =>
    is(picked, surah, idx) || is(focused, surah, idx)
      ? 'bg-brand-gold/25'
      : is(reciting, surah, idx)
        ? 'bg-brand-emerald/25'
        : '';

  const onClick = (e: MouseEvent<HTMLElement>) => {
    const word = (e.target as HTMLElement).closest<HTMLElement>('[data-ayah]');
    const [surah, idx] = (word?.dataset.ayah ?? '').split(':').map(Number);
    if (surah && idx !== undefined) onPick({ surah, idx });
  };

  const start = partsOf(lines)[0];
  return (
    <section
      aria-label={t('quranReader.mushaf.page', { n: formatLocaleNumber(page) })}
      data-page={page}
      className="mx-auto max-w-xl border-b border-brand-border/60 pt-3 pb-2 [container-type:inline-size]"
    >
      {/* The letters are as large as the width of the page allows, as in Quran Foundation's own
          reader (5.3% of a phone's width) */}
      {/* eslint-disable-next-line jsx-a11y-x/click-events-have-key-events, jsx-a11y-x/no-static-element-interactions -- the keyboard has the āyah buttons inside */}
      <div
        ref={ref}
        dir="rtl"
        onClick={onClick}
        className="px-2 text-reader-text select-none [-webkit-tap-highlight-color:transparent]"
        style={{ fontSize: '5.3cqw', lineHeight: 1.9 }}
      >
        {lines.map((line, i) => {
          if ('surah' in line) {
            return (
              <h2
                key={i}
                dir="auto"
                className="h-[1.9em] px-1 flex items-center justify-center font-display font-bold"
              >
                <span className="w-full rounded-control border border-brand-gold/70 text-center text-brand-gold text-[0.72em] leading-[2.1]">
                  {nameOf(line.surah)}
                </span>
              </h2>
            );
          }
          if ('basmala' in line) {
            const next = lines.slice(i + 1).find((l) => 'parts' in l);
            const surah = next && 'parts' in next ? next.parts[0]?.surah : undefined;
            return (
              <div key={i} className="relative h-[1.9em] flex justify-center">
                <span lang="ar" className="sr-only">
                  {surah ? texts.get(surah)?.[0]?.bismillah : ''}
                </span>
                <span aria-hidden="true" style={{ ...palette, fontFamily: first ?? undefined }}>
                  {first && line.basmala.join('')}
                </span>
              </div>
            );
          }
          const centred = line.center || short.has(i);
          return (
            <div
              key={i}
              data-line={i}
              className={`relative h-[1.9em] flex whitespace-nowrap ${centred ? 'justify-center' : ''}`}
              style={{ ...palette, fontFamily: own ?? undefined }}
            >
              {line.parts.map(({ surah, ayah, begins, words }) => {
                const at = ayah - 1;
                const text = texts.get(surah)?.[at];
                return (
                  <Fragment key={`${surah}:${ayah}`}>
                    {begins && text && (
                      <button
                        type="button"
                        lang="ar"
                        className="sr-only"
                        aria-pressed={is(picked, surah, at)}
                        onClick={(e) => {
                          e.stopPropagation();
                          onPick({ surah, idx: at });
                        }}
                        onFocus={() => setFocused({ surah, idx: at })}
                        onBlur={() => setFocused(null)}
                      >
                        {ayahWithoutBasmala(text)} {formatLocaleNumber(ayah)}
                      </button>
                    )}
                    {words.map((word, w) => (
                      <span
                        key={w}
                        aria-hidden="true"
                        data-ayah={`${surah}:${at}`}
                        {...(begins ? {} : { 'data-rest': '' })}
                        className={`cursor-pointer text-center transition-colors ${centred ? 'px-[0.08em]' : 'grow'} ${tintOf(surah, at)}`}
                      >
                        {own && word}
                      </span>
                    ))}
                  </Fragment>
                );
              })}
            </div>
          );
        })}
      </div>
      <footer className="flex items-center justify-between gap-3 px-3 pt-1 text-xs text-white/75">
        <span className="tabular-nums">
          {t('quranReader.mushaf.page', { n: formatLocaleNumber(page) })}
          {start &&
            ` · ${t('quranReader.juz')} ${formatLocaleNumber(juzOf(start.surah, start.ayah))}`}
        </span>
        {look.colours && (
          <button
            type="button"
            onClick={onKey}
            className="min-h-[44px] px-2 font-bold underline underline-offset-2 hover:text-white"
          >
            {t('quranReader.mushaf.key')}
          </button>
        )}
      </footer>
      <p className="px-3 pb-1 text-center text-[11px] text-white/70">
        {t('quranReader.mushaf.source')}
      </p>
    </section>
  );
});
