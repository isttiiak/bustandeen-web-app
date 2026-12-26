import { useCallback, useState, useSyncExternalStore } from 'react';
import {
  getPageLook,
  setPageLook,
  setTajwidColours,
  tajwidColours,
  type PageLook,
} from '../../../utils/quranPrefs.js';

function onThemeChange(tell: () => void) {
  const seen = new MutationObserver(tell);
  seen.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  return () => seen.disconnect();
}
const isDark = () => document.documentElement.dataset.theme !== 'bustandeen-light';

/** How the Page view looks: our text or the muṣḥaf, and there with or without its colours. */
export function usePageLook() {
  const [look, setLook] = useState(getPageLook);
  const [colours, setColours] = useState(tajwidColours);
  const dark = useSyncExternalStore(onThemeChange, isDark);
  const changeLook = useCallback((next: PageLook) => {
    setPageLook(next);
    setLook(next);
  }, []);
  const changeColours = useCallback((on: boolean) => {
    setTajwidColours(on);
    setColours(on);
  }, []);
  return { look, colours, dark, changeLook, changeColours };
}
export type PageLookState = ReturnType<typeof usePageLook>;
