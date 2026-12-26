/**
 * Tafsir, transliteration and translations from Quran Foundation (QF), for the reader on the
 * website and in the native app. The texts are scholars' own: never AI, never shortened, no word
 * changed.
 * They are read from our private copy, which is synced daily (quranSync.service.ts). QF's terms
 * forbid them in this public repository, tests included.
 */
import { htmlToParagraphs } from '../utils/htmlToParagraphs.js';
import { readSurah } from './quranCopy.service.js';
import { QfUnavailableError } from './quranFoundation.client.js';
import type { TafsirEntry, TranslationEntry } from './quranSync.shape.js';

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

/**
 * The whole tafsir of an āyah. One text can explain several āyāt, and an āyah can stand in more
 * than one text: then all of them are given. Throws `QfUnavailableError` when there is no copy.
 */
export async function getTafsir(surah: number, ayah: number, editionId: number): Promise<Tafsir> {
  const edition = EDITION_BY_ID.get(editionId);
  if (!edition) throw new QfUnavailableError('unknown edition');
  const texts = (await readSurah<TafsirEntry[]>(`tafsirs:${edition.id}`, surah)).filter(
    ({ from, to }) => from <= ayah && ayah <= to
  );

  const paragraphs: string[] = [];
  const headings: number[] = [];
  // The very same text twice, for two parts of a group, is shown once.
  for (const html of new Set(texts.map((t) => t.html))) {
    const part = htmlToParagraphs(html);
    headings.push(...part.headings.map((i) => i + paragraphs.length));
    paragraphs.push(...part.paragraphs);
  }
  const from = Math.min(ayah, ...texts.map((t) => t.from));
  const to = Math.max(ayah, ...texts.map((t) => t.to));
  return {
    text: paragraphs.join('\n\n') || 'No tafsir text is available for this āyah in this edition.',
    resourceName: edition.name,
    editionId: edition.id,
    language: edition.language,
    url: `https://quran.com/${surah}:${ayah}/tafsirs/${edition.slug}`,
    available: paragraphs.length > 0,
    cut: false,
    headings,
    verses: Array.from({ length: to - from + 1 }, (_, i) => `${surah}:${from + i}`),
    author: edition.author,
    provider: PROVIDER,
  };
}

/** Bangla translations, in the order they are offered. Ids, names and publishers are QF's (its
 *  resources/translations list, 2026-12-26). */
const TRANSLATIONS = [
  { id: 213, name: 'Dr. Abu Bakr Muhammad Zakaria', author: 'Dr. Abu Bakr Muhammad Zakaria' },
  { id: 161, name: 'Taisirul Quran', author: 'Tawheed Publication' },
  { id: 162, name: 'Rawai Al-bayan', author: 'Bayaan Foundation' },
  { id: 163, name: 'Sheikh Mujibur Rahman', author: 'Darussalaam Publication' },
] as const;

export const TRANSLATION_IDS: readonly number[] = TRANSLATIONS.map(({ id }) => id);

interface Translation {
  id: number;
  surah: number;
  /** One text per āyah; the first is āyah 1 */
  ayat: string[];
  name: string;
  author: string;
  language: 'bn';
  url: string;
  provider: string;
}

/** A surah in one of our translations. Throws `QfUnavailableError` when there is no copy. */
export async function getTranslation(id: number, surah: number): Promise<Translation> {
  const edition = TRANSLATIONS.find((t) => t.id === id);
  if (!edition) throw new QfUnavailableError('unknown translation');
  const entries = await readSurah<TranslationEntry[]>(`translations:${id}`, surah);
  return {
    ...edition,
    surah,
    // Only markup goes, never a word.
    ayat: entries.map(({ text }) => htmlToParagraphs(text).paragraphs.join('\n')),
    language: 'bn',
    url: `https://quran.com/${surah}`,
    provider: PROVIDER,
  };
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

/**
 * A surah in Latin letters. Throws `QfUnavailableError` when there is no copy.
 *
 * This is QF's word-by-word transliteration. Its full-āyah one (resource 57) is not used: words
 * run together in it, in 283 of the 286 āyāt of surah 2 (2026-12-26).
 */
export async function getTransliteration(surah: number): Promise<Transliteration> {
  return {
    surah,
    ayat: await readSurah<string[]>('word_by_word_transliterations:60', surah),
    name: 'Word-by-word transliteration',
    author: null,
    url: `https://quran.com/${surah}`,
    provider: PROVIDER,
  };
}
