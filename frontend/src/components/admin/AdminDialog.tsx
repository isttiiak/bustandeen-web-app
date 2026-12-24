import { useContext, useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { useEscapeKey } from '../../hooks/useEscapeKey.js';
import { DIALOG } from '../bustanStyles.js';
import { PanelHidden } from './panelHidden.js';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

/** The open dialogs, the one in front last: only that one hears the keyboard. */
const openDialogs: RefObject<HTMLElement | null>[] = [];

/**
 * Every dialog of the admin panel. Focus moves into it, Tab stays inside it,
 * Escape closes it, and focus returns to where it was. A click beside it does
 * nothing, so a stray one never throws away typed text. The first control in
 * `children` gets the focus, so put the safe one (Cancel, a field) first.
 */
export default function AdminDialog({
  title,
  icon,
  onClose,
  children,
  role = 'dialog',
  wide = false,
}: {
  title: string;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  role?: 'dialog' | 'alertdialog';
  wide?: boolean;
}) {
  const hidden = useContext(PanelHidden);
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  const inFront = () => openDialogs[openDialogs.length - 1] === box;
  const escape = useRef(() => {
    if (inFront()) close.current();
  });
  useEscapeKey(escape.current, !hidden);

  useEffect(() => {
    if (hidden) return;
    const before = document.activeElement;
    const controls = () => [...(box.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
    openDialogs.push(box);
    (controls()[0] ?? box.current)?.focus();

    const onTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !inFront()) return;
      const all = controls();
      const at = all.indexOf(document.activeElement as HTMLElement);
      const goTo = e.shiftKey
        ? at <= 0
          ? all[all.length - 1]
          : null
        : at === all.length - 1 || at < 0
          ? all[0]
          : null;
      if (!goTo) return;
      e.preventDefault();
      goTo.focus();
    };
    document.addEventListener('keydown', onTab);
    return () => {
      document.removeEventListener('keydown', onTab);
      openDialogs.splice(openDialogs.indexOf(box), 1);
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, [hidden]);

  return createPortal(
    <div
      className={
        hidden
          ? 'hidden'
          : 'fixed inset-0 z-[80] bg-black/60 overflow-y-auto grid place-items-center p-4'
      }
    >
      <div
        ref={box}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`w-full ${wide ? 'max-w-lg' : 'max-w-sm'} ${DIALOG} p-5 space-y-3 outline-none`}
      >
        <div className="flex items-center gap-2">
          {icon}
          <h2 id={titleId} className="text-white font-bold text-base break-words min-w-0">
            {title}
          </h2>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
