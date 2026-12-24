import { BTN_SMALL } from './adminParts.js';

/** Above a list that shows a single entry, opened from the audit log. */
export function OneEntryNote({ what, onShowAll }: { what: string; onShowAll: () => void }) {
  return (
    <p className="flex flex-wrap items-center gap-3 text-sm text-white/80">
      Only the {what} you opened from a link.
      <button type="button" onClick={onShowAll} className={BTN_SMALL}>
        Show all
      </button>
    </p>
  );
}
