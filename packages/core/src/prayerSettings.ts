// The prayer method and ʿAṣr school: the saved choice, else the country's convention, and the one-time offer of that
// convention to someone who had the old worldwide default. Moved from the website's frontend/src/utils/salatPrefs.ts;
// storage comes from the host (CoreEnv.kv) under the web's key names, so the setting syncs between web and app.

import {
  FALLBACK_PRAYER_DEFAULTS,
  countryFromTimeZone,
  deviceCountry,
  prayerDefaultsForCountry,
  type CalcMethodId,
  type PrayerDefaults,
} from './countryDefaults.js';
import { coreEnv } from './env.js';
import { nearBangladeshBorder } from './bangladeshBorder.js';
import { placeZone, readSavedPlace } from './placeClock.js';

// ─── ʿAṣr calculation school ────────────────────────────────────────────────

/**
 * The one genuine fiqh difference in the daily timetable: ʿAṣr begins when an
 * object's shadow equals its own length plus the noon shadow (Shāfiʿī, Mālikī,
 * Ḥanbalī) or TWICE its length (Ḥanafī). Because Ẓuhr runs until ʿAṣr starts,
 * moving one moves the other — a single setting governs both.
 */
export type AsrMadhab = 'standard' | 'hanafi';

const ASR_KEY = 'bustandeen_asr_madhab';
/** The worldwide fallback (adhan's default). The actual default for someone
 * who has not chosen is their country's (see regionPrayerDefaults below). */
export const DEFAULT_ASR_MADHAB: AsrMadhab = FALLBACK_PRAYER_DEFAULTS.asr;

export const ASR_MADHABS: { id: AsrMadhab; label: string; detail: string }[] = [
  {
    id: 'standard',
    label: 'Standard',
    detail:
      "Shāfiʿī · Mālikī · Ḥanbalī: ʿAṣr when the shadow equals the object's length. Ẓuhr ends earlier.",
  },
  {
    id: 'hanafi',
    label: 'Ḥanafī',
    detail:
      "ʿAṣr when the shadow is twice the object's length. ʿAṣr starts later, so Ẓuhr runs longer.",
  },
];

export function getAsrMadhab(): AsrMadhab {
  const kv = coreEnv().kv;
  try {
    const v = kv.getItem(ASR_KEY);
    return v === 'hanafi' || v === 'standard' ? v : regionPrayerDefaults().asr;
  } catch {
    return regionPrayerDefaults().asr;
  }
}

export function setAsrMadhab(m: AsrMadhab): void {
  const kv = coreEnv().kv;
  try {
    kv.setItem(ASR_KEY, m);
  } catch {
    /* private mode */
  }
}

/**
 * Which astronomical convention sets the Fajr/Isha twilight angles — the
 * biggest source of disagreement between prayer-time apps/mosques. Names
 * match adhan.js's `CalculationMethod.*()` factories (the website's utils/prayerTimes.ts
 * reads this and picks the matching one).
 */
export type CalculationMethodId = CalcMethodId;

const CALC_METHOD_KEY = 'bustandeen_calc_method';
/** The worldwide fallback; see regionPrayerDefaults for the real default. */
export const DEFAULT_CALC_METHOD: CalculationMethodId = FALLBACK_PRAYER_DEFAULTS.method;

export const CALC_METHODS: { id: CalculationMethodId; label: string; detail: string }[] = [
  {
    id: 'MoonsightingCommittee',
    label: 'Moonsighting Committee',
    detail: 'Worldwide fallback, used where no national convention is set. Common in the UK.',
  },
  {
    id: 'MuslimWorldLeague',
    label: 'Muslim World League',
    detail: 'Widely used across Europe, the Far East and parts of the US.',
  },
  {
    id: 'Egyptian',
    label: 'Egyptian General Authority',
    detail: 'Used in Egypt, parts of Africa, Syria, Iraq, Lebanon, Malaysia.',
  },
  {
    id: 'Karachi',
    label: 'University of Islamic Sciences, Karachi',
    detail: 'Used across Pakistan, Bangladesh, India, Afghanistan.',
  },
  {
    id: 'UmmAlQura',
    label: 'Umm al-Qura, Makkah',
    detail: 'Used in Saudi Arabia, with a fixed 90-minute Isha interval.',
  },
  { id: 'Dubai', label: 'Dubai', detail: 'Used in the UAE.' },
  {
    id: 'NorthAmerica',
    label: 'ISNA (North America)',
    detail: 'Islamic Society of North America.',
  },
  { id: 'Kuwait', label: 'Kuwait', detail: 'Used in Kuwait.' },
  { id: 'Qatar', label: 'Qatar', detail: 'Used in Qatar.' },
  { id: 'Singapore', label: 'Singapore', detail: 'Majlis Ugama Islam Singapura (MUIS).' },
  { id: 'Tehran', label: 'Tehran', detail: 'Institute of Geophysics, University of Tehran.' },
  { id: 'Turkey', label: 'Turkey (Diyanet)', detail: 'Presidency of Religious Affairs, Turkey.' },
];

export function getCalcMethod(): CalculationMethodId {
  const kv = coreEnv().kv;
  try {
    const v = kv.getItem(CALC_METHOD_KEY);
    return CALC_METHODS.some((m) => m.id === v)
      ? (v as CalculationMethodId)
      : regionPrayerDefaults().method;
  } catch {
    return regionPrayerDefaults().method;
  }
}

