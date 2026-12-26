// The font Bangla text is shown in (Settings → Language). The faces and the
// --font-bangla token they set are in styles/banglaFonts.css; this only puts
// the choice on <html data-bangla-font>. Static pages (landing, SEO, Bayan)
// never run it, so they keep the default.

export const BANGLA_FONT_KEY = 'bustandeen_bangla_font';
/** Fired on window when the choice changed, so an open picker can follow. */
export const BANGLA_FONT_EVENT = 'bustandeen:bangla-font';

/** First is the default. Font names are product names: not translated. */
export const BANGLA_FONTS = [
  { id: 'noto', name: 'Noto Sans', stack: "'Noto Sans Bengali'" },
  { id: 'tiro', name: 'Tiro Bangla', stack: "'Tiro Bangla'" },
  { id: 'tiro-bold', name: 'Tiro Bangla + Noto Serif', stack: "'Tiro Bangla with Bold'" },
  { id: 'anek', name: 'Anek Bangla', stack: "'Anek Bangla'" },
  { id: 'google', name: 'Google Sans', stack: "'Google Sans'" },
] as const;

export type BanglaFontId = (typeof BANGLA_FONTS)[number]['id'];

export function getBanglaFont(): BanglaFontId {
  try {
    const raw = localStorage.getItem(BANGLA_FONT_KEY);
    return BANGLA_FONTS.find((f) => f.id === raw)?.id ?? 'noto';
  } catch {
    return 'noto'; // storage blocked
  }
}

/** Puts the saved choice on the page. */
export function applyBanglaFont(id: BanglaFontId = getBanglaFont()): void {
  const root = document.documentElement;
  if (id === 'noto') root.removeAttribute('data-bangla-font');
  else root.setAttribute('data-bangla-font', id);
  window.dispatchEvent(new Event(BANGLA_FONT_EVENT));
}

export function setBanglaFont(id: BanglaFontId): void {
  try {
    localStorage.setItem(BANGLA_FONT_KEY, id);
  } catch {
    // storage blocked: the choice lasts until the page is closed
  }
  applyBanglaFont(id);
}
