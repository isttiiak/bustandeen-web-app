/**
 * Turns a full copy from Quran Foundation ("snapshot") into what we keep, one entry per surah
 * (for a muṣḥaf, one per page: quranMushaf.shape.ts).
 * The words are never touched. A copy with anything missing or strange is refused whole, so that
 * the copy we already have stays in use.
 * Docs: https://api-docs.quran.foundation/docs/tutorials/content-sync/full-copies-and-recovery/
 */
import { SURAH_AYAH_COUNTS } from '../utils/surahAyahCounts.js';
import { BadCopyError, type Row } from './quranCopy.error.js';
import { mushafPages, type MushafIndex, type MushafLine } from './quranMushaf.shape.js';

export { BadCopyError };

export type TextGroup = 'tafsirs' | 'translations' | 'word_by_word_transliterations' | 'mushafs';

/** One tafsir text and the āyāt of this surah it explains. `html` is as QF wrote it. */
export interface TafsirEntry {
  from: number;
  to: number;
  html: string;
}
export interface TranslationEntry {
  text: string;
  /** Footnotes as QF sends them; left out when there are none */
  notes?: unknown[];
}
/** Tafsir: its texts in order. The others: one entry per āyah, the first is āyah 1. */
type SurahContent = TafsirEntry[] | TranslationEntry[] | string[];
/** Of a muṣḥaf: the lines of a page; under 0, where the pages begin. */
type PageContent = MushafLine[] | MushafIndex;

const SURAHS = Array.from({ length: 114 }, (_, i) => i + 1);

/** QF numbers the āyāt from 1 to 6236, in the order of the muṣḥaf. */
const VERSES: ReadonlyArray<{ surah: number; ayah: number }> = SURAHS.flatMap((surah) =>
  Array.from({ length: SURAH_AYAH_COUNTS[surah] ?? 0 }, (_, i) => ({ surah, ayah: i + 1 }))
);
const VERSE_KEYS = VERSES.map((v) => `${v.surah}:${v.ayah}`);

/** Every word of the Quran, as QF divides it (their docs, 2026-12-26). A missing last word of an
 *  āyah cannot be seen in any other way. */
const WORDS_IN_QURAN = 77_429;

/** An edition may have nothing on some āyāt, even on a surah: Ibn Kathir in English has none on
 *  surah 105 (2026-12-26). More empty ones than this mean that the copy is broken. */
const MAX_EMPTY_SURAHS = 5;

const filled = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

/** One value per āyah, in order, as lists per surah. */
function bySurah<T>(ofVerse: (key: string) => T): Map<number, T[]> {
  const surahs = new Map<number, T[]>(SURAHS.map((surah) => [surah, []]));
  VERSES.forEach(({ surah }, i) => surahs.get(surah)?.push(ofVerse(VERSE_KEYS[i] ?? '')));
  return surahs;
}

function tafsir(rows: Row[]): Map<number, TafsirEntry[]> {
  const surahs = new Map<number, TafsirEntry[]>(SURAHS.map((surah) => [surah, []]));
  for (const row of rows) {
    // Other āyāt of a group: their text is in another row.
    if (!filled(row.text)) continue;
    const first = VERSES[Number(row.start_verse_id) - 1];
    const last = VERSES[Number(row.end_verse_id) - 1];
    const own = Number(row.verse_id);
    if (
      !first ||
      !last ||
      VERSE_KEYS[own - 1] !== row.verse_key ||
      own < Number(row.start_verse_id) ||
      own > Number(row.end_verse_id)
    ) {
      throw new BadCopyError('a tafsir text has no clear place');
    }
    for (let surah = first.surah; surah <= last.surah; surah += 1) {
      surahs.get(surah)?.push({
        from: surah === first.surah ? first.ayah : 1,
        to: surah === last.surah ? last.ayah : (SURAH_AYAH_COUNTS[surah] ?? 0),
        html: row.text,
      });
    }
  }
  const empty = [...surahs.values()].filter((entries) => entries.length === 0).length;
  if (empty > MAX_EMPTY_SURAHS) throw new BadCopyError(`${empty} surahs are empty`);
  for (const entries of surahs.values()) entries.sort((a, b) => a.from - b.from || a.to - b.to);
  return surahs;
}

function translation(rows: Row[]): Map<number, TranslationEntry[]> {
  const byKey = new Map<string, TranslationEntry>();
  for (const row of rows) {
    const key = String(row.verse_key);
    if (!filled(row.text)) throw new BadCopyError(`${key} is empty`);
    if (byKey.has(key)) throw new BadCopyError(`${key} is there twice`);
    const notes = Array.isArray(row.foot_notes) ? (row.foot_notes as unknown[]) : [];
    byKey.set(key, { text: row.text, ...(notes.length ? { notes } : {}) });
  }
  return bySurah((key) => {
    const entry = byKey.get(key);
    if (!entry) throw new BadCopyError(`${key} is missing`);
    return entry;
  });
}

function transliteration(rows: Row[]): Map<number, string[]> {
  const byKey = new Map<string, string[]>();
  let count = 0;
  for (const row of rows) {
    if (row.char_type_name !== 'word') continue; // the āyah's number
    const key = String(row.verse_key);
    const place = Number(row.position) - 1;
    if (!filled(row.text) || !Number.isInteger(place) || place < 0) {
      throw new BadCopyError(`a word of ${key} is empty or has no place`);
    }
    const words = byKey.get(key) ?? [];
    if (words[place] !== undefined) throw new BadCopyError(`a word of ${key} is there twice`);
    words[place] = row.text.trim();
    byKey.set(key, words);
    count += 1;
  }
  if (count !== WORDS_IN_QURAN) throw new BadCopyError(`${count} words, not ${WORDS_IN_QURAN}`);
  return bySurah((key) => {
    const words = byKey.get(key) ?? [];
    // `includes` also finds the holes that a missing word leaves; `some` and `every` skip them.
    if (words.length === 0 || words.includes(undefined as never)) {
      throw new BadCopyError(`a word of ${key} is missing`);
    }
    return words.join(' ');
  });
}

const SHAPES: Record<TextGroup, (rows: Row[]) => Map<number, SurahContent | PageContent>> = {
  tafsirs: tafsir,
  translations: translation,
  word_by_word_transliterations: transliteration,
  mushafs: (rows) => mushafPages(rows, VERSES, WORDS_IN_QURAN),
};

/** What we keep of each surah (muṣḥaf: page). Throws `BadCopyError` when the copy is not whole. */
export function shapeCopy(
  group: TextGroup,
  id: number,
  body: unknown
): Map<number, SurahContent | PageContent> {
  const copy = body as { resource_group?: unknown; resource_id?: unknown; records?: unknown };
  if (copy.resource_group !== group || Number(copy.resource_id) !== id) {
    throw new BadCopyError('this is another text');
  }
  if (!Array.isArray(copy.records)) throw new BadCopyError('there are no rows');
  return SHAPES[group](copy.records as Row[]);
}
