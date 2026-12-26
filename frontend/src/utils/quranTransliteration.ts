// The Quran in Latin letters: Quran Foundation's word-by-word transliteration,
// through our server (backend quranText.service.ts), with nothing changed in it.
//
// Until v5.228.2 this was alquran.cloud's `en.transliteration`. In about 30 āyāt
// that text misses or repeats whole words (17:2, 37:60, 13:23), and the one other
// copy found has the same damage, so it could not be mended.
//
// Kept in memory only.

import { fetchQfSurah } from './qfSurah.js';

const bySurah = new Map<number, string[]>();

/** One line per āyah. Undefined when it cannot be had whole: then no line is shown. */
export async function loadTransliteration(
  surah: number,
  ayahCount: number
): Promise<string[] | undefined> {
  const known = bySurah.get(surah);
  if (known) return known;
  const ayat = await fetchQfSurah(`transliteration?surah=${surah}`, ayahCount);
  if (!Array.isArray(ayat)) return undefined;
  bySurah.set(surah, ayat);
  return ayat;
}
