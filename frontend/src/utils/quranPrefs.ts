// Reader typography preferences (Istiak's spec, v4.9):
// - selectable Arabic font, with the EASIEST-to-read one as default
// - free-range px sliders for arabic / translation / transliteration / tafsir
// - optional transliteration line (Quran Foundation, through our server)

export interface ArabicFont {
  id: string;
  label: string;
  stack: string;
}

/** Order matters: the first is the default. Both are corrected copies of known
 * fonts (styles/quranFonts.css). The ids are the ones already saved on devices
 * and in the profile, so nobody has to choose again. */
export const ARABIC_FONTS: ArabicFont[] = [
  {
    id: 'clean',
    label: 'Clean: easiest to read (default)',
    stack: "'Bustandeen Naskh', Tahoma, 'Segoe UI', 'Noto Naskh Arabic', serif",
  },
  {
    id: 'naskh',
    label: 'Traditional: like a printed book',
    stack: "'Bustandeen Quran', 'Noto Naskh Arabic', 'Times New Roman', serif",
  },
];

const FONT_KEY = 'bustandeen_arabic_font';

export function getArabicFont(): ArabicFont {
  const saved = localStorage.getItem(FONT_KEY);
  // 'uthmani' (Amiri) was removed on 2026-12-27. The phone app still has it, so a
  // synced profile can bring it back: it shows as the traditional one here.
  const id = saved === 'uthmani' ? 'naskh' : saved;
  return ARABIC_FONTS.find((f) => f.id === id) ?? ARABIC_FONTS[0]!;
}
export function setArabicFont(id: string): void {
  localStorage.setItem(FONT_KEY, id);
}

// ── Font size sliders (px) ───────────────────────────────────────────────────

export type FontKind = 'arabic' | 'translation' | 'translit' | 'tafsir';

export const FONT_RANGES: Record<FontKind, { min: number; max: number; def: number }> = {
  arabic: { min: 22, max: 52, def: 30 },
  translation: { min: 12, max: 26, def: 15 },
  translit: { min: 11, max: 24, def: 14 },
  tafsir: { min: 13, max: 28, def: 17 },
};

const sizeKey = (kind: FontKind) => `bustandeen_qfs_${kind}`;

export function getFontPx(kind: FontKind): number {
  const { min, max, def } = FONT_RANGES[kind];
  const v = Number(localStorage.getItem(sizeKey(kind)));
  return Number.isFinite(v) && v >= min && v <= max ? v : def;
}
export function setFontPx(kind: FontKind, px: number): void {
  localStorage.setItem(sizeKey(kind), String(px));
}

// ── Transliteration toggle ───────────────────────────────────────────────────

const TRANSLIT_KEY = 'bustandeen_quran_translit';

/** On unless it was turned off (Istiak, 2026-12-15): the one-āyah and list
 * views carry the pronunciation and the meaning. */
export function translitEnabled(): boolean {
  return localStorage.getItem(TRANSLIT_KEY) !== '0';
}
/** Share cards carry it only for someone who turned it on themselves. */
export function translitChosen(): boolean {
  return localStorage.getItem(TRANSLIT_KEY) === '1';
}
export function setTranslitEnabled(on: boolean): void {
  localStorage.setItem(TRANSLIT_KEY, on ? '1' : '0');
}

// ── How the reader lays out the āyāt ─────────────────────────────────────────

const VIEW_KEY = 'bustandeen_quran_view';

/** one: an āyah at a time · list: a surah to scroll, an āyah per row ·
 * page: Arabic only, flowing on from surah to surah. */
export const READER_VIEWS = ['one', 'list', 'page'] as const;
export type ReaderView = (typeof READER_VIEWS)[number];

export function getReaderView(): ReaderView {
  const v = localStorage.getItem(VIEW_KEY);
  return READER_VIEWS.find((x) => x === v) ?? 'one';
}
export function setReaderView(view: ReaderView): void {
  localStorage.setItem(VIEW_KEY, view);
}

const PAGE_LOOK_KEY = 'bustandeen_quran_page_look';

