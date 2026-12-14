import type { PrayerId } from '../models/SalatLog.js';

/**
 * What one tasbih or Ayatul Kursi mark adds to the zikr counter. The names and counts must
 * match the app's (frontend utils/salatPrefs.ts TASBIH_MODES), or the marks of auto-mark
 * would be counted under another zikr.
 */
export type TasbihMode = 'tahlil' | 'takbir34';

const TASBIH: Record<TasbihMode, ReadonlyArray<readonly [string, number]>> = {
  takbir34: [
    ['SubhanAllah', 33],
    ['Alhamdulillah', 33],
    ['Allahu Akbar', 34],
  ],
  tahlil: [
    ['SubhanAllah', 33],
    ['Alhamdulillah', 33],
    ['Allahu Akbar', 33],
    ['La ilaha illallahu wahdahu la sharika lah', 1],
  ],
};
const AYATUL_KURSI = 'Ayatul Kursi';

/** Counts added for one prayer, kept on its entry so exactly they can be taken back. */
export interface DhikrCredit {
  /** The counter day they were added to. */
  day: string;
  tasbeeh?: TasbihMode;
  ayatulKursi?: boolean;
}

export function creditCounts(credit: Omit<DhikrCredit, 'day'>): Array<readonly [string, number]> {
  return [
    ...(credit.tasbeeh ? TASBIH[credit.tasbeeh] : []),
    ...(credit.ayatulKursi ? [[AYATUL_KURSI, 1] as const] : []),
  ];
}

/** The counter day of a prayer: its own date, but the Hijri day begins at Maghrib. */
export function counterDayOf(date: string, prayer: PrayerId, mode: string | undefined): string {
  if (mode !== 'maghrib' || (prayer !== 'maghrib' && prayer !== 'isha')) return date;
  return new Date(Date.parse(`${date}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
}
