/**
 * Tafsir and transliteration from Quran Foundation (QF), for the reader on the website and in
 * the native app. The texts are scholars' own: never AI, never shortened, no word changed.
 * They live in memory only. QF's terms forbid them in this public repository, tests included.
 * Docs: https://api-docs.quran.foundation/docs/content_apis_versioned/4.0.0/list-ayah-tafsirs/
 */
import { SURAH_AYAH_COUNTS, ayahCountOf } from '../utils/surahAyahCounts.js';
import { htmlToParagraphs } from '../utils/htmlToParagraphs.js';
import { createQfCache, qfGet, QfUnavailableError } from './quranFoundation.client.js';

const PROVIDER = 'Quran Foundation';

interface TafsirEdition {
  id: number;
  name: string;
  /** Author or publisher, as QF names it (its resources/tafsirs list, 2026-12-26) */
  author: string;
  language: 'en' | 'bn';
  /** In quran.com's address of a tafsir page */
  slug: string;
}

/** In the order they are offered. The ids are QF's. */
const TAFSIR_EDITIONS: readonly TafsirEdition[] = [
  {
    id: 169,
    name: 'Ibn Kathir (Abridged)',
    author: 'Hafiz Ibn Kathir',
    language: 'en',
    slug: 'en-tafisr-ibn-kathir', // their spelling
  },
  {
    id: 168,
    name: "Ma'arif al-Qur'an",
    author: 'Mufti Muhammad Shafi',
    language: 'en',
    slug: 'en-tafsir-maarif-ul-quran',
  },
  {
    id: 817,
    name: 'Tazkirul Quran',
    author: 'Maulana Wahid Uddin Khan',
    language: 'en',
    slug: 'tazkirul-quran-en',
  },
  {
    id: 164,
    name: 'তাফসীর ইবনে কাসীর',
    author: 'Tawheed Publication',
    language: 'bn',
    slug: 'bn-tafseer-ibn-e-kaseer',
  },
  {
    id: 165,
    name: 'তাফসীর আহসানুল বায়ান',
    author: 'Bayaan Foundation',
    language: 'bn',
    slug: 'bn-tafsir-ahsanul-bayaan',
  },
  {
    id: 166,
    name: 'তাফসীর আবু বকর জাকারিয়া',
    author: 'King Fahd Quran Printing Complex',
    language: 'bn',
    slug: 'bn-tafsir-abu-bakr-zakaria',
  },
];

const EDITION_BY_ID = new Map(TAFSIR_EDITIONS.map((edition) => [edition.id, edition]));

/** Every āyah as "surah:ayah". Addresses for QF are built from these, never from a request. */
const VERSE_KEYS = new Map<string, string>(
  SURAH_AYAH_COUNTS.flatMap((count, surah) =>
    Array.from({ length: count }, (_, i): [string, string] => {
      const key = `${surah}:${i + 1}`;
      return [key, key];
    })
  )
);

export const isTafsirEdition = (id: number): boolean => EDITION_BY_ID.has(id);

export const listTafsirEditions = (): Array<Omit<TafsirEdition, 'slug'>> =>
  TAFSIR_EDITIONS.map(({ id, name, author, language }) => ({ id, name, author, language }));

interface Tafsir {
  /** The whole text: paragraphs separated by an empty line */
  text: string;
  resourceName: string;
  editionId: number;
  language: 'en' | 'bn';
  /** The same tafsir on quran.com */
  url: string;
  /** False when QF has no text here; `text` is then a sentence for clients that only know `text` */
  available: boolean;
  /** Always false: we never shorten a text. A client that sees true must say so. */
  cut: false;
  /** Which paragraphs of `text` are headings */
  headings: number[];
  /** The āyāt this one text explains, e.g. ["18:1", … "18:5"] */
  verses: string[];
  author: string;
  provider: string;
}

/** The āyāt QF says a text covers, in order. The one asked for is always among them. */
function versesOf(raw: unknown, asked: string): string[] {
  const keys = new Set([asked]);
  for (const key of Object.keys(raw && typeof raw === 'object' ? raw : {})) {
    if (VERSE_KEYS.has(key)) keys.add(key);
  }
  const place = (key: string): number => {
    const [surah = 0, ayah = 0] = key.split(':').map(Number);
    return surah * 1000 + ayah;
  };
  return [...keys].sort((a, b) => place(a) - place(b));
}

