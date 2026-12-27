// The Bangla translations from Quran Foundation, through our server (backend
// quranText.service.ts). Their ids here begin with "qf."; the rest is their number there.
//
// A surah that has been opened is kept on the device, so that it opens offline. Quran
// Foundation allows that when the copy is renewed at least every 7 days while there is a
// connection: we ask again after a day, and copies nobody has renewed for 7 days are deleted.

import { fetchQfSurah } from './qfSurah.js';
import { soonOr } from './soonOr.js';
import { idbGet, idbKeys, idbRemove, idbSet } from './idbCache.js';

/** Something of Quran Foundation's on the device */
export interface Kept<T> {
  /** When it came from our server */
  at: number;
  ayat: T;
}
type Saved = Kept<string[]>;

const PREFIX = 'bustandeen_quran_qf_';
const DAY = 24 * 60 * 60 * 1000;

export const isQfTranslation = (id: string): boolean => id.startsWith('qf.');

export const isWithin = (saved: Kept<unknown>, days: number): boolean => {
  const age = Date.now() - saved.at;
  // A clock that was wrong once must not keep a copy for ever.
  return age >= 0 && age < days * DAY;
};

let swept = false;

/** Of all that is kept of theirs. Once per visit, and only after our server has answered: offline, old copies may stay. */
export async function removeOld(): Promise<void> {
  if (swept) return;
  swept = true;
  for (const key of await idbKeys(PREFIX)) {
    const saved = await idbGet<Kept<unknown>>(key);
    if (saved && !isWithin(saved, 7)) await idbRemove(key);
  }
}

/** Asks our server again and keeps the answer on the device. */
async function renew(id: string, surah: number, ayahCount: number, key: string, saved?: Saved) {
  const number = id.slice('qf.'.length);
  const ayat = await fetchQfSurah(`translation?id=${number}&surah=${surah}`, ayahCount);
  if (ayat === undefined) return saved?.ayat;
  if (ayat === 'none') {
    await idbRemove(key);
    return undefined;
  }
  await idbSet(key, { at: Date.now(), ayat } satisfies Saved);
  void removeOld();
  return ayat;
}

/** One text per āyah. Undefined when there is neither an answer nor a copy. */
export async function loadQfTranslation(
  id: string,
  surah: number,
  ayahCount: number
): Promise<string[] | undefined> {
  const key = `${PREFIX}${id}_${surah}`;
  const saved = await idbGet<Saved>(key);
  if (saved && isWithin(saved, 1)) return saved.ayat;
  const renewed = renew(id, surah, ayahCount, key, saved);
  // A copy at hand is shown when the answer is slow; the next visit has the new one.
  return saved ? soonOr(renewed, saved.ayat) : renewed;
}
