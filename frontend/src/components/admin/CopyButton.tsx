import { ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

/** Copies one value, to compare it with a bank message or paste it there. */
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
      onClick={() => void copy()}
      aria-label={`Copy the ${what}`}
      className="inline-flex items-center justify-center w-11 h-11 -my-2 shrink-0 rounded-control text-white/70 hover:text-white hover:bg-brand-surface transition-colors"
    >
      <ClipboardDocumentIcon className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}
