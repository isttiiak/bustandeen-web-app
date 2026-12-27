import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { ArrowDownIcon, ArrowUpIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_SECONDARY } from '../../bustanStyles.js';
import { surahDisplayName } from '../../../utils/quranData.js';
import { formatLocaleNumber } from '../../../utils/localeDate.js';
import type { useSignInGate } from '../../SignInSheet.js';
import { AyahActions, type AyahAction } from '../AyahActions.js';
import { DuaContext } from '../DuaContext.js';
import { useAyahActions } from '../useAyahActions.js';
import type { QuranReaderState } from '../useQuranReader.js';
import { AyahRow, type ReaderTextStyle } from './AyahRow.js';
import { MushafMissing, MushafPages } from './MushafPages.js';
import { LOOK_BAR_PX } from './PageLookBar.js';
import { PageText } from './PageText.js';
import { RecitationBar } from './RecitationBar.js';
import { ScrollHeader } from './ScrollHeader.js';
import { SurahArch } from './SurahArch.js';
import { SurahEnd } from './SurahEnd.js';
import { TajwidKey } from './TajwidKey.js';
import { TafsirSheet } from './TafsirSheet.js';
import { useMushafPages } from './useMushafPages.js';
import { usePageLook } from './usePageLook.js';
import { useScrollAudio } from './useScrollAudio.js';
import { HEADER_PX, useScrollPlace, type ScrollSpot } from './useScrollPlace.js';
import { useScrollSections } from './useScrollSections.js';
import { TranslationSource, TranslitSource } from '../QfSource.js';

const same = (a: ScrollSpot | null, b: ScrollSpot | null) =>
  !!a && !!b && a.surah === b.surah && a.idx === b.idx;

/**
 * Reading by scrolling. List: one surah, an āyah per row with its pronunciation
 * and meaning. Page: Arabic only, flowing on from surah to surah, in our own text or
 * as the pages of the muṣḥaf.
 */
