/**
 * The pages of a muṣḥaf from Quran Foundation (QF): which word stands on which line. The "words"
 * are codes, each one a drawing in the font of that page alone: in any other font they show as
 * OTHER ARABIC LETTERS. So they are never shown without it, and never read as text.
 * Docs: https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering/
 */
import { BadCopyError, type Row } from './quranCopy.error.js';

export const MUSHAF_PAGES = 604;

/** The words of one āyah on one line */
interface MushafPart {
  surah: number;
  ayah: number;
  /** The āyah begins here, and not on a line before */
  begins?: true;
  /** In reading order. The mark with the āyah's number is the last one of its last part. */
  words: string[];
}
/** A surah's name, a basmala that is not an āyah, or words. Lines are wide unless `center`. */
export type MushafLine =
  { surah: number } | { basmala: string[] } | { center?: true; parts: MushafPart[] };

/** For each page the first āyah that begins there, as [surah, āyah]; page 1 first. */
export type MushafIndex = Array<[number, number]>;

/** The two decorated pages at the front have 8 lines, the others 15. */
const linesOn = (page: number): number => (page <= 2 ? 8 : 15);
/** Al-Fātiḥah has it as āyah 1, at-Tawbah has none. */
const hasBasmala = (surah: number): boolean => surah !== 1 && surah !== 9;

/** The lines of each page, and under 0 the index. Throws when a word or a line is not in place. */
export function mushafPages(
  rows: Row[],
  verses: ReadonlyArray<{ surah: number; ayah: number }>,
  wordsInQuran: number
): Map<number, MushafLine[] | MushafIndex> {
  const words = rows
    .filter((row) => row.record_type === 'mushaf_word')
    .map((row) => ({
      verse: Number(row.verse_id),
      place: Number(row.position_in_verse),
      page: Number(row.page_number),
      line: Number(row.line_number),
      isEnd: row.char_type_name === 'end',
      code: row.text,
    }))
    .sort((a, b) => a.verse - b.verse || a.place - b.place);
  // Each āyah also has the mark with its number.
  const expected = wordsInQuran + verses.length;
  if (words.length !== expected) {
    throw new BadCopyError(`${words.length} words on the pages, not ${expected}`);
  }

  // Every line of the muṣḥaf, in order. What stays empty is the place of a surah's heading.
  const lines: Array<{ page: number; line: number; content: MushafLine | null }> = [];
  const lineAt = new Map<string, number>();
  for (let page = 1; page <= MUSHAF_PAGES; page += 1) {
    for (let line = 1; line <= linesOn(page); line += 1) {
      lineAt.set(`${page}:${line}`, lines.length);
      lines.push({ page, line, content: null });
    }
  }
  const centered = new Set(
    rows
      .filter((row) => row.record_type === 'mushaf_line' && row.line_type === 'center')
      .map((row) => `${Number(row.page_number)}:${Number(row.line_number)}`)
  );

  const index = new Map<number, [number, number]>();
  const surahLine = new Map<number, number>();
  let at = 0;
  words.forEach((word, i) => {
    const verse = verses[word.verse - 1];
    const before = words[i - 1];
    const next = words[i + 1];
    const name = verse ? `${verse.surah}:${verse.ayah}` : `verse ${word.verse}`;
    const place = before?.verse === word.verse ? before.place + 1 : 1;
    const isLast = next?.verse !== word.verse;
    if (!verse || word.place !== place || word.isEnd !== isLast) {
      throw new BadCopyError(`a word of ${name} is missing or there twice`);
    }
    // A code is characters only: markup would mean that the format has changed.
    if (typeof word.code !== 'string' || !word.code.trim() || /[<&]/.test(word.code)) {
      throw new BadCopyError(`a word of ${name} has no code`);
    }
    const here = lineAt.get(`${word.page}:${word.line}`);
    if (here === undefined || here < at) throw new BadCopyError(`a word of ${name} has no line`);
    at = here;
    const begins = word.place === 1;
    if (begins && !index.has(word.page)) index.set(word.page, [verse.surah, verse.ayah]);
    if (begins && verse.ayah === 1) surahLine.set(verse.surah, here);

    const slot = lines[here]!;
    const { page, line } = slot;
    slot.content ??= {
      ...(page <= 2 || centered.has(`${page}:${line}`) ? { center: true as const } : {}),
      parts: [],
    };
    const { parts } = slot.content as { parts: MushafPart[] };
    const part = parts.at(-1);
    if (part && part.surah === verse.surah && part.ayah === verse.ayah) {
      part.words.push(word.code);
    } else {
      parts.push({ ...verse, ...(begins ? { begins } : {}), words: [word.code] });
    }
  });

  const basmala = words.filter((w) => w.verse === 1 && !w.isEnd).map((w) => w.code as string);
  for (const [surah, first] of surahLine) {
    const heading: MushafLine[] = hasBasmala(surah) ? [{ surah }, { basmala }] : [{ surah }];
    heading.reverse().forEach((content, i) => {
      const slot = lines[first - 1 - i];
      if (!slot || slot.content) throw new BadCopyError(`surah ${surah} has no room for its name`);
      slot.content = content;
    });
  }

  const pages = new Map<number, MushafLine[] | MushafIndex>();
  for (const { page, line, content } of lines) {
    if (!content) throw new BadCopyError(`line ${line} of page ${page} is empty`);
    const own = (pages.get(page) as MushafLine[] | undefined) ?? [];
    own.push(content);
    pages.set(page, own);
  }
  // On a page where no āyah begins, the next one to begin.
  const starts: MushafIndex = [];
  for (let page = MUSHAF_PAGES; page >= 1; page -= 1) {
    const first = index.get(page) ?? starts[0];
    if (!first) throw new BadCopyError(`no āyah begins on page ${page}`);
    starts.unshift(first);
  }
  return pages.set(0, starts);
}
