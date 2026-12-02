// Salat preferences — mirrors utils/quranPrefs.ts. Plain localStorage (read
// synchronously; no zustand rehydrate race) so the salat tracker can read them
// on first paint. The prayer method and ʿAṣr school live in @bustandeen/core
// (packages/core/src/prayerSettings.ts), shared with the native app.
//
// Every reference below was verified on sunnah.com.

import { TAHLIL_NAME } from './zikrLibrary.js';

// ─── after-ṣalāh tasbīḥ ─────────────────────────────────────────────────────

/**
 * The two authentic ways to reach a hundred after every fard prayer.
 * Both are ṣaḥīḥ; the worshipper follows whichever they habitually pray, so
 * the app must not assume one. This setting tells the tracker how many counts
 * to credit when the "tasbīḥ" tag is tapped.
 */
export type TasbihMode = 'tahlil' | 'takbir34';

interface TasbihStep {
  /** Counter key in the zikr list — must match a CORE_ZIKR name exactly. */
  zikr: string;
  count: number;
}

export interface TasbihModeMeta {
  id: TasbihMode;
  label: string;
  summary: string;
  steps: TasbihStep[];
  source: string;
  sourceUrl: string;
  grade: string;
  virtue?: string;
}

export const TASBIH_MODES: TasbihModeMeta[] = [
  {
    id: 'tahlil',
    label: '33 · 33 · 33 + tahlīl',
    summary: 'Ninety-nine, then one tahlīl completes the hundred.',
    steps: [
      { zikr: 'SubhanAllah', count: 33 },
      { zikr: 'Alhamdulillah', count: 33 },
      { zikr: 'Allahu Akbar', count: 33 },
      { zikr: TAHLIL_NAME, count: 1 },
    ],
    source: 'Ṣaḥīḥ Muslim 597a',
    sourceUrl: 'https://sunnah.com/muslim:597',
    grade: 'Ṣaḥīḥ',
    virtue: '"His sins are forgiven even if they are like the foam of the sea."',
  },
  {
    id: 'takbir34',
    label: '33 · 33 · 34',
    summary: 'Thirty-four takbīrs complete the hundred.',
    steps: [
      { zikr: 'SubhanAllah', count: 33 },
      { zikr: 'Alhamdulillah', count: 33 },
      { zikr: 'Allahu Akbar', count: 34 },
    ],
    source: 'Ṣaḥīḥ Muslim 596a',
    sourceUrl: 'https://sunnah.com/muslim:596',
    grade: 'Ṣaḥīḥ',
    virtue: '"The repeaters of these after every prescribed prayer will never be disappointed."',
  },
];

// NOT 'bustandeen_tasbih_mode' — that key belongs to useUiStore's unrelated
// Zikr-counter countdown toggle (also called "tasbih mode"). The two used
// to collide on the same key: setting one silently corrupted the other's
// stored value (a boolean '1'/'0' doesn't match 'tahlil'/'takbir34', so
// getTasbihMode() below would silently fall back to the default the moment
// someone toggled the Zikr counter's tasbih mode on).
const TASBIH_KEY = 'bustandeen_tasbih_breakdown';
export const DEFAULT_TASBIH_MODE: TasbihMode = 'takbir34';

export function getTasbihMode(): TasbihMode {
  try {
    const v = localStorage.getItem(TASBIH_KEY);
    return v === 'takbir34' || v === 'tahlil' ? v : DEFAULT_TASBIH_MODE;
  } catch {
    return DEFAULT_TASBIH_MODE;
  }
}

export function setTasbihMode(mode: TasbihMode): void {
  try {
    localStorage.setItem(TASBIH_KEY, mode);
  } catch {
    /* private mode */
  }
}

export function tasbihModeMeta(mode: TasbihMode): TasbihModeMeta {
  return TASBIH_MODES.find((m) => m.id === mode) ?? TASBIH_MODES[0];
}

/** The dhikr deltas one tasbīḥ tag is worth, as a {name: amount} map ready for
 * useZikrStore.addCounts(). Pass sign -1 to reverse an un-tapped tag. */
export function tasbihDeltas(mode: TasbihMode, sign: 1 | -1 = 1): Record<string, number> {
  const out: Record<string, number> = {};
  for (const step of tasbihModeMeta(mode).steps) {
    out[step.zikr] = (out[step.zikr] ?? 0) + step.count * sign;
  }
  return out;
}

/** Ayat al-Kursi after every fard prayer — one recitation per tag.
 * "Whoever recites Ayat al-Kursi after every prescribed prayer, nothing
 * prevents him from entering Paradise except death."
 * an-Nasāʾī, ʿAmal al-Yawm wa'l-Layla — ṣaḥīḥ per al-Albānī
 * (Silsilah aṣ-Ṣaḥīḥah 972). */
export const AYATUL_KURSI_ZIKR = 'Ayatul Kursi';
export const AYATUL_KURSI_REF = {
  source: "an-Nasāʾī, ʿAmal al-Yawm wa'l-Layla 100",
  grade: 'Ṣaḥīḥ (al-Albānī, Silsilah aṣ-Ṣaḥīḥah 972)',
  virtue: 'Nothing prevents him from entering Paradise except death.',
};

// ─── auto-count dhikr toggle ────────────────────────────────────────────────

const AUTO_COUNT_KEY = 'bustandeen_salat_auto_count';
/** Existing behaviour for everyone today — tapping a tag has always also
 * credited the zikr counter until this setting existed. */
const DEFAULT_AUTO_COUNT_DHIKR = true;

