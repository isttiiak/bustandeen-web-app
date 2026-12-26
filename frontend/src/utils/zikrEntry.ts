import type { GlobalLibraryItem } from '../hooks/useAdminZikr.js';
import { safeHttpsUrl } from './safeHttpsUrl.js';

/** The text of one entry of the shared zikr library, as the admin edits it. */
export interface ZikrEntry {
  name: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  source: string;
  sourceUrl: string;
  grade: string;
  virtue: string;
}

export type ZikrEntryErrors = Partial<Record<keyof ZikrEntry, string>>;

export const entryOf = (item: GlobalLibraryItem): ZikrEntry => ({
  name: item.name,
  arabic: item.arabic,
  transliteration: item.transliteration ?? '',
  meaning: item.meaning,
  source: item.source,
  sourceUrl: item.sourceUrl,
  grade: item.grade ?? '',
  virtue: item.virtue ?? '',
});

/** What stops this entry from being saved, in the order of the form. The
 *  server has the same rules (zikrRequest.schemas.ts). */
export function zikrEntryErrors(entry: ZikrEntry): ZikrEntryErrors {
  const errors: ZikrEntryErrors = {};
  if (!entry.name.trim()) errors.name = 'Enter the name.';
  if (!entry.arabic.trim()) errors.arabic = 'Enter the Arabic text.';
  if (!entry.meaning.trim()) errors.meaning = 'Enter the meaning.';
  if (!entry.source.trim()) errors.source = 'Enter the source.';
  if (!entry.sourceUrl.trim()) errors.sourceUrl = 'Enter a link to the source.';
  else if (!safeHttpsUrl(entry.sourceUrl))
    errors.sourceUrl = 'Enter a full link that starts with https://';
  return errors;
}
