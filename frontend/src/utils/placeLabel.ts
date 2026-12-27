// A saved place in the language of the page. What is saved is always the
// English name ("Kurigram, Bangladesh"): switching the language never rewrites
// it, and places saved under an older name ("Barisāl, Bangladesh") get their
// Bangla name too. Only Bangladesh's district towns have one.
import bdNames from '../data/bdPlaceNames.generated.json';
import { placeShortName, type SavedPlace } from '@bustandeen/core';
import { bnOf } from './bnCase.js';

const BD_NAMES = new Map(Object.entries(bdNames as Record<string, string>));
const SAVED_NAME = /^(Near )?(.+), Bangladesh$/;

const isBangla = (lang: string | undefined) => (lang ?? 'en').split('-')[0] === 'bn';

/** "Kurigram, Bangladesh" → "কুড়িগ্রাম, বাংলাদেশ" on a Bangla page. */
export function placeLabel(name: string, lang: string | undefined): string {
  if (!isBangla(lang)) return name;
  const saved = SAVED_NAME.exec(name);
  const bn = saved && BD_NAMES.get(saved[2]!);
  if (!bn) return name;
  return saved[1] ? `${bnOf(bn)} কাছে, বাংলাদেশ` : `${bn}, বাংলাদেশ`;
}

/** Core's placeShortName ("Kurigram") in the language of the page. */
export function placeShortLabel(
  place: SavedPlace | null,
  zone: string | null,
  lang: string | undefined
): string {
  return placeShortName(
    place?.name ? { ...place, name: placeLabel(place.name, lang) } : place,
    zone
  );
}

/** A place name for a sentence that says "of <place>": Bangla puts the ending
 * on the name itself (কুড়িগ্রামের, London-এর); English leaves it alone. */
export function placeOf(name: string, lang: string | undefined): string {
  return isBangla(lang) ? bnOf(name) : name;
}
