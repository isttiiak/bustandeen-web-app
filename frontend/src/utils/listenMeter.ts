/**
 * How much of a recitation was really heard, measured from where the audio is,
 * not from a ticking timer.
 *
 * A phone with its screen off freezes the page's timers and its `timeupdate`
 * events while the recitation plays on. A clock that ticked once a second
 * showed 11:09 for a 20:55 surah, and the jump in position on waking up was
 * mistaken for a seek, so those āyāt were lost too. The position is the truth:
 * whatever it moved by since the last look was heard, as long as that much time
 * has really passed and nobody moved the seek bar.
 */

/** Timing slack between the audio clock and the wall clock. */
const SLACK_SEC = 2;
/** Gaps this small between two heard stretches are joined. */
const JOIN_SEC = 0.75;

export class ListenMeter {
  private pos = 0;
  private wall: number | null = null;
  /** Heard stretches of the file, sorted and apart */
  private heard: Array<[number, number]> = [];

  /** Playback starts, resumes or was moved by the listener: measure from here. */
  markAt(pos: number, now: number): void {
    this.pos = pos;
    this.wall = now;
  }

  /** The position now. Returns the seconds spent listening since the last look,
   * and when the last of them was (the phone may wake up long after the end).
   * `afresh`: these seconds begin a new listening, what was heard before is done.
   * `speed`: at 1.5x a minute of listening covers a minute and a half of the file. */
  advance(pos: number, now: number, afresh = false, speed = 1): { sec: number; until: number } {
    // Nothing has started since the last reset: a surah that ended still has its
    // position at the end, and that is not two more seconds of listening.
    if (this.wall === null) return { sec: 0, until: now };
    const wall = this.wall;
    const moved = pos - this.pos;
    const passed = Math.max(0, (now - wall) / 1000);
    const sec = moved > 0 ? Math.min(moved / speed, passed + SLACK_SEC) : 0;
    this.markAt(pos, now);
    if (sec > 0 && afresh) this.heard = [];
    if (sec > 0) this.addHeard(pos - sec * speed, pos);
    return { sec, until: Math.min(now, wall + sec * 1000) };
  }

  private addHeard(from: number, to: number): void {
    const next: Array<[number, number]> = [];
    let [a, b] = [from, to];
    for (const [x, y] of this.heard) {
      if (y < a - JOIN_SEC || x > b + JOIN_SEC) next.push([x, y]);
      else [a, b] = [Math.min(a, x), Math.max(b, y)];
    }
    next.push([a, b]);
    this.heard = next.sort((p, q) => p[0] - q[0]);
  }

  /** Seconds of the file heard at least once: hearing a passage again adds none. */
  heardSec(): number {
    return this.heard.reduce((sum, [a, b]) => sum + b - a, 0);
  }

  /** The listener goes on from where an earlier visit stopped. Returns the āyāt
   * that visit had finished; the one it stopped in is whole once its rest is
   * heard. */
  continueFrom(pos: number, duration: number, total: number): number[] {
    if (!(duration > 0) || !(total > 0)) return [];
    const each = duration / total;
    const slack = Math.min(JOIN_SEC, each / 4); // as in ayatHeard
    const done = Math.min(total, Math.floor((pos + slack) / each));
    if (pos > done * each) this.addHeard(done * each, pos);
    return Array.from({ length: done }, (_, i) => i + 1);
  }

  /** The āyāt heard whole, taking each as an equal share of the file: the full
   * surah files carry no āyah times, so this is a close estimate. */
  ayatHeard(duration: number, total: number): number[] {
    if (!(duration > 0) || !(total > 0)) return [];
    const each = duration / total;
    const slack = Math.min(JOIN_SEC, each / 4);
    const out: number[] = [];
    for (let i = 0; i < total; i++) {
      const [from, to] = [i * each + slack, (i + 1) * each - slack];
      if (this.heard.some(([a, b]) => a <= from && b >= to)) out.push(i + 1);
    }
    return out;
  }

  /** A new file, or the same one from the top. */
  reset(): void {
    this.pos = 0;
    this.wall = null;
    this.heard = [];
  }
}
