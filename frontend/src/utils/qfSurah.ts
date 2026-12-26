// A surah of one of Quran Foundation's texts, through our server.

import { API_BASE } from '../lib/apiBase.js';

/** Such a text must not keep the Arabic waiting for long. */
const WAIT_MS = 5000;

/** The texts, one per āyah. `'none'`: our server has this text no more, for example because Quran
 * Foundation withdrew it. Undefined when it cannot be had whole now: offline, slow or broken. */
export async function fetchQfSurah(
  path: string,
  ayahCount: number
): Promise<string[] | 'none' | undefined> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  try {
    const res = await fetch(`${API_BASE}/api/quran/${path}`, { signal: stop.signal });
    const { ayat, code } = (await res.json()) as { ayat?: unknown; code?: unknown };
    if (!res.ok) return String(code).endsWith('_unavailable') ? 'none' : undefined;
    const whole =
      Array.isArray(ayat) &&
      ayat.length === ayahCount &&
      ayat.every((text) => typeof text === 'string' && text.trim() !== '');
    return whole ? (ayat as string[]) : undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}
