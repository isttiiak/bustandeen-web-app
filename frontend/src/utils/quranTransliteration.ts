// The Quran in Latin letters: Quran Foundation's word-by-word transliteration,
// through our server (backend quranText.service.ts), with nothing changed in it.
//
// Until v5.228.1 this was alquran.cloud's `en.transliteration`. In about 30 āyāt
// that text misses or repeats whole words (17:2, 37:60, 13:23), and the one other
// copy found has the same damage, so it could not be mended.
//
// Kept in memory only: Quran Foundation allows no lasting copy on a device.

import { API_BASE } from '../lib/apiBase.js';

const bySurah = new Map<number, string[]>();

/** An aid under the Arabic must not keep the Arabic waiting for long. */
const WAIT_MS = 5000;

/** One line per āyah. Undefined when it cannot be had whole: then no line is shown. */
export async function loadTransliteration(
  surah: number,
  ayahCount: number
): Promise<string[] | undefined> {
  const known = bySurah.get(surah);
  if (known) return known;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    const res = await fetch(`${API_BASE}/api/quran/transliteration?surah=${surah}`, {
      signal: stop.signal,
    });
    if (!res.ok) return undefined;
    const { ayat } = (await res.json()) as { ayat?: unknown };
    const whole =
      Array.isArray(ayat) &&
      ayat.length === ayahCount &&
      ayat.every((line) => typeof line === 'string' && line.trim() !== '');
    if (!whole) return undefined;
    bySurah.set(surah, ayat as string[]);
    return ayat as string[];
  } catch {
    return undefined; // offline, too slow, or not our server's answer
  } finally {
    clearTimeout(timer);
  }
}
