// The fonts of the muṣḥaf pages: Quran Foundation's QCF V4, one file per page, handed on by our
// server. The tajwīd colours are inside the font, for light and dark, and so is the same page
// without them. Nothing about the colours is ours.
// Docs: https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering/

import { API_BASE } from '../lib/apiBase.js';

export interface MushafLook {
  /** The tajwīd colours are on */
  colours: boolean;
  dark: boolean;
}
type FontFile = 'tajwid' | 'tajwid-dark' | 'plain';

/**
 * Which file shows this look. Most browsers choose the colours inside one file (font-palette).
 * For Firefox, Quran Foundation has a file of its own for dark. Without colours it gets their
 * one-colour font of the same muṣḥaf, which takes the colour of the text.
 */
export function fontFileFor(look: MushafLook, choosesPalette: boolean): FontFile {
  if (choosesPalette) return 'tajwid';
  if (!look.colours) return 'plain';
  return look.dark ? 'tajwid-dark' : 'tajwid';
}

const choosesPalette = (): boolean =>
  CSS.supports('font-palette', 'light') && !CSS.supports('-moz-appearance', 'none');

/** The font's own palettes. 2 and 5 are for sepia, which we do not have. */
const PALETTES = { light: 0, dark: 1, 'light-plain': 3, 'dark-plain': 4 } as const;
export const paletteFor = ({ colours, dark }: MushafLook): string =>
  `--mushaf-${dark ? 'dark' : 'light'}${colours ? '' : '-plain'}`;

const nameOf = (page: number, file: FontFile) => `mushaf-${file}-${page}`;
const loading = new Map<string, Promise<void>>();
const ready = new Set<string>();
let sheet: CSSStyleSheet | null = null;

/** Palettes are named per font family, so each page brings its own rules. */
function namePalettes(family: string): void {
  if (!sheet) {
    const style = document.createElement('style');
    document.head.append(style);
    sheet = style.sheet;
  }
  for (const [name, base] of Object.entries(PALETTES)) {
    try {
      sheet?.insertRule(
        `@font-palette-values --mushaf-${name} { font-family: ${family}; base-palette: ${base}; }`
      );
    } catch {
      /* a browser that does not know palettes gets another file */
    }
  }
}

/** The page's font family, once its file is here; null until then. Without the font nothing of
 * the page may be shown (mushaf.ts). */
export function mushafFamily(page: number, look: MushafLook): string | null {
  const family = nameOf(page, fontFileFor(look, choosesPalette()));
  return ready.has(family) ? family : null;
}

/** Fetches the font of a page. Rejects when it cannot be had; asking again then tries again. */
export function loadMushafFont(page: number, look: MushafLook): Promise<void> {
  const file = fontFileFor(look, choosesPalette());
  const family = nameOf(page, file);
  const known = loading.get(family);
  if (known) return known;
  const face = new FontFace(
    family,
    `url("${API_BASE}/api/quran/mushaf/font?font=${file}&page=${page}") format("woff2")`
  );
  const pending = face.load().then(
    () => {
      document.fonts.add(face);
      if (file === 'tajwid') namePalettes(family);
      ready.add(family);
    },
    (err: unknown) => {
      loading.delete(family);
      throw err;
    }
  );
  loading.set(family, pending);
  return pending;
}
