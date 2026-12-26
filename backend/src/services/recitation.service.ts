/**
 * Whole-surah recitations from Quran Foundation (QF), for the native app.
 *
 * The app asks us where a surah's audio is and then streams it straight from QF. Nothing here stores or passes on the audio itself.
 * Docs: https://api-docs.quran.foundation/docs/content_apis_versioned/chapter-reciter-audio-file/
 */
import { ayahCountOf } from '../utils/surahAyahCounts.js';
import { createQfCache, qfGet, QfUnavailableError } from './quranFoundation.client.js';

/** Our reciter ids (frontend `audioReciters.ts`) → QF chapter-reciter ids (quran.com/reciters, 2026-12-25). */
const QF_RECITERS = {
  dossari: 174,
  alafasy: 7,
  abdulbasit: 2, // Murattal
  husary: 6,
  sudais: 3,
  maher: 159,
  minshawi: 9,
} as const;

export type ReciterKey = keyof typeof QF_RECITERS;
export const RECITER_KEYS = Object.keys(QF_RECITERS) as [ReciterKey, ...ReciterKey[]];

/**
 * Every path we may ask QF for: 7 reciters x 114 surahs, built from our own values.
 * What a caller sends only picks one of them and never becomes part of an address.
 * QF sends the āyah times only together with the word segments, which we drop.
 */
const AUDIO_PATHS = new Map<string, string>(
  Object.entries(QF_RECITERS).flatMap(([reciter, id]) =>
    Array.from({ length: 114 }, (_, i): [string, string] => [
      `${reciter}:${i + 1}`,
      `/content/api/v4/chapter_recitations/${id}/${i + 1}?segments=true`,
    ])
  )
);

interface Recitation {
  reciter: ReciterKey;
  surah: number;
  /** Absolute https address on a QF audio host */
  url: string;
  durationMs: number | null;
  /** [ayah, fromMs, toMs] in order; empty when QF has no timing */
  ayat: Array<[number, number, number]>;
}

const remember = createQfCache<Recitation>(AUDIO_PATHS.size);

/** QF's audio address, or null when it is not https on one of QF's audio hosts. */
function safeAudioUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    // QF documents protocol-relative addresses ("//host/…") as possible.
    const url = new URL(raw.startsWith('//') ? `https:${raw}` : raw);
    const host = url.hostname;
    const known =
      host === 'quranicaudio.com' ||
      host.endsWith('.quranicaudio.com') ||
      host === 'audio.qurancdn.com';
    const plain = !url.username && !url.password && !url.port;
    return url.protocol === 'https:' && known && plain ? url.href : null;
  } catch {
    return null;
  }
}

function readAyat(raw: unknown, surah: number): Recitation['ayat'] {
  if (!Array.isArray(raw)) return [];
  const ayat: Recitation['ayat'] = [];
  for (const row of raw as Array<Record<string, unknown> | null>) {
    const key = /^(\d+):(\d+)$/.exec(String(row?.verse_key));
    const from = row?.timestamp_from;
    const to = row?.timestamp_to;
    if (!key || Number(key[1]) !== surah) continue;
    const ayah = Number(key[2]);
    if (ayah < 1 || ayah > ayahCountOf(surah)) continue;
    if (typeof from !== 'number' || typeof to !== 'number' || from < 0 || to < from) continue;
    ayat.push([ayah, from, to]);
  }
  return ayat.sort((a, b) => a[0] - b[0]);
}

async function loadRecitation(reciter: ReciterKey, surah: number): Promise<Recitation> {
  const path = AUDIO_PATHS.get(`${reciter}:${surah}`);
  if (!path) throw new QfUnavailableError('unknown reciter or surah');
  const body = await qfGet('content.audio.read', 'audio', path);

  const file = (body as { audio_file?: Record<string, unknown> | null }).audio_file;
  if (!file || Number(file.chapter_id) !== surah) {
    throw new QfUnavailableError('audio: unexpected answer');
  }
  const audioUrl = safeAudioUrl(file.audio_url);
  if (!audioUrl) throw new QfUnavailableError('audio: address not allowed');
  return {
    reciter,
    surah,
    url: audioUrl,
    durationMs: typeof file.duration === 'number' && file.duration > 0 ? file.duration : null,
    ayat: readAyat(file.timestamps, surah),
  };
}

/** Where a surah's audio is. Throws `QfUnavailableError` when QF cannot say. */
export function getRecitation(reciter: ReciterKey, surah: number): Promise<Recitation> {
  return remember(`${reciter}:${surah}`, () => loadRecitation(reciter, surah));
}
