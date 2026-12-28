import { useEffect, useState } from 'react';
import { getThemeMode, setThemeMode, THEME_MODE_EVENT, type ThemeMode } from '../utils/theme.js';

/** The chosen theme mode, live: the navbar switch can change it while a screen is open. */
export function useThemeMode(): [ThemeMode, (mode: ThemeMode) => void] {
  const [mode, setMode] = useState<ThemeMode>(getThemeMode);
  useEffect(() => {
    const sync = () => setMode(getThemeMode());
    window.addEventListener(THEME_MODE_EVENT, sync);
    return () => window.removeEventListener(THEME_MODE_EVENT, sync);
  }, []);
  return [
    mode,
    (next) => {
      setThemeMode(next);
      setMode(next);
    },
  ];
}
