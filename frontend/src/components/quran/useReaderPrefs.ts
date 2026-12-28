import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getArabicFont, getFontPx, translitEnabled } from '../../utils/quranPrefs.js';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';
import { selectedTranslations, TRANSLATIONS } from '../../utils/quranData.js';

function readStoredPrefs() {
  return {
    arabicFont: getArabicFont(),
    baseFs: {
      arabic: getFontPx('arabic'),
      translation: getFontPx('translation'),
      translit: getFontPx('translit'),
      tafsir: getFontPx('tafsir'),
    },
    showTranslit: translitEnabled(),
  };
}

/** Room for the zoom buttons: a tablet or a computer, not a phone, turned or not. */
const ZOOM_SCREEN = '(min-width: 768px) and (min-height: 500px)';

/** The reader's typography, in-app zoom and the translations in use. */
export function useReaderPrefs() {
  useTranslation();
  // Typography prefs: read on mount and again when the settings drawer,
  // opened from the reader, closes (`reloadPrefs`).
  const [stored, setStored] = useState(readStoredPrefs);
  const reloadPrefs = useCallback(() => setStored(readStoredPrefs()), []);
  const { arabicFont, baseFs, showTranslit } = stored;
  // In-app ZOOM (Istiak's spec): big screens have room to spare — scale every
  // reader text together, without touching the browser zoom. Persisted.
  // Only there: on a phone the text sizes are in Quran settings, and a zoom kept
  // from a wider window must not stay on with no button to take it off.
  const canZoom = useMediaQuery(ZOOM_SCREEN);
  const [savedZoom, setZoom] = useState<number>(() => {
    const v = Number(localStorage.getItem('bustandeen_reader_zoom'));
    return Number.isFinite(v) && v >= 0.8 && v <= 1.8 ? v : 1;
  });
  const zoom = canZoom ? savedZoom : 1;
  const changeZoom = useCallback((delta: number) => {
    setZoom((z) => {
      const n = delta === 0 ? 1 : Math.min(1.8, Math.max(0.8, Math.round((z + delta) * 10) / 10));
      localStorage.setItem('bustandeen_reader_zoom', String(n));
      return n;
    });
  }, []);
  const fs = useMemo(
    () => ({
      arabic: Math.round(baseFs.arabic * zoom),
      translation: Math.round(baseFs.translation * zoom),
      translit: Math.round(baseFs.translit * zoom),
      tafsir: Math.round(baseFs.tafsir * zoom),
    }),
    [baseFs, zoom]
  );
  // The default translation follows the app's language: this hook re-renders
  // on a switch (useTranslation), and the read is a small storage lookup.
  const editions = selectedTranslations();
  const editionLabel = (id: string) => TRANSLATIONS.find((tf) => tf.id === id)?.label ?? id;

  return {
    arabicFont,
    showTranslit,
    canZoom,
    zoom,
    changeZoom,
    fs,
    editions,
    editionLabel,
    reloadPrefs,
  };
}
