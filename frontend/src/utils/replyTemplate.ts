/** A saved reply with the person's name filled in. Without a name the gap and
 *  the space before it go: "Salam {{name}}," becomes "Salam,". */
export const fillTemplate = (text: string, name: string): string =>
  name.trim()
    ? text.replace(/\{\{\s*name\s*\}\}/gi, () => name.trim())
    : text.replace(/ ?\{\{\s*name\s*\}\}/gi, '');

/** Added below what is already written, so nothing typed is ever lost. */
export const addToDraft = (draft: string, text: string): string =>
  draft.trim() ? `${draft.trimEnd()}\n\n${text}` : text;

export type ReplyLang = 'en' | 'bn';

/** The ready-made start and end of a reply. The end is the one of our other emails
 *  (SIGN_OFF and SIGN_OFF_BN in the server's emailBrand.ts). */
const FRAME = {
  en: {
    greeting: 'Assalamu Alaikum {{name}},',
    thanks: 'Thank you for writing to us.',
    end: 'Warm regards,\nBustandeen\nNourish Your Deen',
  },
  bn: {
    greeting: 'আসসালামু আলাইকুম {{name}},',
    thanks: 'আমাদের লেখার জন্য ধন্যবাদ।',
    end: 'শুভেচ্ছান্তে,\nBustandeen\nNourish Your Deen',
  },
} as const;
const LANGS = ['en', 'bn'] as const;

const startOf = (lang: ReplyLang, name: string): string =>
  `${fillTemplate(FRAME[lang].greeting, name)}\n\n${FRAME[lang].thanks}`;

/** What a new reply opens with, and where the cursor belongs in it. */
export const startReply = (lang: ReplyLang, name: string): { text: string; cursor: number } => {
  const start = `${startOf(lang, name)}\n\n`;
  return { text: `${start}\n\n${FRAME[lang].end}`, cursor: start.length };
};

/** A reply taken apart: the ready-made start and end, each only while it still
 *  stands there unchanged, and the admin's own words between them. */
const parts = (body: string, name: string) => {
  let own = body.trim();
  const starts = LANGS.flatMap((l) => [startOf(l, name), fillTemplate(FRAME[l].greeting, name)]);
  const start = starts.find((s) => own.startsWith(s)) ?? '';
  own = own.slice(start.length).trim();
  const end = LANGS.map((l) => FRAME[l].end).find((e) => own.endsWith(e)) ?? '';
  own = own.slice(0, own.length - end.length).trim();
  return { start, own, end };
};

/** False while nothing was added to the ready-made text. */
export const hasOwnWords = (body: string, name: string): boolean => parts(body, name).own !== '';

const join = (...pieces: string[]): string => pieces.filter(Boolean).join('\n\n');

/** The ready-made start and end in the other language. What the admin wrote or
 *  changed stays as it is. */
export const changeReplyLang = (body: string, name: string, to: ReplyLang): string => {
  const { start, own, end } = parts(body, name);
  if (!own) return startReply(to, name).text;
  return join(start && startOf(to, name), own, end && FRAME[to].end);
};

const GREETING =
  /^(?:as+[\s-]?s?ala+mu?\b|salam\b|আসসালামু|সালাম)[^\n,!।]{0,60}[,!।]?[ \t]*(?:\n+|$)/i;
const ENDING =
  /\n+(?:(?:warm|kind|best) regards|regards|was+alam|শুভেচ্ছান্তে|ওয়াসসালাম)[^\n]{0,20}(?:\n[^\n]{0,60}){0,4}$/i;

/** A saved reply, put into the reply. Between a ready-made start and end only its own
 *  middle goes in, so nobody is greeted twice; otherwise it is added below. */
export const insertIntoReply = (
  body: string,
  saved: string,
  name: string,
  lang: ReplyLang
): string => {
  const { start, own, end } = parts(body, name);
  const middle = saved.trim().replace(GREETING, '').replace(ENDING, '').trim();
  if (!start || !end || !middle) return addToDraft(body, saved);
  // Nothing written yet: the language of the saved reply, and its own first words.
  if (!own) return join(fillTemplate(FRAME[lang].greeting, name), middle, FRAME[lang].end);
  return join(start, own, middle, end);
};
