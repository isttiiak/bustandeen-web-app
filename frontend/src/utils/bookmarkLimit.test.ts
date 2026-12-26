import { AxiosError, AxiosHeaders } from 'axios';
import toast from 'react-hot-toast';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { notifyIfBookmarkLimit } from './bookmarkLimit.js';

const refusal = (data: unknown) =>
  new AxiosError('refused', AxiosError.ERR_BAD_REQUEST, undefined, undefined, {
    data,
    status: 400,
    statusText: 'Bad Request',
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe('the message when the saved list is full', () => {
  afterEach(() => vi.restoreAllMocks());

  it('is shown for the server refusal and for nothing else', () => {
    const shown = vi.spyOn(toast, 'error').mockReturnValue('id');
    notifyIfBookmarkLimit(refusal({ ok: false, code: 'client_day_mismatch' }));
    notifyIfBookmarkLimit(refusal(undefined));
    notifyIfBookmarkLimit(new Error('offline'));
    expect(shown).not.toHaveBeenCalled();
    notifyIfBookmarkLimit(refusal({ ok: false, code: 'bookmark_limit_reached' }));
    expect(shown).toHaveBeenCalledTimes(1);
  });
});
