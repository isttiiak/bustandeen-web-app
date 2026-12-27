import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { READING_LINE, ScrollCounter, type SeenAyah } from '../../../utils/scrollCounter.js';
import { useUiStore } from '../../../store/useUiStore.js';
import type { ScrollSection } from './useScrollSections.js';

/** Room kept above an āyah the reader is taken to (the header's height). */
export const HEADER_PX = 104;
const TICK_MS = 200;
/** One number per āyah, in the order of the Quran: it stays the same when a page is added above. */
const numberOf = ({ surah, idx }: ScrollSpot) => surah * 1000 + idx;
const spotOf = (n: number): ScrollSpot => ({ surah: Math.floor(n / 1000), idx: n % 1000 });
/** Smaller moves than this after being taken to a place are not the reader's. */
const HOLD_PX = 24;

export interface ScrollSpot {
  surah: number;
  /** 0-based in the surah */
  idx: number;
}
interface Placed extends ScrollSpot {
  el: HTMLElement;
  /** Where it ends: on a muṣḥaf page an āyah is many pieces, on several lines */
  end: HTMLElement;
  words: number;
}

/**
 * Where the reader is in a scrolling view: the āyah at the reading line, the
 * āyāt read on the way (utils/scrollCounter.ts), and moving to one.
 */
