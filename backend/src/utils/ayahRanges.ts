/**
 * Sets of āyāt stored as flat, sorted, inclusive pairs of 0-based indexes
 * across the mushaf: [from, to, from, to, ...]. Reading is nearly always
 * consecutive, so a day's reading is a handful of numbers.
 *
 * frontend/src/utils/ayahRanges.ts is the same maths for the optimistic count.
 */
export type AyahRanges = number[];

function toPairs(ranges: readonly number[]): Array<[number, number]> {
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i + 1 < ranges.length; i += 2) {
    const from = ranges.at(i);
    const to = ranges.at(i + 1);
    if (from !== undefined && to !== undefined) pairs.push([from, to]);
  }
  return pairs;
}

export function hasAyah(ranges: readonly number[], index: number): boolean {
  return toPairs(ranges).some(([from, to]) => index >= from && index <= to);
}

/** Adds āyāt to a set. `added` is how many of them were not in it yet. */
export function addAyat(
  ranges: readonly number[],
  indexes: readonly number[]
): { ranges: AyahRanges; added: number } {
  const fresh = [...new Set(indexes)].filter((i) => !hasAyah(ranges, i));
  if (!fresh.length) return { ranges: [...ranges], added: 0 };
  const pairs = [...toPairs(ranges), ...fresh.map((i): [number, number] => [i, i])].sort(
    (a, b) => a[0] - b[0]
  );
  const merged: Array<[number, number]> = [];
  for (const [from, to] of pairs) {
    const last = merged.at(-1);
    if (last && from <= last[1] + 1) last[1] = Math.max(last[1], to);
    else merged.push([from, to]);
  }
  return { ranges: merged.flat(), added: fresh.length };
}

/**
 * Moves the khatam bookmark over the āyāt read. It only ever moves across āyāt
 * that were read, in mushaf order: one read ahead of the bookmark waits in
 * `ahead` until the gap before it is read (two offline batches can arrive in
 * the wrong order), and one behind it was already part of this khatam.
 */
export function advanceKhatam(
  bookmark: number,
  ahead: readonly number[],
  indexes: readonly number[],
  total: number
): { bookmark: number; ahead: AyahRanges; advanced: number; completed: boolean } {
  const waiting = toPairs(
    addAyat(
      ahead,
      indexes.filter((i) => i >= bookmark)
    ).ranges
  );
  let pos = bookmark;
  const rest: Array<[number, number]> = [];
  for (const [from, to] of waiting) {
    if (from <= pos) pos = Math.max(pos, to + 1);
    else rest.push([from, to]);
  }
  const advanced = pos - bookmark;
  if (pos >= total) return { bookmark: 0, ahead: [], advanced, completed: true };
  return { bookmark: pos, ahead: rest.flat(), advanced, completed: false };
}
