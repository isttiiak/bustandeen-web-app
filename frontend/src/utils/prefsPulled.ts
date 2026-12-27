// Whether this browser has read the signed-in account's settings at least once (prefsSync.ts).
// Before that a setting made on another device, such as discreet mode, may be missing here.
// Kept apart from prefsSync.ts so a hook can read it without loading the whole sync.

export const PREFS_UID_KEY = 'bustandeen_prefs_uid';
const PULLED_KEY = 'bustandeen_prefs_pulled';
const listeners = new Set<() => void>();

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export function prefsPulled(): boolean {
  const uid = read(PREFS_UID_KEY);
  return uid !== null && read(PULLED_KEY) === uid;
}

/** The account's settings have arrived (its uid is already in PREFS_UID_KEY). */
export function markPrefsPulled(): void {
  const uid = read(PREFS_UID_KEY);
  if (uid === null || prefsPulled()) return;
  try {
    localStorage.setItem(PULLED_KEY, uid);
  } catch {
    /* storage blocked: it stays unknown, the careful side */
  }
  listeners.forEach((l) => l());
}

export function subscribePrefsPulled(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