/** The Page view: our own text (as until v5.233.0), or the pages of the muṣḥaf. */
export type PageLook = 'text' | 'mushaf';

export function getPageLook(): PageLook {
  return localStorage.getItem(PAGE_LOOK_KEY) === 'mushaf' ? 'mushaf' : 'text';
}
export function setPageLook(look: PageLook): void {
  localStorage.setItem(PAGE_LOOK_KEY, look);
}

const TAJWID_KEY = 'bustandeen_quran_tajwid';

/** The tajwīd colours on the muṣḥaf pages: on unless turned off. */
export function tajwidColours(): boolean {
  return localStorage.getItem(TAJWID_KEY) !== '0';
}
export function setTajwidColours(on: boolean): void {
  localStorage.setItem(TAJWID_KEY, on ? '1' : '0');
}

// ── Listening → ayat counting toggle ────────────────────────────────────────

const LISTEN_COUNTS_KEY = 'bustandeen_quran_listen_counts';

export function listenCountsAsAyat(): boolean {
  const v = localStorage.getItem(LISTEN_COUNTS_KEY);
  return v !== '0';
}
export function setListenCountsAsAyat(on: boolean): void {
  localStorage.setItem(LISTEN_COUNTS_KEY, on ? '1' : '0');
}

// ── Reader: play the next āyah on its own ───────────────────────────────────

const AUTOPLAY_KEY = 'bustandeen_quran_autoplay';

/** Off by default: the reader recites one āyah per tap unless this is on. */
export function autoPlayAyat(): boolean {
  return localStorage.getItem(AUTOPLAY_KEY) === '1';
}
export function setAutoPlayAyat(on: boolean): void {
  localStorage.setItem(AUTOPLAY_KEY, on ? '1' : '0');
}

const AUTONEXT_KEY = 'bustandeen_quran_autonext';

/** With auto-play on: move to the next āyah when one ends (on by default).
 * Off, the reader stays on the āyah (its meaning, its tafsir) and the next
 * āyah plays by itself only when the reader opens it. */
export function autoNextAyah(): boolean {
  return localStorage.getItem(AUTONEXT_KEY) !== '0';
}
export function setAutoNextAyah(on: boolean): void {
  localStorage.setItem(AUTONEXT_KEY, on ? '1' : '0');
}

// ── Recitation speed (the reader and Listen) ────────────────────────────────

const SPEED_KEY = 'bustandeen_quran_speed';
/** Heard at once by a recitation that is playing. */
export const SPEED_EVENT = 'bustandeen:quran-speed';

export const RECITATION_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5] as const;

export function getRecitationSpeed(): number {
  const v = Number(localStorage.getItem(SPEED_KEY));
  return RECITATION_SPEEDS.find((s) => s === v) ?? 1;
}
export function setRecitationSpeed(speed: number): void {
  localStorage.setItem(SPEED_KEY, String(speed));
  window.dispatchEvent(new Event(SPEED_EVENT));
}
/** Sets both rates: loading another recording puts `playbackRate` back to the
 * default one. The browser keeps the voice's pitch. */
export function applyRecitationSpeed(audio: HTMLMediaElement): void {
  const speed = getRecitationSpeed();
  audio.defaultPlaybackRate = speed;
  audio.playbackRate = speed;
}

// ── Reciter + translations (also read directly by quranData.ts) ────────────

const RECITER_KEY = 'bustandeen_reciter';

export function getReciterId(): string {
  return localStorage.getItem(RECITER_KEY) || 'dossari';
}
export function setReciterId(id: string): void {
  localStorage.setItem(RECITER_KEY, id);
}

/** The reader's one-āyah recitation has its own reciter (Istiak, 2026-12-04):
 * someone may listen to whole surahs from one voice and read with another. */
const AYAH_RECITER_KEY = 'bustandeen_ayah_reciter';

export function getAyahReciterId(): string {
  return localStorage.getItem(AYAH_RECITER_KEY) || 'dossari';
}
export function setAyahReciterId(id: string): void {
  localStorage.setItem(AYAH_RECITER_KEY, id);
}
