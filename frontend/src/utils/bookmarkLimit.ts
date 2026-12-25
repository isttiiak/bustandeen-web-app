import axios from 'axios';
import toast from 'react-hot-toast';
import i18n from '../i18n.js';

/** The server's `code` on a 400 when the saved list is full (500 āyāt, 500 duas). */
const BOOKMARK_LIMIT_CODE = 'bookmark_limit_reached';

function isBookmarkLimitError(err: unknown): boolean {
  return (
    axios.isAxiosError(err) &&
    (err.response?.data as { code?: unknown } | undefined)?.code === BOOKMARK_LIMIT_CODE
  );
}

/** Says that nothing was saved because the list is full; other errors stay as they were. */
export function notifyIfBookmarkLimit(err: unknown): void {
  if (!isBookmarkLimitError(err)) return;
  toast.error(
    i18n.t('quranBookmarks.limitReached', {
      defaultValue: 'You have 500 saved, which is the most. Remove one to save another.',
    }),
    { id: 'bookmark-limit' }
  );
}
