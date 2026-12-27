// The pages of the muṣḥaf from Quran Foundation, through our server (backend
// quranMushaf.service.ts): which word stands on which line.
//
// Its "words" are codes, each one a drawing in the font of that page (mushafFont.ts). In any
// other font they show as OTHER ARABIC LETTERS, so they are only ever put on screen in that
// font, and never read out, copied or searched: for that there is our own Tanzil text.
//
// A page that has been opened is kept on the device, by the same rule as the translations.

import { API_BASE } from '../lib/apiBase.js';
import { idbGet, idbSet } from './idbCache.js';
import { isWithin, removeOld, type Kept } from './quranTranslationQf.js';

export const MUSHAF_PAGES = 604;

/** The words of one āyah on one line */
export interface MushafPart {
  surah: number;
  ayah: number;
  /** The āyah begins here, and not on a line before */
  begins?: true;
  words: string[];
}
export type MushafLine =
  { surah: number } | { basmala: string[] } | { center?: true; parts: MushafPart[] };
/** For each page the first āyah that begins there; page 1 first. */
export type MushafIndex = Array<[number, number]>;

const PREFIX = 'bustandeen_quran_qf_mushaf_';
const WAIT_MS = 10_000;

async function load<T>(name: string, path: string, read: (body: unknown) => T | undefined) {
  const key = PREFIX + name;
  const kept = await idbGet<Kept<T>>(key);
  if (kept && isWithin(kept, 1)) return kept.ayat;
  try {
    const res = await fetch(`${API_BASE}/api/quran/mushaf/${path}`, {
      signal: AbortSignal.timeout(WAIT_MS),
    });
    const value = res.ok ? read(await res.json()) : undefined;
    if (value === undefined) throw new Error(`Mushaf ${name}: HTTP ${res.status}`);
    await idbSet(key, { at: Date.now(), ayat: value } satisfies Kept<T>);
    void removeOld();
    return value;
  } catch (err) {
    if (kept) return kept.ayat;
    throw err;
  }
}

/** The lines of a page. Throws when there is neither an answer nor a copy. */
export const loadMushafPage = (page: number): Promise<MushafLine[]> =>
  load(String(page), `page?page=${page}`, (body) => {
    const { lines } = body as { lines?: MushafLine[] };
    return Array.isArray(lines) && lines.length ? lines : undefined;
  });

export const loadMushafIndex = (): Promise<MushafIndex> =>
  load('index', 'index', (body) => {
    const { starts } = body as { starts?: MushafIndex };
    return Array.isArray(starts) && starts.length === MUSHAF_PAGES ? starts : undefined;
  });

/** The page on which an āyah begins. */
export function pageOf(index: MushafIndex, surah: number, ayah: number): number {
  let page = 1;
  index.forEach(([s, a], i) => {
    if (s < surah || (s === surah && a <= ayah)) page = i + 1;
  });
  return page;
}

export const partsOf = (lines: MushafLine[]): MushafPart[] =>
  lines.flatMap((line) => ('parts' in line ? line.parts : []));
