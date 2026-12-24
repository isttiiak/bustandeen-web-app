import type { ReactNode } from 'react';
import { serverReason } from '../../utils/adminErrors.js';
import { BTN_SMALL } from './adminParts.js';

interface QueryLike {
  data: unknown;
  error: unknown;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  refetch: () => unknown;
}

/**
 * Loading, failed or empty, for any list or panel; nothing when there is data
 * to show. A failed load must never look like an empty one, so every admin
 * query is paired with one of these. `what` completes "Could not load ...".
 * Inside a table body, give the number of columns.
 */
export function QueryState({
  query,
  what,
  empty,
  colSpan,
}: {
  query: QueryLike;
  what: string;
  /** Shown once loaded, for a list with nothing in it. */
  empty?: ReactNode;
  colSpan?: number;
}) {
  let content: ReactNode = null;
  if (query.isError) {
    const stale = query.data !== undefined;
    content = (
      <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <span className="text-red-400">
          {stale
            ? `Could not refresh ${what}. What you see may be out of date.`
            : `Could not load ${what}. ${serverReason(query.error) ?? ''}`.trim()}
        </span>
        <button
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          aria-label={`Retry loading ${what}`}
          className={BTN_SMALL}
        >
          {query.isFetching ? 'Trying…' : 'Retry'}
        </button>
      </div>
    );
  } else if (query.isLoading) {
    content = (
      <p role="status" className="text-white/70 text-sm">
        Loading…
      </p>
    );
  } else if (query.data !== undefined && empty) {
    content = <p className="text-white/70 text-sm">{empty}</p>;
  }
  if (!content || colSpan === undefined) return content;
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-6">
        {content}
      </td>
    </tr>
  );
}
