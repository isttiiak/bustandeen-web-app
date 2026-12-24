/** Without case, accents, Arabic vowel marks and typed quote marks, so
 *  "subhanallah" finds "Subḥānallāh" and سبحان finds سُبْحَانَ. */
const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\p{M}ʿʾ’'`]/gu, '')
    .toLowerCase();

/** The library entries that contain every word typed. */
export function searchLibrary<
  T extends { name: string; arabic: string; meaning: string; transliteration?: string },
>(items: T[], typed: string): T[] {
  const words = plain(typed).split(/\s+/).filter(Boolean);
  if (words.length === 0) return items;
  return items.filter((item) => {
    const text = plain([item.name, item.transliteration, item.meaning, item.arabic].join(' '));
    return words.every((word) => text.includes(word));
  });
}
