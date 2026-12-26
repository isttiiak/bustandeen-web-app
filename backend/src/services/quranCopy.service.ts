/**
 * Reads our private copy of Quran Foundation's texts. quranSync.service.ts writes it, daily.
 */
import { promisify } from 'node:util';
import { gunzip } from 'node:zlib';
import SyncedText from '../models/SyncedText.js';
import SyncedTextSurah from '../models/SyncedTextSurah.js';
import { QfUnavailableError } from './quranFoundation.client.js';

const unzip = promisify(gunzip);

export const surahId = (key: string, version: string, surah: number): string =>
  `${key}|${version}|${surah}`;

/**
 * One surah of a text, in the shape quranSync.shape.ts gave it. `key` is QF's name for the text
 * ("tafsirs:169"). Throws `QfUnavailableError` when we have no copy: never fetched yet, or
 * withdrawn by QF.
 */
export async function readSurah<T>(key: string, surah: number): Promise<T> {
  // Twice: a new copy may take the place of the old one between our two questions.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const state = await SyncedText.findById(key).select('version').lean();
    if (!state?.version) break;
    const doc = await SyncedTextSurah.findById(surahId(key, state.version, surah)).lean();
    // `lean` gives the driver's Binary, not a Buffer.
    if (doc) return JSON.parse((await unzip(Buffer.from(doc.gz.buffer))).toString()) as T;
  }
  throw new QfUnavailableError(`${key}: no copy`);
}
