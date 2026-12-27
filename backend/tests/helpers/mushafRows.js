import { SURAH_AYAH_COUNTS } from '../../src/utils/surahAyahCounts.js';

// A made-up muṣḥaf in Quran Foundation's format: their pages may not be in this public
// repository. Right are the number of words, pages and lines, and that every surah has room for
// its heading; which word stands where is not.

const WORDS = 77_429;
const LINES = 2 * 8 + 602 * 15;

const VERSES = SURAH_AYAH_COUNTS.flatMap((count, surah) =>
  Array.from({ length: count }, (_, i) => ({ surah, ayah: i + 1 }))
);

/** The word and mark rows, and the line rows, of mushaf 19. */
export function mushafRows() {
  const each = Math.floor(WORDS / VERSES.length);
  const more = WORDS % VERSES.length;
  const bySurah = new Map();
  VERSES.forEach(({ surah, ayah }, v) => {
    const count = each + (v < more ? 1 : 0);
    const own = bySurah.get(surah) ?? [];
    for (let n = 1; n <= count + 1; n += 1) {
      own.push({
        record_type: 'mushaf_word',
        mushaf_id: 19,
        verse_id: v + 1,
        position_in_verse: n,
        char_type_name: n > count ? 'end' : 'word',
        text: n > count ? `end-${surah}:${ayah}` : `code-${surah}:${ayah}:${n}`,
      });
    }
    bySurah.set(surah, own);
  });

  const headingLines = (surah) => (surah === 1 || surah === 9 ? 1 : 2);
  const forWords = LINES - 226;
  const total = WORDS + VERSES.length;
  const lines = new Map(
    [...bySurah].map(([surah, own]) => [
      surah,
      Math.max(1, Math.floor((forWords * own.length) / total)),
    ])
  );
  const used = [...lines.values()].reduce((a, b) => a + b, 0);
  lines.set(2, lines.get(2) + forWords - used);

  const placeOf = (line) =>
    line < 16
      ? { page_number: Math.floor(line / 8) + 1, line_number: (line % 8) + 1 }
      : { page_number: Math.floor((line - 16) / 15) + 3, line_number: ((line - 16) % 15) + 1 };
  const rows = [{ record_type: 'mushaf', id: 19, pages_count: 604, lines_per_page: 15 }];
  let line = 0;
  for (const [surah, own] of bySurah) {
    line += headingLines(surah);
    const count = lines.get(surah);
    own.forEach((row, i) =>
      rows.push({ ...row, ...placeOf(line + Math.floor((i * count) / own.length)) })
    );
    line += count;
  }
  // The very last line of the muṣḥaf stands in the middle.
  rows.push({ record_type: 'mushaf_line', ...placeOf(LINES - 1), line_type: 'center' });
  return rows;
}