export function getAutoCountDhikr(): boolean {
  try {
    const v = localStorage.getItem(AUTO_COUNT_KEY);
    return v === null ? DEFAULT_AUTO_COUNT_DHIKR : v === '1';
  } catch {
    return DEFAULT_AUTO_COUNT_DHIKR;
  }
}

export function setAutoCountDhikr(value: boolean): void {
  try {
    localStorage.setItem(AUTO_COUNT_KEY, value ? '1' : '0');
  } catch {
    /* private mode */
  }
}

/**
 * Tracks which of TODAY's tasbīḥ/Ayatul-Kursi tags actually credited the zikr
 * counter — needed because the auto-count setting above can be toggled
 * BETWEEN the moment a tag is marked and the moment it's un-marked, so
 * SalatLog's own `tasbeeh`/`ayatulKursi` booleans (meaning only "marked") can
 * no longer be trusted as a proxy for "a credit was given" when reversing one.
 *
 * Only ever meaningful for today — crediting itself never applies to a
 * back-dated entry (see SalatTracker.tsx's creditDhikr), so a day rollover
 * simply makes the previous day's record irrelevant; no explicit cleanup
 * needed, the single key is just overwritten with the new day's own record.
 */
const CREDITED_KEY = 'bustandeen_salat_dhikr_credited';
interface CreditedRecord {
  /** The prayer date. */
  date: string;
  /** The counter day the counts were added to (`true`: saved before v5.194.4). */
  credited: Record<string, boolean | string>;
}

function readCreditedRecord(today: string): Record<string, boolean | string> {
  try {
    const raw = localStorage.getItem(CREDITED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CreditedRecord;
    return parsed.date === today ? parsed.credited : {};
  } catch {
    return {};
  }
}

function writeCreditedRecord(today: string, credited: CreditedRecord['credited']): void {
  try {
    localStorage.setItem(CREDITED_KEY, JSON.stringify({ date: today, credited }));
  } catch {
    /* private mode */
  }
}

/**
 * Whether a credit was given that can still be taken back: a prayer keeps its prayer date
 * until Fajr, but the counter day can change in between (midnight or Maghrib mode), and
 * counts added to the day that closed must not be taken from the new one.
 */
export function wasDhikrCredited(
  today: string,
  prayer: string,
  type: 'tasbeeh' | 'ayatulKursi',
  counterDay?: string
): boolean {
  const on = readCreditedRecord(today)[`${prayer}:${type}`];
  if (typeof on === 'string') return counterDay === undefined || on === counterDay;
  return on ?? false;
}

export function setDhikrCredited(
  today: string,
  prayer: string,
  type: 'tasbeeh' | 'ayatulKursi',
  value: boolean,
  counterDay?: string
): void {
  const record = readCreditedRecord(today);
  const key = `${prayer}:${type}`;
  if (value) record[key] = counterDay ?? true;
  else delete record[key];
  writeCreditedRecord(today, record);
}

// ─── sunnah/nafl rak'ah guidance toggles ────────────────────────────────────

/** Sunnah Mu'akkadah (confirmed rawātib — Fajr/Dhuhr/Maghrib/Isha) guidance
 * shown once each prayer's time has started. On by default — same
 * always-visible precedent as the existing Witr reminder. */
const SHOW_SUNNAH_KEY = 'bustandeen_show_sunnah_guide';
const DEFAULT_SHOW_SUNNAH_GUIDE = true;

export function getShowSunnahGuide(): boolean {
  try {
    const v = localStorage.getItem(SHOW_SUNNAH_KEY);
    return v === null ? DEFAULT_SHOW_SUNNAH_GUIDE : v === '1';
  } catch {
    return DEFAULT_SHOW_SUNNAH_GUIDE;
  }
}

export function setShowSunnahGuide(value: boolean): void {
  try {
    localStorage.setItem(SHOW_SUNNAH_KEY, value ? '1' : '0');
  } catch {
    /* private mode */
  }
}

/** Ghair Mu'akkadah / lighter nafl guidance (4 before ʿAṣr, 2 before
 * Maghrib) — a separate toggle since these carry a lighter emphasis than
 * the confirmed rawātib and some users may only want the confirmed set. */
const SHOW_NAFL_KEY = 'bustandeen_show_nafl_guide';
const DEFAULT_SHOW_NAFL_GUIDE = false;

export function getShowNaflGuide(): boolean {
  try {
    const v = localStorage.getItem(SHOW_NAFL_KEY);
    return v === null ? DEFAULT_SHOW_NAFL_GUIDE : v === '1';
  } catch {
    return DEFAULT_SHOW_NAFL_GUIDE;
  }
}

export function setShowNaflGuide(value: boolean): void {
  try {
    localStorage.setItem(SHOW_NAFL_KEY, value ? '1' : '0');
  } catch {
    /* private mode */
  }
}

/** Morning/evening adhkār card on the tracker's Fajr and Maghrib cards while
 * their window is open (utils/todayTimeline.ts openAdhkar). On by default. */
const SALAT_ADHKAR_KEY = 'bustandeen_salat_adhkar';

export function getShowSalatAdhkar(): boolean {
  try {
    return localStorage.getItem(SALAT_ADHKAR_KEY) !== '0';
  } catch {
    return true;
  }
}

export function setShowSalatAdhkar(value: boolean): void {
  try {
    localStorage.setItem(SALAT_ADHKAR_KEY, value ? '1' : '0');
  } catch {
    /* private mode */
  }
}
