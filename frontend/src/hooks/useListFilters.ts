import { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import {
  readFilters,
  writeFilters,
  type FilterRules,
  type FilterValues,
} from '../utils/listAddress.js';

/** A list's filters and page, kept in the address (see utils/listAddress).
 *  Changing a filter goes back to page 1. */
export function useListFilters<const R extends FilterRules>(rules: R) {
  const [address, setAddress] = useSearchParams();
  const { key } = useLocation();
  // The router moves to a new address at low priority. Until it is there, the
  // new choice is shown from here, or a box or select would first jump back.
  // Every address has its own key, so this never outlives the move.
  const [chosen, setChosen] = useState<{ at: string; params: URLSearchParams } | null>(null);
  const params = chosen?.at === key ? chosen.params : address;
  const { filters, page } = readFilters(params, rules);
  const go = (next: URLSearchParams) => {
    setChosen({ at: key, params: next });
    setAddress(next, { replace: true });
  };
  return {
    filters,
    page,
    setFilters: (changes: Partial<FilterValues<R>>) =>
      go(writeFilters(params, rules, changes as Record<string, string | undefined>)),
    setPage: (to: number) => go(writeFilters(params, rules, {}, to)),
  };
}
