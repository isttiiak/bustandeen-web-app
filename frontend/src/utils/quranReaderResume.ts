import type { ReadingReach } from './surahReading.js';

// ── Resume tracking: where the reader left off, per surah ─────────────────────
// localStorage is the fast cache; the SERVER copy (QuranProfile.readerPos) is
// the source of truth so the same account resumes at the same āyah on every
// device (Istiak: web said āyah 12, phone said 3 — critical bug).
const RESUME_KEY = 'bustandeen_reader_pos';
/** Beside each position, the stretch its reading had covered (surahReading.ts). */
const REACH_KEY = 'bustandeen_reader_reach';

function readMap<T>(key: string): Record<string, T> {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, T>;
  } catch {
    return {};
  }
}
export function getResume(surah: number): number {
  return readMap<number>(RESUME_KEY)[String(surah)] ?? 0;
}
export function getReach(surah: number): number[] | undefined {
  return readMap<number[]>(REACH_KEY)[String(surah)];
}
export function saveResume(surah: number, ayah: number, reach?: ReadingReach | number[]): void {
  const m = readMap<number>(RESUME_KEY);
  m[String(surah)] = ayah;
  localStorage.setItem(RESUME_KEY, JSON.stringify(m));
  const r = readMap<number[]>(REACH_KEY);
  if (reach) r[String(surah)] = [...reach];
  else delete r[String(surah)];
  localStorage.setItem(REACH_KEY, JSON.stringify(r));
}
export function clearResume(surah: number): void {
  for (const key of [RESUME_KEY, REACH_KEY]) {
    const m = readMap<unknown>(key);
    delete m[String(surah)];
    localStorage.setItem(key, JSON.stringify(m));
  }
}
