/** Where the khatam bookmark lands after these āyāt (0-based across the mushaf):
 * it crosses them in order only, so one behind it, or one after a gap, does not
 * move it. The server does the same (backend/src/utils/ayahRanges.ts). */
export function khatamAfter(bookmark: number, indexes: readonly number[]): number {
  let pos = bookmark;
  for (const i of [...indexes].sort((a, b) => a - b)) if (i === pos) pos++;
  return pos;
}
