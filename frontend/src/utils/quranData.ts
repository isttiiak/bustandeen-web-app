// Quran text + metadata loaders. The Arabic is the bundled Tanzil Uthmani
// text (public/quran/uthmani/, audit T2.6); surah metadata and translations
// come from the free alquran.cloud API, cached hard in IndexedDB so each is
// fetched exactly once ever. From our server: the transliteration
// (quranTransliteration.ts) and more Bangla translations (quranTranslationQf.ts).
//
// This used to live in localStorage, but a full Quran cache (114 surahs ×
// translation-edition combos, 50-500 KB each) routinely approached or
// exceeded the ~5 MB localStorage quota that every OTHER feature in the app
// also shares — writes would silently fail once full. IndexedDB has a much
// larger practical quota and doesn't block the main thread on large reads.

import { SURAH_AYAH_COUNTS } from './surahAyahCounts.js';
import { SURAH_NAMES_BN } from './surahNamesBn.js';
import { SURAH_MEANINGS_BN } from './surahMeaningsBn.js';
import { mendTranslation } from './translationFixes.js';
import { isQfTranslation, loadQfTranslation } from './quranTranslationQf.js';
import { loadTransliteration } from './quranTransliteration.js';
import { soonOr } from './soonOr.js';
import { idbGet, idbRemove, idbSet } from './idbCache.js';

export interface SurahMeta {
  number: number;
  name: string; // Arabic
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType?: string;
}

export interface AyahText {
  /** 1-based within the surah */
  numberInSurah: number;
  /** Global ayah number 1..6236 — used for per-ayah audio + khatam math */
  number: number;
  arabic: string;
  /** Translation texts in the same order as the requested edition ids */
  translations: string[];
  /** Latin pronunciation (Quran Foundation, word by word) — present only
   * when the reader has transliteration enabled */
  transliteration?: string;
  /** On a surah's first āyah: the basmala `arabic` opens with, when it is not
   * part of the āyah itself */
  bismillah?: string;
}

/** The āyah's own words, without the basmala in front of a surah's first one. */
export function ayahWithoutBasmala(a: AyahText): string {
  return a.bismillah ? a.arabic.slice(a.bismillah.length + 1) : a.arabic;
}

/** Translations the reader can show (up to two at once — Istiak's spec). */
export const TRANSLATIONS = [
  { id: 'en.sahih', label: 'English: Ṣaḥīḥ International' },
  { id: 'bn.bengali', label: 'Bengali: মুহিউদ্দীন খান' },
  { id: 'bn.hoque', label: 'Bengali: জহুরুল হক' },
  { id: 'qf.213', label: 'Bengali: আবু বকর জাকারিয়া' },
  { id: 'qf.161', label: 'Bengali: তাইসীরুল কুরআন' },
  { id: 'qf.162', label: 'Bengali: রাওয়াই আল-বায়ান' },
  { id: 'qf.163', label: 'Bengali: মুজিবুর রহমান' },
] as const;

/** Surah display name in the app's current language — the Bengali table is a
 * transliteration (how the Arabic name is written in Bengali script), not a
 * meaning translation, to match `englishName`'s convention. */
export function surahDisplayName(
  meta: Pick<SurahMeta, 'number' | 'englishName'>,
  lang: string
): string {
  if (lang === 'bn') return SURAH_NAMES_BN[meta.number] ?? meta.englishName;
  return meta.englishName;
}

/** Surah MEANING in the app's current language (e.g. "The Opening" /
 * "সূচনা") — sourced from quran.com's own API, one of this app's two
 * authorized reference sources. Parallel to `englishNameTranslation`. */
export function surahMeaningDisplay(
  meta: Pick<SurahMeta, 'number' | 'englishNameTranslation'>,
  lang: string
): string {
  if (lang === 'bn') return SURAH_MEANINGS_BN[meta.number] ?? meta.englishNameTranslation;
  return meta.englishNameTranslation;
}

const LANG_TO_TRANSLATION: Record<string, string> = {
  en: 'en.sahih',
  bn: 'bn.bengali',
};

const TRANSLATIONS_KEY = 'bustandeen_quran_translations';
/** Set ('1') the moment the user picks translations in Quran settings. */
const TRANSLATIONS_MANUAL_KEY = 'bustandeen_quran_translations_manual';

