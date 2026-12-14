/** [first āyah, furthest āyah reached] of a reading, as numbers in the surah. */
export type ReadingReach = [number, number];

/**
 * One reading of a surah: which of its āyāt were already counted.
 *
 * An āyah counts once per READING, not once per day: whoever reads a surah three
 * times a day gets three readings. Stepping back to re-read a few āyāt for their
 * meaning, and "Continue" after leaving the page, stay inside the same reading.
 * A new one begins when the surah is opened from its start, or on "Start over"
 * or a jump to the first āyah.
 *
 * Positions are 0-based indexes in the surah.
 */
export class SurahReading {
  private from = 0;
  private furthest = 0;
  private counted = new Set<number>();

  /** A new reading that begins at this āyah. */
  restart(at = 0): void {
    this.from = at;
    this.furthest = at;
    this.counted = new Set();
  }

  /** Picks the last reading up again at `at`, with the stretch it had covered. */
  resume(at: number, reach?: readonly number[]): void {
    this.restart(at);
    const [first, last] = reach ?? [];
    if (!first || !last || last - 1 < at) return;
    this.from = first - 1;
    this.furthest = last - 1;
    for (let i = this.from; i < this.furthest; i++) this.counted.add(i);
  }

  /** Moving past an āyah reads it. Is that new reading? */
  pass(idx: number): boolean {
    const isNew = idx >= this.furthest && !this.counted.has(idx);
    this.furthest = Math.max(this.furthest, idx + 1);
    if (isNew) this.counted.add(idx);
    return isNew;
  }

  /** The reader chose a place in the jump menu. Returns true when that skips
   * āyāt, so reaching the end is no longer the whole surah. */
  jump(idx: number): boolean {
    if (idx === 0) {
      this.restart();
      return false;
    }
    const skips = idx > this.furthest;
    // Back over āyāt of this reading is stepping back, only faster.
    for (let i = idx; i < this.furthest; i++) {
      if (!this.counted.has(i)) {
        this.from = idx;
        this.furthest = idx;
        break;
      }
    }
    if (skips) {
      this.from = idx;
      this.furthest = idx;
    }
    return skips;
  }

  /** What to keep beside the saved place, for `resume`. */
  reach(): ReadingReach {
    return [this.from + 1, this.furthest + 1];
  }
}
