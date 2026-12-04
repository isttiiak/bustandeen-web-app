/**
 * Where the listener stopped in each surah (Listen page), on this device only.
 *
 * The saved second is `audio.currentTime`: what was actually heard. When the
 * connection drops, playback stops where the buffer ran out, so the saved
 * point is still the last moment heard, not how far the download got.
 *
 * A position belongs to one reciter's file (each recites at its own pace), so
 * it is offered again only for that reciter. Every Listen file is a
 * constant-bitrate MP3 served with byte ranges (checked 2026-12-04 for all
 * seven reciters), so the browser lands on the saved second exactly.
 */

const KEY = 'bustandeen_listen_pos';
/** Less than this into a surah is not worth a prompt. */
export const LISTEN_RESUME_MIN_SEC = 5;
/** Keep the most recent surahs only. */
const MAX_ENTRIES = 30;

interface SavedPos {
  /** reciter id */
  r: string;
  /** seconds heard */
  t: number;
  /** saved at (ms), for pruning */
  at: number;
}

function readAll(): Record<string, SavedPos> {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, SavedPos>) : {};
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, SavedPos>): void {
  const entries = Object.entries(all)
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, MAX_ENTRIES);
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Storage full or blocked: the prompt simply won't be offered.
  }
}

/** The saved second for this surah and reciter, or null. */
export function savedListenPos(surah: number, reciter: string): number | null {
  const p = readAll()[String(surah)];
  if (!p || p.r !== reciter || !Number.isFinite(p.t) || p.t < LISTEN_RESUME_MIN_SEC) return null;
  return p.t;
}

export function saveListenPos(surah: number, reciter: string, sec: number): void {
  if (!Number.isFinite(sec) || sec < LISTEN_RESUME_MIN_SEC) return;
  const all = readAll();
  all[String(surah)] = { r: reciter, t: Math.round(sec * 10) / 10, at: Date.now() };
  writeAll(all);
}

export function clearListenPos(surah: number): void {
  const all = readAll();
  if (!(String(surah) in all)) return;
  delete all[String(surah)];
  writeAll(all);
}
