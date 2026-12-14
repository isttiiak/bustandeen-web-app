/** Āyāt per surah (index 0 unused), Kufan numbering: the same table as the
 * server's (backend/src/utils/surahAyahCounts.ts), checked against the bundled
 * Quran text in quranTracking.test.ts. */
export const SURAH_AYAH_COUNTS: readonly number[] = [
  0, 7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89,
  59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30,
  52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15,
  21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];

/** 0-based index of a surah's first āyah across the mushaf. */
export function surahStartIndex(surah: number): number {
  return SURAH_AYAH_COUNTS.slice(1, surah).reduce((sum, n) => sum + n, 0);
}