/** The translation that goes with the app's current language. */
function languageTranslation(): string {
  let lang = 'en';
  try {
    lang = localStorage.getItem('bustandeen_lang') ?? document.documentElement.lang ?? 'en';
  } catch {
    /* private mode: English */
  }
  return LANG_TO_TRANSLATION[lang.slice(0, 2).toLowerCase()] ?? 'en.sahih';
}

/**
 * The translations the reader shows (up to two).
 *
 * Until the user chooses in Quran settings, the first one follows the app's
 * language (Bangla app, Bangla translation), worked out on every read and never
 * stored: the global language button does NOT write this setting. A choice
 * made in settings is saved (and synced across devices) and then stays, whatever
 * the language button does (Istiak, 2026-11-28).
 *
 * Older builds wrote the language's translation into the same key when the
 * language changed. Such a lone default (no manual flag) still follows the
 * language; any other saved value is treated as a real choice.
 */
export function selectedTranslations(): string[] {
  const byLanguage = languageTranslation();
  try {
    const raw = localStorage.getItem(TRANSLATIONS_KEY);
    if (raw === null) return [byLanguage];
    const valid = (JSON.parse(raw) as string[])
      .filter((id) => TRANSLATIONS.some((t) => t.id === id))
      .slice(0, 2);
    if (!valid.length) return [byLanguage];
    const manual = localStorage.getItem(TRANSLATIONS_MANUAL_KEY) === '1';
    const legacyAuto =
      valid.length === 1 && Object.values(LANG_TO_TRANSLATION).includes(valid[0] ?? '');
    return manual || !legacyAuto ? valid : [byLanguage];
  } catch {
    return [byLanguage];
  }
}

/** Saves a translation choice made in Quran settings as a deliberate one. */
export function saveTranslationChoice(next: string[]): void {
  // The flag first, so a device that pulls only one of the two never sees a
  // choice without its flag.
  localStorage.setItem(TRANSLATIONS_MANUAL_KEY, '1');
  localStorage.setItem(TRANSLATIONS_KEY, JSON.stringify(next));
}

const SURAH_META_KEY = 'bustandeen_surah_meta_v1';

/** One-time move of a value cached under `localStorageKey` into IndexedDB —
 * returns it and frees the localStorage entry, instead of discarding a
 * perfectly good cache and paying for a refetch. */