async function loadTafsir(edition: TafsirEdition, verse: string): Promise<Tafsir> {
  const path = `/content/api/v4/tafsirs/${edition.id}/by_ayah/${verse}`;
  let raw: Record<string, unknown> = {};
  try {
    const body = await qfGet('content.tafsirs.read', 'tafsir', path);
    const tafsir = (body as { tafsir?: Record<string, unknown> | null }).tafsir;
    if (!tafsir || Number(tafsir.resource_id) !== edition.id || typeof tafsir.text !== 'string') {
      throw new QfUnavailableError('tafsir: unexpected answer');
    }
    raw = tafsir;
  } catch (err) {
    // Some editions have no entry for some āyāt.
    if (!(err instanceof QfUnavailableError && err.status === 404)) throw err;
  }
  const { paragraphs, headings } = htmlToParagraphs(typeof raw.text === 'string' ? raw.text : '');
  return {
    text: paragraphs.join('\n\n') || 'No tafsir text is available for this āyah in this edition.',
    resourceName: typeof raw.resource_name === 'string' ? raw.resource_name : edition.name,
    editionId: edition.id,
    language: edition.language,
    url: `https://quran.com/${verse}/tafsirs/${edition.slug}`,
    available: paragraphs.length > 0,
    cut: false,
    headings,
    verses: versesOf(raw.verses, verse),
    author: edition.author,
    provider: PROVIDER,
  };
}

/** One text can be 80,000 characters long, so only some are kept. */
const rememberTafsir = createQfCache<Tafsir>(200);

/** The whole tafsir of an āyah. Throws `QfUnavailableError` when QF cannot answer. */
export async function getTafsir(surah: number, ayah: number, editionId: number): Promise<Tafsir> {
  const edition = EDITION_BY_ID.get(editionId);
  const verse = VERSE_KEYS.get(`${surah}:${ayah}`);
  if (!edition || !verse) throw new QfUnavailableError('unknown edition or āyah');
  return rememberTafsir(`${edition.id}:${verse}`, () => loadTafsir(edition, verse));
}

interface Transliteration {
  surah: number;
  /** One line per āyah; the first is āyah 1 */
  ayat: string[];
  name: string;
  /** QF names nobody */
  author: null;
  url: string;
  provider: string;
}

/** QF gives at most 50 āyāt at a time. */
const PAGE = 50;

/** The addresses of each surah's words, page by page. */
const WORD_PATHS = new Map<number, string[]>(
  Array.from({ length: 114 }, (_, i): [number, string[]] => [
    i + 1,
    Array.from(
      { length: Math.ceil(ayahCountOf(i + 1) / PAGE) },
      (_page, p) =>
        `/content/api/v4/verses/by_chapter/${i + 1}?words=true&language=en&per_page=${PAGE}&page=${p + 1}`
    ),
  ])
);

interface QfVerse {
  verse_key?: unknown;
  words?: Array<{
    char_type_name?: unknown;
    transliteration?: { text?: unknown } | null;
  } | null> | null;
}

/** An āyah's words joined by a space. A missing word is an error: it must not vanish unseen. */
function lineOf(verse: QfVerse | undefined, key: string): string {
  const words = verse?.verse_key === key && Array.isArray(verse.words) ? verse.words : [];
  const line = words
    .filter((word) => word?.char_type_name === 'word') // the others are the āyah's number and signs
    .map((word) => {
      const text = word?.transliteration?.text;
      if (typeof text !== 'string' || !text.trim()) {
        throw new QfUnavailableError('transliteration: a word is missing');
      }
      return text.trim();
    });
  if (line.length === 0) throw new QfUnavailableError('transliteration: unexpected answer');
  return line.join(' ');
}

/**
 * QF's word-by-word transliteration. Its full-āyah one (resource 57) is not used: words run
 * together in it, in 283 of the 286 āyāt of surah 2 (2026-12-26).
 */
async function loadTransliteration(surah: number, paths: string[]): Promise<Transliteration> {
  const pages = await Promise.all(
    paths.map((path) => qfGet('content.quran.read', 'transliteration', path))
  );
  const verses = pages.flatMap((page) => {
    const list = (page as { verses?: unknown }).verses;
    return Array.isArray(list) ? (list as QfVerse[]) : [];
  });
  return {
    surah,
    ayat: Array.from({ length: ayahCountOf(surah) }, (_, i) =>
      lineOf(verses.at(i), `${surah}:${i + 1}`)
    ),
    name: 'Word-by-word transliteration',
    author: null,
    url: `https://quran.com/${surah}`,
    provider: PROVIDER,
  };
}

const rememberTransliteration = createQfCache<Transliteration>(114);

/** A surah in Latin letters. Throws `QfUnavailableError` when QF cannot answer. */
export async function getTransliteration(surah: number): Promise<Transliteration> {
  const paths = WORD_PATHS.get(surah);
  if (!paths) throw new QfUnavailableError('unknown surah');
  return rememberTransliteration(String(surah), () => loadTransliteration(surah, paths));
}
