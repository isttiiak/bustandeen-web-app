/**
 * The muṣḥaf pages of the website's reader: which word stands where (our synced copy) and the
 * font of each page, both from Quran Foundation (QF).
 *
 * The fonts go through our server, so that a reader's device contacts nobody else, as our privacy
 * page promises. QF's terms allow keeping and handing on the font files as a part of the app,
 * with credit and an active developer account, and not as files offered by themselves.
 * Docs: https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering/
 */
import { readSurah } from './quranCopy.service.js';
import { QfUnavailableError } from './quranFoundation.client.js';
import type { MushafIndex, MushafLine } from './quranMushaf.shape.js';

/** QF's name for the muṣḥaf of its tajwīd fonts (QCF V4) */
export const MUSHAF_ID = 19;

const KEY = `mushafs:${MUSHAF_ID}`;
const FONTS = 'https://verses.quran.foundation/fonts/quran/hafs';
const TIMEOUT_MS = 10_000;
/** The largest is 425 KB (2026-12-27). */
const MAX_BYTES = 1_000_000;

/** `tajwid` holds its colours for light and dark, and the same page without them. The other two
 *  are for browsers that cannot choose between those: `tajwid-dark`, and `plain` in one colour. */
export const MUSHAF_FONTS = ['tajwid', 'tajwid-dark', 'plain'] as const;
export type MushafFont = (typeof MUSHAF_FONTS)[number];
const FOLDER: Record<MushafFont, string> = {
  tajwid: 'v4/colrv1/woff2',
  'tajwid-dark': 'v4/ot-svg/dark/woff2',
  plain: 'v2/woff2',
};

/** The lines of a page. Throws `QfUnavailableError` when there is no copy. */
export const getMushafPage = async (
  page: number
): Promise<{ page: number; lines: MushafLine[] }> => ({
  page,
  lines: await readSurah<MushafLine[]>(KEY, page),
});

/** The first āyah that begins on each page. Throws `QfUnavailableError` when there is no copy. */
export const getMushafIndex = async (): Promise<{ starts: MushafIndex }> => ({
  starts: await readSurah<MushafIndex>(KEY, 0),
});

/** The font of a page (woff2), unchanged. Throws `QfUnavailableError` when it cannot be had. */
export async function getMushafFont(font: MushafFont, page: number): Promise<Buffer> {
  let file: Buffer;
  try {
    const res = await fetch(`${FONTS}/${FOLDER[font]}/p${page}.woff2`, {
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new QfUnavailableError(`font: HTTP ${res.status}`, res.status);
    file = Buffer.from(await res.arrayBuffer());
  } catch (err) {
    if (err instanceof QfUnavailableError) throw err;
    throw new QfUnavailableError(`font: ${(err as Error)?.name ?? 'Error'}`);
  }
  if (file.length > MAX_BYTES || file.subarray(0, 4).toString('latin1') !== 'wOF2') {
    throw new QfUnavailableError('font: not a font file');
  }
  return file;
}
