import type { Request } from 'express';
import { escapeRegex } from './escapeRegex.js';

/**
 * What an admin typed to find a person travels in this header, never in the
 * address: addresses are kept in server logs, and it is often a name, an email
 * address or a phone number.
 */
const ADMIN_SEARCH_HEADER = 'X-Admin-Search';

const TEXT_MAX = 200;
const WORDS_MAX = 5;

export const adminSearch = (req: Request): string | undefined => {
  try {
    const text = decodeURIComponent(req.get(ADMIN_SEARCH_HEADER) ?? '');
    return text.trim().slice(0, TEXT_MAX) || undefined;
  } catch {
    return undefined;
  }
};

/** Every word must be somewhere in one of the fields, in any order. */
export const wordsIn = (text: string, fields: readonly string[]): Record<string, unknown> => ({
  $and: text
    .split(/\s+/)
    .slice(0, WORDS_MAX)
    .map((word) => ({
      $or: fields.map((f) => ({ [f]: { $regex: escapeRegex(word), $options: 'i' } })),
    })),
});

/** One entry's id from the address (a link from the audit log), or nothing. */
export const queryId = (v: unknown): string | undefined =>
  typeof v === 'string' && /^[a-f0-9]{24}$/.test(v) ? v : undefined;

/** A query value as text. Anything else (a list, an object) is left out. */
export const queryText = (v: unknown, max = TEXT_MAX): string | undefined =>
  (typeof v === 'string' && v.trim().slice(0, max)) || undefined;

export const queryDate = (v: unknown): Date | undefined => {
  const date = new Date(queryText(v) ?? '');
  return Number.isNaN(date.getTime()) ? undefined : date;
};
