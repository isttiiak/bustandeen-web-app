import { BTN_SMALL } from './adminParts.js';

/** Prev / Next under a list. Nothing when everything fits on one page. */
export function AdminPager({
  page,
  total,
  limit,
  onPage,
}: {
  page: number;
  /** Rows in all pages together; undefined until loaded. */
  total: number | undefined;
  limit: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil((total ?? 0) / limit));
  if (pages <= 1) return null;
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-center gap-3 text-sm text-white/70"
    >
      <button
        type="button"
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
        className={BTN_SMALL}
      >
        Prev
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button
        type="button"
        onClick={() => onPage(page + 1)}
        disabled={page >= pages}
        className={BTN_SMALL}
      >
        Next
      </button>
    </nav>
  );
}