export function useScrollPlace({
  boxRef,
  sections,
  view,
  start,
  layoutKey,
  origin,
  headerPx = HEADER_PX,
  paused,
  onPlace,
  onRead,
  onNearEnd,
  onWordsOnScreen,
}: {
  boxRef: RefObject<HTMLDivElement | null>;
  sections: ScrollSection[];
  view: 'list' | 'page';
  /** Where the view opens, and goes again when `layoutKey` changes */
  start: ScrollSpot;
  /** Changes when the text is laid out anew (fonts, translations, a new surah) */
  layoutKey: string;
  /** What the page began with. When that is another surah, it opens at `start` again. */
  origin: number | undefined;
  headerPx?: number;
  paused: boolean;
  onPlace: (spot: ScrollSpot) => void;
  onRead: (spots: ScrollSpot[]) => void;
  onNearEnd: () => void;
  onWordsOnScreen: (words: number) => void;
}) {
  const reduceMotion = useUiStore((s) => s.reduceMotion);
  const [headerAway, setHeaderAway] = useState(false);
  const placedRef = useRef<Placed[]>([]);
  const counterRef = useRef(new ScrollCounter(view));
  const lastTopRef = useRef(0);
  // The āyah (numberOf), not its place in the list, which changes when a page is added above
  const currentRef = useRef(-1);
  // Scrolling of our own is under way until then (ms)
  const ownUntilRef = useRef(0);
  const heldRef = useRef<number | null>(null);
  const latest = useRef({ start, paused, onPlace, onRead, onNearEnd, onWordsOnScreen });
  latest.current = { start, paused, onPlace, onRead, onNearEnd, onWordsOnScreen };
  const userScrollRef = useRef<() => void>(() => {});

  const indexOf = useCallback(
    (spot: ScrollSpot) =>
      placedRef.current.findIndex((p) => p.surah === spot.surah && p.idx === spot.idx),
    []
  );
  const rectOf = useCallback(
    (i: number) => {
      const box = boxRef.current?.getBoundingClientRect();
      const placed = placedRef.current[i];
      if (!box || !placed) return null;
      const from = placed.el.getBoundingClientRect();
      const to = placed.end === placed.el ? from : placed.end.getBoundingClientRect();
      return { top: from.top - box.top, bottom: to.bottom - box.top };
    },
    [boxRef]
  );
  /** The last āyah for which `test` holds; it holds from the top down to it. */
  const lastWhere = useCallback((test: (i: number) => boolean) => {
    let lo = 0;
    let hi = placedRef.current.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (test(mid)) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  }, []);

  const scrollTo = useCallback(
    (spot: ScrollSpot, smooth: boolean) => {
      const box = boxRef.current;
      const i = indexOf(spot);
      const r = rectOf(i);
      if (!box || !r) return;
      const glide =
        smooth && !reduceMotion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      ownUntilRef.current = Date.now() + (glide ? 900 : 80);
      box.scrollTo({
        // A surah's first āyah brings its arch along.
        top: i === 0 ? 0 : box.scrollTop + r.top - headerPx,
        behavior: glide ? 'smooth' : 'instant',
      });
      heldRef.current = box.scrollTop;
      lastTopRef.current = box.scrollTop;
      currentRef.current = numberOf(spot);
    },
    [boxRef, indexOf, rectOf, reduceMotion, headerPx]
  );

  // The āyāt on the page, top to bottom.
  useLayoutEffect(() => {
    const words = new Map<string, number>(
      sections.flatMap((s) =>
        s.ayat.map((a, idx) => [`${s.surah}:${idx}`, a.arabic.split(' ').length] as const)
      )
    );
    const placed: Placed[] = [];
    let last = '';
    for (const el of boxRef.current?.querySelectorAll<HTMLElement>('[data-ayah]') ?? []) {
      const key = el.dataset.ayah ?? '';
      const before = placed[placed.length - 1];
      if (key === last && before) before.end = el;
      // An āyah whose beginning is on an earlier page, not shown, was not read here.
      else if (!('rest' in el.dataset)) {
        const [surah = 0, idx = 0] = key.split(':').map(Number);
        placed.push({ el, end: el, surah, idx, words: words.get(key) ?? 1 });
        last = key;
      }
    }
    placedRef.current = placed;
  }, [boxRef, sections, view]);

  // Open at the place, and keep it when the text is laid out anew.
  useLayoutEffect(() => {
    counterRef.current = new ScrollCounter(view);
    setHeaderAway(false);
    scrollTo(latest.current.start, false);
    let alive = true;
    // Web fonts arriving late move everything below them.
    void document.fonts?.ready.then(() => {
      if (alive && heldRef.current !== null) scrollTo(latest.current.start, false);
    });
    return () => {
      alive = false;
    };
  }, [view, origin, layoutKey, scrollTo]);

  const spotAt = (i: number): ScrollSpot | null => {
    const p = placedRef.current[i];
    return p ? { surah: p.surah, idx: p.idx } : null;
  };

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    let frame = 0;
    const onFrame = () => {
      frame = 0;
      const top = box.scrollTop;
      const moved = top - lastTopRef.current;
      const own = Date.now() < ownUntilRef.current;
      if (box.scrollHeight - top - box.clientHeight < box.clientHeight * 2) {
        latest.current.onNearEnd();
      }
      if (Math.abs(moved) > 6) {
        if (!own) {
          // At the end it is back, with the way out.
          const atEnd = box.scrollHeight - top - box.clientHeight < 8;
          setHeaderAway(moved > 0 && top > headerPx && !atEnd);
          userScrollRef.current();
        }
        lastTopRef.current = top;
      }
      if (own) {
        heldRef.current = top;
        return; // we know which āyah we are going to
      }
      if (heldRef.current !== null && Math.abs(top - heldRef.current) < HOLD_PX) return;
      heldRef.current = null;
      const line = box.clientHeight * READING_LINE;
      const i = lastWhere((n) => (rectOf(n)?.top ?? 0) <= line);
      const spot = spotAt(i);
      if (!spot || numberOf(spot) === currentRef.current) return;
      currentRef.current = numberOf(spot);
      latest.current.onPlace(spot);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(onFrame);
    };
    // The reader takes over: a glide of ours under way is theirs from here on.
    const takeOver = () => {
      ownUntilRef.current = 0;
    };
    const inputs = ['wheel', 'touchmove', 'pointerdown', 'keydown'] as const;
    for (const e of inputs) box.addEventListener(e, takeOver, { passive: true });
    box.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      for (const e of inputs) box.removeEventListener(e, takeOver);
      box.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [boxRef, lastWhere, rectOf, headerPx]);

  useEffect(() => {
    let last = Date.now();
    const id = window.setInterval(() => {
      const now = Date.now();
      const sec = Math.min(1, (now - last) / 1000);
      last = now;
      const box = boxRef.current;
      if (!box || !placedRef.current.length || document.hidden) return;
      const height = box.clientHeight;
      // A short surah may leave nothing to scroll: what follows is asked for here too.
      if (box.scrollHeight - box.scrollTop - height < height * 2) latest.current.onNearEnd();
      if (latest.current.paused) return;
      const onScreen: SeenAyah[] = [];
      let words = 0;
      let i = lastWhere((n) => n === 0 || (rectOf(n - 1)?.bottom ?? 0) <= 0);
      for (; i < placedRef.current.length; i++) {
        const r = rectOf(i);
        const p = placedRef.current[i];
        if (!r || !p || r.top >= height) break;
        onScreen.push({ i: numberOf(p), words: p.words, bottom: r.bottom });
        words += p.words;
      }
      latest.current.onWordsOnScreen(words);
      const atEnd = box.scrollHeight - box.scrollTop - height < 4;
      const read = counterRef.current.tick(sec, onScreen, height * READING_LINE, atEnd).map(spotOf);
      if (read.length) latest.current.onRead(read);
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [boxRef, lastWhere, rectOf]);

  /** Counts what was on screen long enough: the reader goes on to another surah. */
  const settle = useCallback((): ScrollSpot[] => counterRef.current.settle().map(spotOf), []);

  /** Something of this height was added above: what is being read stays where it is. */
  const addedAbove = useCallback(
    (px: number) => {
      const box = boxRef.current;
      if (!box) return;
      box.scrollTop += px;
      lastTopRef.current = box.scrollTop;
      if (heldRef.current !== null) heldRef.current = box.scrollTop;
    },
    [boxRef]
  );

  /** Is the āyah in comfortable view (not under the header or the player)? */
  const inView = useCallback(
    (spot: ScrollSpot) => {
      const r = rectOf(indexOf(spot));
      const height = boxRef.current?.clientHeight ?? 0;
      if (!r) return { whole: true, some: true };
      return {
        whole: r.top >= headerPx / 2 && r.bottom <= height - 110,
        some: r.bottom > 0 && r.top < height * 0.75,
      };
    },
    [boxRef, indexOf, rectOf, headerPx]
  );

  return { addedAbove, headerAway, setHeaderAway, scrollTo, settle, inView, userScrollRef };
}
