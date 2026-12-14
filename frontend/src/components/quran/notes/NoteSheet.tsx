import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { m as motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { LockClosedIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { BTN_PRIMARY, BTN_ROW_DANGER, DIALOG } from '../../bustanStyles.js';
import ConfirmDialog from '../../ConfirmDialog.js';
import { useEscapeKey } from '../../../hooks/useEscapeKey.js';
import {
  QURAN_NOTE_MAX,
  noteKey,
  useQuranNotes,
  useSaveQuranNote,
} from '../../../hooks/useQuranNotes.js';
import { OfflineQueuedError } from '../../../utils/syncOutbox.js';
import { formatLocaleNumber } from '../../../utils/localeDate.js';

/**
 * The person's own note on one āyah: a reflection, a story, something to thank
 * Allah for. Mounted only while open, so each opening starts from the stored
 * text. Leaving with unsaved words asks first.
 */
export function NoteSheet({
  surah,
  ayah,
  surahName,
  arabic,
  arabicStyle,
  meaning,
  onClose,
}: {
  surah: number;
  ayah: number;
  surahName: string;
  arabic?: string;
  arabicStyle?: { fontFamily: string };
  meaning?: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const { byAyah, isSuccess, isError } = useQuranNotes();
  const save = useSaveQuranNote();
  const stored = byAyah.get(noteKey(surah, ayah));
  // null until typed: the stored note may still be on its way
  const [draft, setDraft] = useState<string | null>(null);
  const [asking, setAsking] = useState<'discard' | 'delete' | null>(null);
  const text = draft ?? stored?.text ?? '';
  const changed = draft !== null && draft.trim() !== (stored?.text ?? '').trim();
  // Writing over a note that could not be read or loaded would lose it.
  const writable = isSuccess && !stored?.unreadable;

  const leave = useCallback(() => {
    if (changed) setAsking('discard');
    else onClose();
  }, [changed, onClose]);
  useEscapeKey(leave, asking === null);

  const write = (next: string) =>
    save.mutate(
      { surah, ayah, text: next },
      {
        onSuccess: () => {
          toast.success(next ? t('quranNotes.saved') : t('quranNotes.deleted'), { id: 'note' });
          onClose();
        },
        onError: (e) => {
          if (e instanceof OfflineQueuedError) {
            toast(t('quranNotes.savedOffline'), { id: 'note' });
            onClose();
          } else toast.error(t('quranNotes.saveFailed'), { id: 'note' });
        },
      }
    );

  // The page behind must not scroll along with the sheet.
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  return createPortal(
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 z-[65] bg-black/70 flex items-end sm:items-center justify-center sm:p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) leave();
        }}
      >
        <motion.div
          initial={{ y: 40 }}
          animate={{ y: 0 }}
          transition={{ type: 'tween', duration: 0.18, ease: 'easeOut' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="note-title"
          className={`${DIALOG} w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-b-none sm:rounded-b-card px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="note-title" className="font-display text-lg font-bold text-white min-w-0">
              {t('quranNotes.title')}
              <span className="block font-sans text-xs font-normal text-white/70 tabular-nums">
                {surahName} {formatLocaleNumber(surah)}:{formatLocaleNumber(ayah)}
              </span>
            </h2>
            <button
              type="button"
              aria-label={t('common.close')}
              onClick={leave}
              className="w-11 h-11 -mr-2 grid place-items-center rounded-control text-white/70 hover:text-white hover:bg-brand-surface"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          {arabic && (
            <div className="mt-2 rounded-control border border-brand-border bg-brand-surface/50 p-3 max-h-[26dvh] overflow-y-auto">
              <p
                dir="rtl"
                lang="ar"
                className="text-reader-text text-xl leading-[2]"
                style={arabicStyle}
              >
                {arabic}
              </p>
              {meaning && <p className="text-white/70 text-xs leading-relaxed mt-1.5">{meaning}</p>}
            </div>
          )}

          {stored?.unreadable || isError ? (
            <p role="alert" className="text-white/80 text-sm leading-relaxed py-6 text-center">
              {stored?.unreadable ? t('quranNotes.unreadable') : t('quranNotes.loadFailed')}
            </p>
          ) : (
            <>
              <textarea
                aria-label={t('quranNotes.title')}
                placeholder={t('quranNotes.placeholder')}
                value={text}
                maxLength={QURAN_NOTE_MAX}
                disabled={!writable}
                // eslint-disable-next-line jsx-a11y-x/no-autofocus -- the sheet's only field, opened to write in; moving focus into a dialog is expected
                autoFocus
                rows={7}
                onChange={(e) => setDraft(e.target.value)}
                className="textarea textarea-bordered w-full mt-3 text-base leading-relaxed bg-shade/30 border-brand-border text-white placeholder:text-white/50 rounded-control"
              />
              <div className="flex items-start justify-between gap-3 mt-1 text-[11px] text-white/70">
                <span className="flex items-start gap-1.5">
                  <LockClosedIcon className="w-3.5 h-3.5 mt-px shrink-0" aria-hidden="true" />
                  {t('quranNotes.private')}
                </span>
                <span className="tabular-nums shrink-0">
                  {formatLocaleNumber(text.length)} / {formatLocaleNumber(QURAN_NOTE_MAX)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 mt-4">
                {stored ? (
                  <button
                    type="button"
                    className={BTN_ROW_DANGER}
                    disabled={save.isPending}
                    onClick={() => setAsking('delete')}
                  >
                    <TrashIcon className="w-4 h-4" aria-hidden="true" />
                    {t('quranNotes.delete')}
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  className={`${BTN_PRIMARY} min-h-[44px] px-6`}
                  disabled={!writable || !changed || !text.trim() || save.isPending}
                  onClick={() => write(text.trim())}
                >
                  {save.isPending ? (
                    <span className="loading loading-spinner loading-xs" />
                  ) : (
                    t('quranNotes.save')
                  )}
                </button>
              </div>
            </>
          )}
        </motion.div>
      </motion.div>
      <ConfirmDialog
        open={asking !== null}
        title={asking === 'delete' ? t('quranNotes.deleteTitle') : t('quranNotes.discardTitle')}
        message={asking === 'delete' ? t('quranNotes.deleteMsg') : t('quranNotes.discardMsg')}
        confirmLabel={asking === 'delete' ? undefined : t('quranNotes.discard')}
        onConfirm={() => {
          const what = asking;
          setAsking(null);
          if (what === 'delete') write('');
          else onClose();
        }}
        onCancel={() => setAsking(null)}
      />
    </>,
    document.body
  );
}
