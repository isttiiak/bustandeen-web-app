import { useSearchParams } from 'react-router';
import {
  readFilters,
  writeFilters,
  type FilterRules,
  type FilterValues,
} from '../utils/listAddress.js';

/** A list's filters and page, kept in the address (see utils/listAddress).
 *  Changing a filter goes back to page 1. */
export function useListFilters<const R extends FilterRules>(rules: R) {
  const [params, setParams] = useSearchParams();
  const { filters, page } = readFilters(params, rules);
  const go = (next: URLSearchParams) => setParams(next, { replace: true });
  return {
    filters,
    page,
    setFilters: (changes: Partial<FilterValues<R>>) =>
      go(writeFilters(params, rules, changes as Record<string, string | undefined>)),
    setPage: (to: number) => go(writeFilters(params, rules, {}, to)),
  };
}
