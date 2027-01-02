import {
  dayTimeline,
  getPrayerFinalEndTime,
  type DayTimelineEntry,
  type DayTimelineForbiddenId,
  type DayTimelineNaflId,
  type PrayerTimesResult,
} from '@bustandeen/core';
import { type StoredLocation } from '../../utils/geocode.js';

// ─── Timeline types ───────────────────────────────────────────────────────────

interface PrayerTLEntry {
  kind: 'prayer';
  id: string;
  name: string;
  time: Date;
  endTime?: Date;
  finalEndTime?: Date; // when the window really closes, if later than endTime: ʿAṣr at sunset, ʿIshāʾ at Fajr
  isTrackable: boolean;
}
interface EventTLEntry {
  kind: 'event';
  label: string;
  /** PrayerGlyph id */
  glyph: string;
  time: Date;
  note: string;
}
export interface ForbiddenTLEntry {
  kind: 'forbidden';
  label: string;
  note: string;
  hadith: string;
  hadithUrl: string;
  start: Date;
  end: Date;
}
export interface NaflTLEntry {
  kind: 'nafl';
  label: string;
  arabicName: string;
  note: string;
  hadith: string;
  hadithUrl: string;
  /** PrayerGlyph id */
  glyph: string;
  start: Date;
  end: Date;
}
export type TLEntry = PrayerTLEntry | EventTLEntry | ForbiddenTLEntry | NaflTLEntry;

type T = (k: string, fallback: string) => string;

// The words of each entry, keyed by core's id. The times come from core's dayTimeline (packages/core/src/dayTimeline.ts),
// which the native app shares; only the wording lives here.
const PRAYER_NAMES: Record<string, [string, string]> = {
  fajr: ['prayerTimes.fajr', 'Fajr'],
  dhuhr: ['prayerTimes.dhuhr', 'Dhuhr'],
  asr: ['prayerTimes.asr', 'Asr'],
  maghrib: ['prayerTimes.maghrib', 'Maghrib'],
  isha: ['prayerTimes.isha', 'Isha'],
};

const FORBIDDEN: Record<
  DayTimelineForbiddenId,
  (t: T) => Omit<ForbiddenTLEntry, 'kind' | 'start' | 'end'>
> = {
  'forbidden-sunrise': (t) => ({
    label: t('prayerTimes.forbiddenSunrise', 'Forbidden: Around Sunrise'),
    note: t(
      'prayerTimes.forbiddenSunriseNote',
      'Salat is not allowed from sunrise until ~20 min after the sun has fully cleared the horizon.'
    ),
    hadith: t(
      'prayerTimes.forbiddenSunriseHadith',
      '"There is no prayer after the morning prayer until the sun rises." · Sahih al-Bukhari 586; "At three times the Prophet ﷺ forbade us to pray: when the sun begins to rise ... when it is at its zenith ... and when it is about to set." · Sahih Muslim 831'
    ),
    hadithUrl: 'https://sunnah.com/bukhari:586',
  }),
  'forbidden-zenith': (t) => ({
    label: t('prayerTimes.forbiddenZenith', "Forbidden: Istiwa' (Solar Zenith)"),
    note: t(
      'prayerTimes.forbiddenZenithNote',
      'The sun is directly overhead (~10 min before Dhuhr). Salat is forbidden until Dhuhr time begins.'
    ),
    hadith: t(
      'prayerTimes.forbiddenZenithHadith',
      '"At three times the Prophet ﷺ forbade us to pray ... when it is at its zenith." · Sahih Muslim 831'
    ),
    hadithUrl: 'https://sunnah.com/muslim:831',
  }),
  // The "forbidden time at sunset" is the ~17 minutes when the sun visibly
  // descends and turns yellow — NOT the full period from Asr to sunset.
  // Between Asr and this window, nafl prayer is permitted.
  'forbidden-sunset': (t) => ({
    label: t('prayerTimes.forbiddenSunset', 'Forbidden: At Sunset'),
    note: t(
      'prayerTimes.forbiddenSunsetNote',
      'Salat is forbidden during the ~17 minutes the sun visibly sets (turns yellow and descends to the horizon). This is the "time of sunset" mentioned in the hadith. Nafl is allowed between Asr and this window (Abū Dāwūd 1274). Obligatory (qada) make-up salat are permitted. Maghrib begins shortly after sunset.'
    ),
    hadith: t(
      'prayerTimes.forbiddenSunsetHadith',
      '"At three times the Prophet ﷺ forbade us to pray: ... when it is about to set." · Sahih Muslim 831; Sahih al-Bukhari 586'
    ),
    hadithUrl: 'https://sunnah.com/muslim:831',
  }),
};

