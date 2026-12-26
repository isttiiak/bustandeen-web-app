/**
 * Practice mode (N16): the real panel with made-up data, for a new Ansar. It
 * has its own address, so a reload stays in practice and a tab can never
 * change from practice to real, or back, while it is open. Needs no sign-in:
 * nothing in it is real.
 */
export type PracticeArea = 'sadaqah' | 'general';

const BASE = '/admin/practice';

export const practiceLink = (area: PracticeArea): string => `${BASE}/${area}/admin`;

export const practiceAreaOf = (path: string): PracticeArea | null => {
  const [, area] = /^\/admin\/practice\/(sadaqah|general)(?:\/|$)/.exec(path) ?? [];
  return (area as PracticeArea | undefined) ?? null;
};

/** The area practised in this tab, or null for the real panel. */
export const PRACTICE = typeof window === 'undefined' ? null : practiceAreaOf(location.pathname);

/** What the router leaves out of every address. */
export const PRACTICE_BASE = PRACTICE ? `${BASE}/${PRACTICE}` : '/';
