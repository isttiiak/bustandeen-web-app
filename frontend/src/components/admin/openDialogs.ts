import type { RefObject } from 'react';

/** The open dialogs, the one in front last: only that one hears the keyboard. */
export const openDialogs: RefObject<HTMLElement | null>[] = [];
