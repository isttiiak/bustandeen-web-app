import { useEffect, type RefObject } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

/** While `open`: focus moves into `box`, Tab stays inside it, and on closing
 * focus returns to where it was. For one dialog at a time. */
export function useDialogFocus(box: RefObject<HTMLElement | null>, open: boolean): void {
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    const controls = () => [...(box.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    controls()[0]?.focus();

    const onTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const all = controls();
      const at = all.indexOf(document.activeElement as HTMLElement);
      const last = all.length - 1;
      if (at > 0 && at < last) return;
      if (at === 0 && !e.shiftKey && last > 0) return;
      if (at === last && e.shiftKey && last > 0) return;
      e.preventDefault();
      all[e.shiftKey ? last : 0]?.focus();
    };
    document.addEventListener('keydown', onTab);
    return () => {
      document.removeEventListener('keydown', onTab);
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, [box, open]);
}