export function setCalcMethod(m: CalculationMethodId): void {
  const kv = coreEnv().kv;
  try {
    kv.setItem(CALC_METHOD_KEY, m);
  } catch {
    /* private mode */
  }
}

// ─── Country-aware defaults (audit T1.9) ─────────────────────────────────────

/** The defaults for someone who has not chosen a method or ʿAṣr school: what
 * most mosques in the saved place's country use, judged from its time zone
 * (placeClock.ts), else from the device's (countryDefaults.ts). Within 500 m of
 * Bangladesh's border they are Bangladesh's, on both sides and on any phone, as
 * its suhoor and iftar minutes are (timetableCountryAt): the minutes only go
 * with its own method (owner, 2026-12-28).
 * A saved choice always wins over this. */
export function regionPrayerDefaults(): PrayerDefaults {
  const place = readSavedPlace();
  return prayerDefaultsForCountry(
    place ? timetableCountryAt(place.latitude, place.longitude) : deviceCountry()
  );
}

/** The saved place's country (from its zone), else the device's: the one the
 * pickers name, and the country for the Automatic Hijri date when the profile
 * has none. A known zone outside the table gives null (the worldwide fallback), never the
 * phone's country: a Dhaka phone with Garissa, Kenya saved gets what the
 * Kenya pages show, not Bangladesh's convention (countryAt below). */
export function regionCountry(): string | null {
  const place = readSavedPlace();
  return place ? countryAt(place.latitude, place.longitude) : deviceCountry();
}

/** The country of the place at `lat`/`lng`, from its zone; the device's only
 * while the place's zone is unknown (zone map not loaded yet). Picks the
 * national timetable calibration in the website's utils/prayerTimes.ts, so a known zone
 * outside the table never borrows the phone's country. */
export function countryAt(lat: number, lng: number): string | null {
  const zone = placeZone(lat, lng);
  return zone ? countryFromTimeZone(zone) : deviceCountry();
}

/** The country whose timetable minutes (countryTimeAdjustments) and default method and ʿAṣr school apply at a place:
 * its own, but Bangladesh within 500 m of its border, on both sides and on any phone. Which side a place is on is not
 * certain there, and the minutes are the careful answer for a fast: suhoor ends 3 minutes earlier, iftar is 3 minutes
 * later (owner, 2026-12-27; the defaults: 2026-12-28). */
export function timetableCountryAt(lat: number, lng: number): string | null {
  return nearBangladeshBorder(lat, lng) ? 'BD' : countryAt(lat, lng);
}

const DEFAULTS_MIGRATED_FLAG = 'bustandeen_prayer_defaults_v1';
const SUGGEST_KEY = 'bustandeen_prayer_defaults_suggest';

/**
 * Runs once per device, before the first render (the website: main.tsx).
 *
 * Someone already using prayer times here (a saved location) but who never
 * picked a method or ʿAṣr school has been seeing the old worldwide default.
 * Switching them silently would move ʿAṣr by up to an hour overnight, so
 * their current settings are written down as an explicit choice instead,
 * and, if their country usually does it differently, a one-time card on the
 * Prayer Times page offers the local convention (they decide).
 * New users have no saved location yet, so they simply get the country
 * default from the start.
 */
export function migratePrayerDefaultsOnce(): void {
  const kv = coreEnv().kv;
  try {
    if (kv.getItem(DEFAULTS_MIGRATED_FLAG)) return;
    kv.setItem(DEFAULTS_MIGRATED_FLAG, '1');
    if (!kv.getItem('bustandeen_location')) return;

    let pinned = false;
    if (!kv.getItem(CALC_METHOD_KEY)) {
      kv.setItem(CALC_METHOD_KEY, FALLBACK_PRAYER_DEFAULTS.method);
      pinned = true;
    }
    if (!kv.getItem(ASR_KEY)) {
      kv.setItem(ASR_KEY, FALLBACK_PRAYER_DEFAULTS.asr);
      pinned = true;
    }
    // Only someone who never chose gets the offer; a deliberate choice of
    // both settings is never second-guessed.
    const region = regionPrayerDefaults();
    if (pinned && (getCalcMethod() !== region.method || getAsrMadhab() !== region.asr)) {
      kv.setItem(SUGGEST_KEY, '1');
    }
  } catch {
    /* private mode: nothing to migrate */
  }
}

export interface PrayerDefaultsSuggestion {
  countryCode: string;
  suggested: PrayerDefaults;
  current: PrayerDefaults;
}

/** The one-time "your country usually uses…" offer, or null. */
export function getPrayerDefaultsSuggestion(): PrayerDefaultsSuggestion | null {
  const kv = coreEnv().kv;
  try {
    if (kv.getItem(SUGGEST_KEY) !== '1') return null;
  } catch {
    return null;
  }
  const countryCode = regionCountry();
  if (!countryCode) return null;
  const suggested = regionPrayerDefaults();
  const current: PrayerDefaults = { method: getCalcMethod(), asr: getAsrMadhab() };
  if (current.method === suggested.method && current.asr === suggested.asr) return null;
  return { countryCode, suggested, current };
}

export function acceptPrayerDefaultsSuggestion(): void {
  const { method, asr } = regionPrayerDefaults();
  setCalcMethod(method);
  setAsrMadhab(asr);
  dismissPrayerDefaultsSuggestion();
}

export function dismissPrayerDefaultsSuggestion(): void {
  const kv = coreEnv().kv;
  try {
    kv.removeItem(SUGGEST_KEY);
  } catch {
    /* ignore */
  }
}
