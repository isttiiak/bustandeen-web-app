/**
 * A list's filters in the address, so Back, a reload and a bookmark show the
 * same list. Never what was typed to find a person: an address stays in the
 * browser's history (use useAdminDraft for that, it is memory only).
 */

/** The allowed values, the default first; or a pattern for free text, '' by default. */
export type FilterRules = Record<string, readonly string[] | RegExp>;
export type FilterValues<R extends FilterRules> = {
  [K in keyof R]: R[K] extends readonly (infer V)[] ? V : string;
};

const defaultOf = (rule: readonly string[] | RegExp): string =>
  rule instanceof RegExp ? '' : (rule[0] ?? '');

/** What the address says; anything it should not say is the default. */
export function readFilters<R extends FilterRules>(
  params: URLSearchParams,
  rules: R
): { filters: FilterValues<R>; page: number } {
  const entries = Object.entries(rules).map(([name, rule]) => {
    const value = params.get(name) ?? '';
    const known = rule instanceof RegExp ? rule.test(value) : rule.includes(value);
    return [name, known ? value : defaultOf(rule)];
  });
  const page = Number(params.get('page'));
  return {
    filters: Object.fromEntries(entries) as FilterValues<R>,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** The address with these changes. Defaults are left out, so it stays short. */
export function writeFilters(
  params: URLSearchParams,
  rules: FilterRules,
  changes: Record<string, string | undefined>,
  page = 1
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const [name, value] of Object.entries(changes)) {
    const rule = Object.entries(rules).find(([key]) => key === name)?.[1];
    if (value === undefined || !rule || value === defaultOf(rule)) next.delete(name);
    else next.set(name, value);
  }
  if (page > 1) next.set('page', String(page));
  else next.delete('page');
  return next;
}

/** The moment a day (YYYY-MM-DD) begins here, or the one `plusDays` later. */
export function dayStartIso(day: string, plusDays = 0): string | undefined {
  const [y, m, d] = day.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d + plusDays).toISOString();
}