function migrateFromLocalStorage<T>(localStorageKey: string): T | undefined {
  try {
    const raw = localStorage.getItem(localStorageKey);
    if (!raw) return undefined;
    localStorage.removeItem(localStorageKey);
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

export async function loadSurahList(): Promise<SurahMeta[]> {
  const fromIdb = await idbGet<SurahMeta[]>(SURAH_META_KEY);
  if (fromIdb) return fromIdb;
  const migrated = migrateFromLocalStorage<SurahMeta[]>(SURAH_META_KEY);
  if (migrated) {
    void idbSet(SURAH_META_KEY, migrated); // persist it into IndexedDB going forward
    return migrated;
  }
  const res = await fetch('https://api.alquran.cloud/v1/surah');
  const data = (await res.json()) as { data: SurahMeta[] };
  const list = data.data.map((s) => ({
    number: s.number,
    name: s.name,
    englishName: s.englishName,
    englishNameTranslation: s.englishNameTranslation,
    numberOfAyahs: s.numberOfAyahs,
    revelationType: s.revelationType,
  }));
  await idbSet(SURAH_META_KEY, list);
  return list;
}

/** One surah of the bundled Tanzil Uthmani text (audit T2.6), written by
 * scripts/build-quran-text.mjs from data/tanzil/quran-uthmani.xml. The ayah
 * strings are Tanzil's, verbatim: never edit, trim or normalise them. */
export interface TanzilSurah {
  notice: string;
  source: string;
  surah: number;
  name: string;
  /** Global number (1..6236) of the first ayah */
  start: number;
  /** Absent for al-Fātiḥah (where it is ayah 1) and at-Tawbah */
  bismillah?: string;
  ayahs: string[];
}

/** Served from /quran/uthmani/{n}.json; the service worker keeps every surah
 * that has been opened, so it reads offline afterwards. */
export async function loadTanzilSurah(surah: number): Promise<TanzilSurah> {
  const res = await fetch(`/quran/uthmani/${surah}.json`);
  if (!res.ok) throw new Error(`Quran text ${surah}: HTTP ${res.status}`);
  return (await res.json()) as TanzilSurah;
}

/** The Arabic of each ayah as the reader shows it. Ayah 1 carries the
 * basmala in front, as it always has here (alquran.cloud joined the same two
 * Tanzil strings with a space); al-Fātiḥah counts it as its first ayah and
 * at-Tawbah has none. */
export function arabicAyahs(s: TanzilSurah): string[] {
  return s.ayahs.map((text, i) => (i === 0 && s.bismillah ? `${s.bismillah} ${text}` : text));
}

interface AyahExtras {
  translations: string[];
}

/** The transliteration edition asked for together with the translations until
 * v5.228.2. It is damaged (see quranTransliteration.ts): never shown again. */
const OLD_TRANSLIT_EDITION = 'en.transliteration';

/** Translations for one surah, from alquran.cloud, cached in IndexedDB. Older
 * copies are reused so nobody downloads them again: those kept together with
 * the old transliteration, and those from before v5.78.0, when the Arabic came
 * from the same request (`bustandeen_surah_text_*_v2`). Only their translations
 * are taken over; the old copies are deleted. */
async function loadAyahExtras(surah: number, eds: string[]): Promise<AyahExtras[]> {
  const extrasKey = (ids: string[]) => `bustandeen_surah_extras_${surah}_${ids.join('+')}_v1`;
  const textKey = (ids: string[]) => `bustandeen_surah_text_${surah}_${ids.join('+')}_v2`;
  const withOldTranslit = [...eds, OLD_TRANSLIT_EDITION];
  const key = extrasKey(eds);
  const cached = await idbGet<AyahExtras[]>(key);
  if (cached) return cached;

  for (const oldKey of [extrasKey(withOldTranslit), textKey(eds), textKey(withOldTranslit)]) {
    const old =
      (await idbGet<AyahExtras[]>(oldKey)) ?? migrateFromLocalStorage<AyahExtras[]>(oldKey);
    if (!old) continue;
    const extras = old.map(({ translations }) => ({ translations }));
    await idbSet(key, extras);
    void idbRemove(oldKey);
    return extras;
  }

  const res = await fetch(`https://api.alquran.cloud/v1/surah/${surah}/editions/${eds.join(',')}`);
  if (!res.ok) throw new Error(`Translations ${surah}: HTTP ${res.status}`);
  const data = (await res.json()) as {
    data: Array<{ ayahs: Array<{ text: string }> }>;
  };
  const extras: AyahExtras[] = (data.data[0]?.ayahs ?? []).map((_, i) => ({
    translations: data.data.map((tr) => tr?.ayahs?.[i]?.text ?? ''),
  }));
  await idbSet(key, extras);
  return extras;
}

const arabicOf = (text: TanzilSurah): AyahText[] =>
  arabicAyahs(text).map((arabic, i) => ({
    numberInSurah: i + 1,
    number: text.start + i,
    arabic,
    translations: [],
    ...(i === 0 && text.bismillah ? { bismillah: text.bismillah } : {}),
  }));

/** Only the Arabic of a surah: bundled, so nothing is asked of another site. */
export async function loadSurahArabic(surah: number): Promise<AyahText[]> {
  return arabicOf(await loadTanzilSurah(surah));
}

/** Arabic (Uthmani, bundled Tanzil text) + the selected translations (1–2)
 * for one surah, plus the transliteration when requested (pronunciation aid).
 * If the translations can't be fetched (offline and not cached yet) the Arabic
 * still loads, with empty translations; the next open tries again. The same
 * goes for the transliteration, which is not kept for offline.
 *
 * With `onLate` the Arabic waits for those lines only a moment. What was not there by
 * then is empty in the answer, and `onLate` gets the surah again once all have come. */
export async function loadSurahText(
  surah: number,
  editions?: string[],
  withTranslit = false,
  onLate?: (ayat: AyahText[]) => void
): Promise<AyahText[]> {
  const eds = (editions?.length ? editions : selectedTranslations()).slice(0, 2);

  const count = SURAH_AYAH_COUNTS[surah] ?? 0;
  const fromApi = eds.filter((id) => !isQfTranslation(id));

  // Each is filled in when it comes.
  let extras: AyahExtras[] | undefined;
  const fromQf: Array<string[] | undefined> = [];
  let translit: string[] | undefined;
  let whole = false;
  const lines = Promise.all([
    fromApi.length &&
      loadAyahExtras(surah, fromApi).then(
        (got) => (extras = got),
        () => undefined
      ),
    ...eds.map(
      async (id, e) =>
        isQfTranslation(id) && (fromQf[e] = await loadQfTranslation(id, surah, count))
    ),
    withTranslit && loadTransliteration(surah, count).then((got) => (translit = got)),
  ]).then(() => (whole = true));

  const [text] = await Promise.all([
    loadTanzilSurah(surah),
    onLate ? soonOr(lines, undefined) : lines,
  ]);
  const compose = (): AyahText[] =>
    arabicOf(text).map((a, i) => ({
      ...a,
      // Mended here and not when saving, so copies already on a device are too.
      translations: eds.map((id, e) =>
        isQfTranslation(id)
          ? (fromQf[e]?.[i] ?? '')
          : mendTranslation(id, surah, i + 1, extras?.[i]?.translations[fromApi.indexOf(id)] ?? '')
      ),
      ...(withTranslit ? { transliteration: translit?.[i] ?? '' } : {}),
    }));
  // In a turn of its own, so that it never comes before the answer itself.
  if (!whole && onLate) void lines.then(() => setTimeout(() => onLate(compose())));
  return compose();
}

/** EveryAyah's per-āyah folders, one per reciter in Quran settings. Each was
 * checked (HTTP 206, CORS open) on 2026-12-04; Dossari and Husary for the last
 * āyah of all 114 surahs, the rest on samples across the mushaf. */
const EVERYAYAH_FOLDERS: Record<string, string> = {
  dossari: 'Yasser_Ad-Dussary_128kbps',
  abdulbasit: 'Abdul_Basit_Murattal_192kbps',
  husary: 'Husary_128kbps',
  sudais: 'Abdurrahmaan_As-Sudais_192kbps',
  maher: 'MaherAlMuaiqly128kbps',
  minshawi: 'Minshawy_Murattal_128kbps',
};

/** One āyah's recitation. Yasser Al-Dossari unless another reciter is chosen;
 * Alafasy keeps coming from the Islamic Network CDN, numbered across the mushaf. */
export function ayahAudioUrl(surah: number, ayah: AyahText, reciterId = 'dossari'): string {
  if (reciterId === 'alafasy') {
    return `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${ayah.number}.mp3`;
  }
  const folder = EVERYAYAH_FOLDERS[reciterId] ?? EVERYAYAH_FOLDERS.dossari;
  const pad = (n: number) => String(n).padStart(3, '0');
  return `https://everyayah.com/data/${folder}/${pad(surah)}${pad(ayah.numberInSurah)}.mp3`;
}

// ── Juz lookup (standard 30-juz boundaries by surah:ayah) ─────────────────────
const JUZ_STARTS: Array<[number, number]> = [
  [1, 1],
  [2, 142],
  [2, 253],
  [3, 93],
  [4, 24],
  [4, 148],
  [5, 82],
  [6, 111],
  [7, 88],
  [8, 41],
  [9, 93],
  [11, 6],
  [12, 53],
  [15, 1],
  [17, 1],
  [18, 75],
  [21, 1],
  [23, 1],
  [25, 21],
  [27, 56],
  [29, 46],
  [33, 31],
  [36, 28],
  [39, 32],
  [41, 47],
  [46, 1],
  [51, 31],
  [58, 1],
  [67, 1],
  [78, 1],
];

export function juzOf(surah: number, ayah: number): number {
  let juz = 1;
  for (let i = 0; i < JUZ_STARTS.length; i++) {
    const [s, a] = JUZ_STARTS[i]!;
    if (surah > s || (surah === s && ayah >= a)) juz = i + 1;
    else break;
  }
  return juz;
}

/** surah/ayah-in-surah for a 0-based global ayah index (khatam position). */
export function locateGlobalAyah(
  index: number,
  surahs: SurahMeta[]
): { surah: number; ayah: number } {
  let rest = index;
  for (const s of surahs) {
    if (rest < s.numberOfAyahs) return { surah: s.number, ayah: rest + 1 };
    rest -= s.numberOfAyahs;
  }
  return { surah: 114, ayah: 6 };
}
