import { ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';

/** Copies one value, to paste it in Zoho, in a search or in a bank message. On a
 *  phone the button is a full 44 px target; with a mouse it is smaller. */
export function CopyButton({ text, what }: { text: string; what: string }) {
  const { t } = useTranslation();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t('adminCopy.done', 'Copied the {{what}}.', { what }));
    } catch {
      toast.error(t('adminCopy.failed', 'Could not copy. Select the text and copy it by hand.'));
    }
  };
  return (
    <button
      type="button"
      onClick={(e) => {
        // In the list of users the whole row is a link.
        e.stopPropagation();
        void copy();
      }}
      title={`Copy the ${what}`}
      // With the value: a list has one of these on every line.
      aria-label={`Copy the ${what} ${text.slice(0, 60)}`}
      className="inline-flex items-center justify-center w-11 h-11 -my-3 sm:w-8 sm:h-8 sm:-my-1.5 shrink-0 rounded-control text-white/70 hover:text-white hover:bg-brand-surface transition-colors"
    >
      <ClipboardDocumentIcon className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}

/** A value with its copy button beside it, wherever an admin may need to take it
 *  somewhere else. `children` when what is shown is not exactly what is copied. */
export function Copyable({
  text,
  what,
  children,
}: {
  text: string;
  what: string;
  children?: ReactNode;
}) {
  return (
    <span className="inline-flex max-w-full items-center align-middle">
      <span className="min-w-0 break-all">{children ?? text}</span>
      <CopyButton text={text} what={what} />
    </span>
  );
}
