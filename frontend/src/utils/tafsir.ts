// Tafsir editions available in the reader — real scholarly tafsir from Quran
// Foundation (quran.com), through our backend, whose own list
// (backend quranText.service.ts) must stay the same; a backend test compares them.

export interface TafsirEdition {
  id: number;
  name: string;
  language: 'en' | 'bn';
}

export const TAFSIRS: TafsirEdition[] = [
  { id: 169, name: 'Ibn Kathir (Abridged)', language: 'en' },
  { id: 168, name: "Ma'arif al-Qur'an", language: 'en' },
  { id: 817, name: 'Tazkirul Quran', language: 'en' },
  { id: 164, name: 'তাফসীর ইবনে কাসীর', language: 'bn' },
  { id: 165, name: 'তাফসীর আহসানুল বায়ান', language: 'bn' },
  { id: 166, name: 'তাফসীর আবু বকর জাকারিয়া', language: 'bn' },
];

const KEY = 'bustandeen_tafsir_edition';

/** The one the user chose (synced with the account). Until then one in the app's language, which
 * is never stored: for Bangla Zakaria's, whose notes the numbers in his translation point to
 * (owner, 2026-12-27). */
export function getPreferredTafsir(language: string): number {
  const n = Number(localStorage.getItem(KEY));
  if (TAFSIRS.some((t) => t.id === n)) return n;
  return language.startsWith('bn') ? 166 : 169;
}
/** Only for a choice the user made. */
export function setPreferredTafsir(id: number): void {
  localStorage.setItem(KEY, String(id));
}
