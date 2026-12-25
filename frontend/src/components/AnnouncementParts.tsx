import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { isSitePath } from '../utils/banners.js';

// How the banner looks: shared by the site and the admin panel's preview, so
// the preview cannot differ from what visitors see.

interface AnnouncementText {
  title: string;
  body: string;
  link?: string | null | undefined;
  /** The panel's preview: following the link must not leave the panel. */
  preview?: boolean;
}

function MoreLink({ link, preview }: Pick<AnnouncementText, 'link' | 'preview'>) {
  const { t } = useTranslation();
  if (!link) return null;
  const newTab = preview || !isSitePath(link);
  return (
    <a
      href={link}
      {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="font-bold text-brand-emerald underline underline-offset-2"
    >
      {t('common.learnMore', 'Learn more')}
    </a>
  );
}

export function AnnouncementBar({
  title,
  body,
  link,
  preview,
  onDetails,
  onDismiss,
}: AnnouncementText & { onDetails: () => void; onDismiss: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="px-4 py-2.5 bg-brand-emerald/15 border-b border-brand-emerald/20 backdrop-blur-sm">
      <div className="max-w-3xl mx-auto flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-white/90 font-semibold text-sm leading-snug break-words">{title}</p>
          {/* A couple of lines that fade out; the full text is in the dialog */}
          <p
            className="text-white/75 text-xs leading-relaxed mt-0.5 max-h-8 overflow-hidden"
            style={{
              WebkitMaskImage: 'linear-gradient(to bottom, #000 40%, transparent)',
              maskImage: 'linear-gradient(to bottom, #000 40%, transparent)',
            }}
          >
            {body}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 text-[11px]">
            <button
              onClick={onDetails}
              className="font-bold text-brand-emerald underline underline-offset-2"
            >
              {t('common.seeDetails', 'See details')}
            </button>
            <MoreLink link={link} preview={preview} />
          </p>
        </div>
        <button
          onClick={onDismiss}
          className="shrink-0 p-1 rounded-full hover:bg-white/10 transition-colors"
          aria-label={t('common.dismiss', 'Dismiss')}
        >
          <XMarkIcon className="w-4 h-4 text-white/70" />
        </button>
      </div>
    </div>
  );
}

export function AnnouncementDetails({
  title,
  body,
  link,
  preview,
  onCancel,
  onCloseForever,
}: AnnouncementText & { onCancel: () => void; onCloseForever: () => void }) {
  const { t } = useTranslation();
  return createPortal(
    <div
      role="presentation"
      className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm grid place-items-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-3xl bg-brand-deep border border-brand-emerald/25 p-6 space-y-4"
      >
        <h2 className="text-white font-black text-lg leading-snug break-words">{title}</h2>
        <p className="text-white/70 text-sm leading-relaxed whitespace-pre-line break-words">
          {body}
        </p>
        {link && (
          <p className="text-sm">
            <MoreLink link={link} preview={preview} />
          </p>
        )}
        <div className="flex gap-2 pt-1">
          <button
            onClick={onCancel}
            className="flex-1 btn btn-sm rounded-xl bg-white/5 border-white/20 text-white/70"
          >
            {t('common.cancel', 'Cancel')}
          </button>
          <button
            onClick={onCloseForever}
            className="flex-1 btn btn-sm rounded-xl bg-brand-emerald/20 border-brand-emerald/40 text-brand-emerald"
          >
            {t('common.closePermanently', 'Close permanently')}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