const NAFL: Record<DayTimelineNaflId, (t: T) => Omit<NaflTLEntry, 'kind' | 'start' | 'end'>> = {
  'ishraq-duha': (t) => ({
    label: t('prayerTimes.ishraqDuha', 'Salat al-Ishraq / Duha'),
    arabicName: 'صلاة الإشراق / صلاة الضحى',
    note: t(
      'prayerTimes.ishraqDuhaNote',
      "2–8 voluntary rak'ahs. Best time is when the sun has risen well (Ishraq = 20 min after sunrise). Duha can continue until just before the solar zenith. A hadith reports a reward like Hajj and 'Umrah; scholars differ on its grade (see below)."
    ),
    hadith: t(
      'prayerTimes.ishraqDuhaHadith',
      '"Whoever prays Fajr in congregation, then sits remembering Allah until the sun rises, then prays two rak\'ahs — he will have a reward like that of Hajj and \'Umrah, complete, complete, complete." · Tirmidhi 586 (ḥasan, al-Albānī; ḍaʿīf, Darussalam); Duha: "The Prophet ﷺ used to pray Duha four rak\'ahs and would add more as Allah willed." · Sahih Muslim 719; Abu Hurayrah (RA): "My close friend advised me to pray two rak\'ahs of Duha and not to sleep before praying Witr." · Sahih al-Bukhari 1981'
    ),
    hadithUrl: 'https://sunnah.com/tirmidhi:586',
    glyph: 'ishraq',
  }),
  awwabin: (t) => ({
    label: t('prayerTimes.awwabin', 'Salat al-Awwabin'),
    arabicName: 'صلاة الأوابين',
    note: t(
      'prayerTimes.awwabinNote',
      "2–6 voluntary rak'ahs between Maghrib and Isha. Voluntary salat here is good; the hadith about its special reward is very weak."
    ),
    hadith: t(
      'prayerTimes.awwabinHadith',
      '"Whoever prays six rak\'ahs after Maghrib without speaking anything bad between them, those six rak\'ahs will be counted for him as equivalent to twelve years of worship." · Sunan Ibn Majah 1167 (very weak: ḍaʿīf jiddan, al-Albānī)'
    ),
    hadithUrl: 'https://sunnah.com/ibnmajah:1167',
    glyph: 'awwabin',
  }),
  tahajjud: (t) => ({
    label: t('prayerTimes.tahajjud', 'Tahajjud'),
    arabicName: 'صلاة التهجد',
    note: t(
      'prayerTimes.tahajjudNote',
      "Night salat in the last third of the night. The most virtuous voluntary salat after the obligatory ones. 2–12 rak'ahs; finish with Witr."
    ),
    hadith: t(
      'prayerTimes.tahajjudHadith',
      '"Our Lord, Blessed and Exalted, descends to the lowest heaven every night in the last third of it, saying: Who is calling upon Me so that I may answer him?" · Sahih al-Bukhari 1145, Sahih Muslim 758. "The best prayer after the obligatory prayers is the night prayer (Tahajjud)." · Sahih Muslim 1163'
    ),
    hadithUrl: 'https://sunnah.com/bukhari:1145',
    glyph: 'tahajjud',
  }),
};

/** `nightEnd`: the Fajr that closes the night shown. */
function toEntry(
  e: DayTimelineEntry,
  t: T,
  times: PrayerTimesResult,
  nightEnd: Date | undefined
): TLEntry {
  switch (e.kind) {
    case 'prayer': {
      const [key, fallback] = PRAYER_NAMES[e.id]!;
      const entry: PrayerTLEntry = {
        kind: 'prayer',
        id: e.id,
        name: t(key, fallback),
        isTrackable: true,
        time: e.time,
        endTime: e.endTime,
      };
      // ʿIshāʾ: better before the middle of the night, until the Fajr that closes it. Far north in summer it can
      // begin after the middle: then Fajr is its only end.
      if (e.id === 'isha' && nightEnd && nightEnd > e.endTime) {
        entry.finalEndTime = nightEnd;
      }
      // ʿAṣr: best end 17 minutes before sunset, final end sunset.
      if (e.id === 'asr') entry.finalEndTime = getPrayerFinalEndTime('asr', times);
      return entry;
    }
    case 'event':
      return {
        kind: 'event',
        label: t('prayerTimes.sunsetEvent', 'Sunset: Forbidden Window Ends'),
        glyph: 'maghrib',
        time: e.time,
        note: t(
          'prayerTimes.sunsetEventNote',
          'Sun sets. The sunset forbidden window ends. Maghrib begins shortly after.'
        ),
      };
    case 'forbidden':
      return { kind: 'forbidden', ...FORBIDDEN[e.id](t), start: e.start, end: e.end };
    case 'nafl':
      return { kind: 'nafl', ...NAFL[e.id](t), start: e.start, end: e.end };
  }
}

/** The page's timeline: core's entries (times, in order) with this page's words. */
export function buildTimeline(
  times: PrayerTimesResult,
  t: T,
  now: Date,
  location: StoredLocation | null
): TLEntry[] {
  const entries = dayTimeline(times, location, now);
  const tahajjud = entries.find((e) => e.id === 'tahajjud');
  const nightEnd = tahajjud?.kind === 'nafl' ? tahajjud.end : undefined;
  return entries.map((e) => toEntry(e, t, times, nightEnd));
}
