import { useEffect, useRef, type RefObject } from 'react';

/** Scrolls the returned ref's element into view when the page opens at `#<hash>`
 * (/settings/erase#nudge-history, /settings/erase#delete-account). The short wait lets the
 * sections above it take their height first. */
export function useScrollToHash(hash: string): RefObject<HTMLDivElement> {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.location.hash !== `#${hash}`) return;
    const timer = setTimeout(
      () => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      400
    );
    return () => clearTimeout(timer);
  }, [hash]);
  return ref;
}
