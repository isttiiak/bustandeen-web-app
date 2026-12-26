/**
 * Turns the HTML of a religious text into plain paragraphs without losing or changing a word.
 * Only the markup goes: bold, links and colours. Tags we do not know keep what is inside them.
 */

/** A comment, or a tag. A "<" that starts neither is part of the text. */
const MARKUP = /<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9]*)\b[^>]*>/gi;

/** Tags that begin and end a paragraph. */
const BLOCKS = new Set(
  'p div h1 h2 h3 h4 h5 h6 ul ol li blockquote section article table tr hr pre dl dt dd'.split(' ')
);
const HEADING = /^h[1-6]$/;

const ENTITIES = new Map([
  ['amp', '&'],
  ['lt', '<'],
  ['gt', '>'],
  ['quot', '"'],
  ['apos', "'"],
  ['nbsp', ' '],
  ['ndash', '–'],
  ['mdash', '—'],
  ['lsquo', '‘'],
  ['rsquo', '’'],
  ['ldquo', '“'],
  ['rdquo', '”'],
  ['hellip', '…'],
  ['zwnj', '\u200c'],
  ['zwj', '\u200d'],
]);

/** Decoded once; an entity we do not know stays as it is written. */
function decode(text: string): string {
  return text.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|([a-z]+));/gi, (whole, dec, hex, name) => {
    if (name) return ENTITIES.get(String(name).toLowerCase()) ?? whole;
    const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

export function htmlToParagraphs(html: string): { paragraphs: string[]; headings: number[] } {
  const paragraphs: string[] = [];
  const headings: number[] = [];
  let current = '';
  let inHeading = false;
  let sup = 0;

  const finish = (): void => {
    const text = current
      .replace(/[ \t\r\f\u00a0]+/g, ' ')
      .replace(/ ?\n ?/g, '\n')
      // An empty line separates paragraphs, so there is none inside one.
      .replace(/\n{2,}/g, '\n')
      .trim();
    current = '';
    if (!text) return;
    if (inHeading) headings.push(paragraphs.length);
    paragraphs.push(text);
  };

  let end = 0;
  for (const match of html.matchAll(MARKUP)) {
    current += decode(html.slice(end, match.index));
    end = match.index + match[0].length;
    const tag = match[2]?.toLowerCase();
    const closing = match[1] === '/';
    if (tag === 'br') current += '\n';
    else if (tag === 'sup' && !closing) sup = current.length;
    else if (tag === 'sup') {
      // The number of a note: in brackets, so that it does not look like part of the word.
      const number = current.slice(sup);
      if (/^\s*\p{Nd}+\s*$/u.test(number)) current = `${current.slice(0, sup)}[${number.trim()}]`;
    } else if (tag && BLOCKS.has(tag)) {
      finish();
      if (HEADING.test(tag)) inHeading = !closing;
    }
  }
  current += decode(html.slice(end));
  finish();
  return { paragraphs, headings };
}