export function ReaderScrollView({
  reader,
  gate,
  view,
}: {
  reader: QuranReaderState;
  gate: ReturnType<typeof useSignInGate>;
  view: 'list' | 'page';
}) {
  const { t, i18n } = useTranslation();
  const {
    mode,
    surahNo,
    idx,
    ayat,
    loading,
    lastIdx,
    surahs,
    fs,
    arabicFont,
    showTranslit,
    editions,
    editionLabel,
    user,
    player,
    navigation,
    readingOf,
    enterSurah,
    moves,
    wordsOnScreenRef,
    setPageEmpty,
  } = reader;
  const boxRef = useRef<HTMLDivElement>(null);
  const flowing = useScrollSections(reader);
  const page = usePageLook();
  // A selection of a few āyāt stays our text: it is not whole pages.
  const hasLooks = view === 'page' && mode !== 'bundle';
  const isMushaf = hasLooks && page.look === 'mushaf';
  const { colours, dark } = page;
  const look = useMemo(() => ({ colours, dark }), [colours, dark]);
  const mushaf = useMushafPages(reader, isMushaf, look);
  const { sections, hasMore, failed, loadNext } = isMushaf ? mushaf : flowing;
  const { endless } = flowing;
  // No page, no reading time: a page of the muṣḥaf can be missing while the text is here.
  const isEmpty = sections.length === 0;
  useEffect(() => {
    setPageEmpty(isEmpty);
    return () => setPageEmpty(false);
  }, [isEmpty, setPageEmpty]);
  const [keyOpen, setKeyOpen] = useState(false);
  const headerPx = HEADER_PX + (hasLooks ? LOOK_BAR_PX : 0);
  const { act, isSaved, isNoted } = useAyahActions(reader, gate);
  const [picked, setPicked] = useState<ScrollSpot | null>(null);
  // A green number the moment an āyah is counted
  const [, setCountedAt] = useState(0);

  const sheetOpen =
    keyOpen || reader.shareOpen || reader.noteOpen || reader.tafsirOpen || reader.settingsOpen;

  const markSpots = (spots: ScrollSpot[]) => {
    for (const s of sections) {
      const read = spots.filter((p) => p.surah === s.surah).map((p) => p.idx);
      if (read.length) navigation.markScrolled(s.surah, readingOf(s.surah), s.ayat, read);
    }
    setCountedAt((n) => n + 1);
  };
  const onPlace = (spot: ScrollSpot) => {
    if (spot.surah === surahNo) navigation.placeAt(spot.idx);
    else {
      const s = sections.find((x) => x.surah === spot.surah);
      if (s) enterSurah(spot.surah, s.ayat, spot.idx);
    }
  };

  const place = useScrollPlace({
    boxRef,
    sections,
    view,
    start: { surah: surahNo, idx },
    origin: isMushaf ? mushaf.origin : sections[0]?.surah,
    headerPx,
    layoutKey: [
      isMushaf,
      fs.arabic,
      arabicFont.stack,
      ...(view === 'list'
        ? [
            fs.translit,
            fs.translation,
            showTranslit,
            // Lines that come after the Arabic move everything below them.
            !!ayat[0]?.transliteration,
            ...(ayat[0]?.translations.map(Boolean) ?? []),
          ]
        : []),
    ].join('|'),
    paused: loading || sheetOpen || reader.resumeAyah !== null,
    onPlace,
    onRead: markSpots,
    // After a failure it is asked for again by its button, not over and over
    onNearEnd: failed ? () => {} : loadNext,
    onWordsOnScreen: (words) => {
      wordsOnScreenRef.current = words;
    },
  });
  const { scrollTo, inView, userScrollRef, addedAbove } = place;

  // Taken to an āyah by the jump menu or "Continue": the page goes there.
  const movesSeen = useRef(moves);
  useEffect(() => {
    if (movesSeen.current === moves) return;
    movesSeen.current = moves;
    scrollTo({ surah: surahNo, idx }, false);
  }, [moves, scrollTo, surahNo, idx]);

  // ── reciting ──
  // The reader scrolled away from the āyah being recited: offer the way back.
  const [away, setAway] = useState(false);
  const goTo = (spot: ScrollSpot) => {
    scrollTo(spot, true);
    onPlace(spot);
  };
  const { reciting, toggle, stopReciting } = useScrollAudio({
    player,
    view,
    sections,
    onStart: (spot, asked) => {
      if (asked) setAway(false);
      else if (away) return;
      if (!inView(spot).whole) goTo(spot);
    },
    onHeard: (spot) => markSpots([spot]),
  });
  userScrollRef.current = () => {
    if (reciting) setAway(!inView(reciting).some);
    // The bar is about an āyah in sight: scrolled past, it goes.
    if (picked && !sheetOpen && !inView(picked).some) setPicked(null);
  };

  // Rows are memoised: what they call must not change with every āyah passed.
  const onActionRef = useRef<(action: AyahAction, spot: ScrollSpot) => void>(() => {});
  onActionRef.current = (action, spot) => {
    const ayah = sections.find((s) => s.surah === spot.surah)?.ayat[spot.idx];
    if (!ayah) return;
    if (action === 'recite') toggle(spot);
    else act(action, spot.surah, ayah);
  };
  const onAction = useCallback(
    (action: AyahAction, spot: ScrollSpot) => onActionRef.current(action, spot),
    []
  );
  const onPick = useCallback(
    (spot: ScrollSpot) => setPicked((p) => (same(p, spot) ? null : spot)),
    []
  );
  useEffect(() => setPicked(null), [view, isMushaf]);
  useEffect(() => {
    if (!picked || sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPicked(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picked, sheetOpen]);

  // The page scrolls with the keyboard from the start.
  useEffect(() => boxRef.current?.focus({ preventScroll: true }), []);

  const style = useMemo<ReaderTextStyle>(
    () => ({
      arabic: { fontSize: fs.arabic, fontFamily: arabicFont.stack },
      translit: { fontSize: fs.translit },
      translation: { fontSize: fs.translation },
    }),
    [fs, arabicFont]
  );

  const nameOf = useCallback(
    (surah: number) => {
      const meta = surahs.find((s) => s.number === surah);
      return meta
        ? surahDisplayName(meta, i18n.language)
        : `${t('quranReader.surah')} ${formatLocaleNumber(surah)}`;
    },
    [surahs, i18n.language, t]
  );
  const openKey = useCallback(() => setKeyOpen(true), []);
  const titleOf = (spot: ScrollSpot) =>
    `${nameOf(spot.surah)} · ${formatLocaleNumber(spot.idx + 1)}`;

  const onNext = () => {
    markSpots(place.settle());
    navigation.leaveSurah(readingOf(surahNo).isWhole(lastIdx));
  };
  const first = sections[0];
  const bounded = !endless;

  return createPortal(
    <div className="fixed inset-0 z-[45] bg-reader-via">
      <ScrollHeader reader={reader} away={place.headerAway} page={hasLooks ? page : null} />
      {/* How far into the surah */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 z-30 h-0.5 pointer-events-none">
        <div
          className="h-full bg-brand-gold origin-left transition-transform duration-300 motion-reduce:transition-none"
          style={{ transform: `scaleX(${ayat.length ? (idx + 1) / ayat.length : 0})` }}
        />
      </div>

      <div
        ref={boxRef}
        // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex -- a scrollable region must be focusable for keyboard users (axe scrollable-region-focusable)
        tabIndex={0}
        role="region"
        aria-label={t(`quranReader.view.${view}`)}
        // On the muṣḥaf pages we keep the place ourselves when one is added above
        className={`absolute inset-0 overflow-y-auto overscroll-contain outline-none ${isMushaf ? '[overflow-anchor:none]' : ''}`}
      >
        <div
          className="max-w-3xl mx-auto pb-44"
          style={{ paddingTop: `calc(${headerPx}px + 0.5rem)` }}
        >
          {!first && (
            <div className="min-h-[60dvh] grid place-items-center px-6 text-center">
              {isMushaf && failed ? (
                <MushafMissing onRetry={mushaf.retry} onText={() => page.changeLook('text')} />
              ) : loading || ayat.length > 0 ? (
                <span className="loading loading-spinner loading-lg text-brand-emerald" />
              ) : (
                <p role="alert" className="text-white/80 text-sm">
                  {t('quranReader.loadError')}
                </p>
              )}
            </div>
          )}

          {isMushaf && (
            <MushafPages
              mushaf={mushaf}
              boxRef={boxRef}
              addedAbove={addedAbove}
              look={look}
              picked={picked}
              reciting={reciting}
              onPick={onPick}
              nameOf={nameOf}
              onKey={openKey}
            />
          )}

          {(isMushaf ? [] : sections).map((s, n) => {
            const reading = readingOf(s.surah);
            return (
              <section key={s.surah} aria-label={nameOf(s.surah)}>
                <SurahArch
                  surah={s.surah}
                  meta={surahs.find((m) => m.number === s.surah)}
                  next={n > 0}
                />
                {s.from === 0 && s.ayat[0]?.bismillah && (
                  <p
                    dir="rtl"
                    lang="ar"
                    className="px-5 pt-5 pb-1 text-center leading-[2] text-reader-text"
                    style={style.arabic}
                  >
                    {s.ayat[0].bismillah}
                  </p>
                )}
                {view === 'page' ? (
                  <PageText
                    section={s}
                    style={style.arabic}
                    picked={picked?.surah === s.surah ? picked.idx : -1}
                    reciting={reciting?.surah === s.surah ? reciting.idx : -1}
                    onPick={onPick}
                  />
                ) : (
                  <div className="mt-3">
                    {s.ayat.slice(s.from, s.to + 1).map((a, i) => {
                      const at = s.from + i;
                      return (
                        <AyahRow
                          key={a.number}
                          surah={s.surah}
                          idx={at}
                          ayah={a}
                          style={style}
                          showTranslit={showTranslit}
                          counted={reading.has(at)}
                          reciting={same(reciting, { surah: s.surah, idx: at })}
                          saved={isSaved(s.surah, a.numberInSurah)}
                          noted={isNoted(s.surah, a.numberInSurah)}
                          withTafsir={!!user}
                          onAction={onAction}
                        />
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}

          {first && (bounded || !hasMore) && (
            // Room for the last āyāt to come up to the reading line
            <div className={endless ? 'min-h-[65dvh]' : ''}>
              <SurahEnd
                reader={reader}
                whole={readingOf(surahNo).isWhole(lastIdx)}
                onNext={onNext}
              />
              <div className="mx-5 mt-6 space-y-3 text-center">
                {user && <DuaContext reader={reader} />}
                <p className="text-white/70 text-[11px]">
                  <a
                    className="underline"
                    href="https://tanzil.net"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Tanzil
                  </a>
                  {view === 'list' && editions.map((e) => ` · ${editionLabel(e)}`).join('')}
                  {view === 'list' && <TranslationSource editions={editions} before=" · " />}
                  {view === 'list' && showTranslit && ayat[0]?.transliteration && (
                    <>
                      {' · '}
                      <TranslitSource />
                    </>
                  )}
                </p>
              </div>
            </div>
          )}
          {first && hasMore && (
            <div className="min-h-[30dvh] grid place-items-center">
              {failed ? (
                <button
                  type="button"
                  className={`${BTN_SECONDARY} min-h-[44px]`}
                  onClick={loadNext}
                >
                  {t('common.retry')}
                </button>
              ) : (
                <span className="loading loading-spinner text-brand-emerald" />
              )}
            </div>
          )}
        </div>
      </div>

      {/* From below: the picked āyah's actions, and the recitation */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center pointer-events-none">
        {reciting && away && (
          <button
            type="button"
            onClick={() => {
              setAway(false);
              goTo(reciting);
            }}
            className={`${BTN_PRIMARY} pointer-events-auto mb-3 min-h-[44px] rounded-full`}
          >
            {reciting.surah < surahNo || (reciting.surah === surahNo && reciting.idx < idx) ? (
              <ArrowUpIcon className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ArrowDownIcon className="w-4 h-4" aria-hidden="true" />
            )}
            {t('quranReader.backToAyah', { n: formatLocaleNumber(reciting.idx + 1) })}
          </button>
        )}
        {(picked || reciting) && (
          <div className="pointer-events-auto w-full max-w-3xl rounded-t-card border border-b-0 border-brand-border bg-brand-deep/85 backdrop-blur-md backdrop-saturate-150 shadow-elev-3 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] space-y-1.5 animate-[dock-up_220ms_ease-out] motion-reduce:animate-none">
            {reciting && (
              <RecitationBar player={player} title={titleOf(reciting)} onStop={stopReciting} />
            )}
            {picked && (
              <div>
                {!same(picked, reciting) && (
                  <p className="text-center text-xs font-bold text-white/80 pt-1">
                    {titleOf(picked)}
                  </p>
                )}
                <AyahActions
                  row
                  reciting={same(picked, reciting)}
                  saved={isSaved(picked.surah, picked.idx + 1)}
                  noted={isNoted(picked.surah, picked.idx + 1)}
                  withTafsir={!!user}
                  onAction={(a) => onAction(a, picked)}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {reader.tafsirOpen && <TafsirSheet reader={reader} />}
      {keyOpen && <TajwidKey dark={dark} onClose={() => setKeyOpen(false)} />}
    </div>,
    document.body
  );
}
