import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { m as motion } from 'framer-motion';
import { DIALOG } from '../../bustanStyles.js';
import { useEscapeKey } from '../../../hooks/useEscapeKey.js';
import { TafsirPanel } from '../TafsirPanel.js';
import type { QuranReaderState } from '../useQuranReader.js';

/** The tafsir of one āyah over the text, so closing it is back at the place. */
export function TafsirSheet({ reader }: { reader: QuranReaderState }) {
  const { t } = useTranslation();
  const close = () => reader.setTafsirOpen(false);
  useEscapeKey(close, !reader.settingsOpen);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement;
    ref.current?.focus();
    return () => {
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[65] bg-black/70 flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <motion.div
        ref={ref}
        tabIndex={-1}
        initial={{ y: 40 }}
        animate={{ y: 0 }}
        transition={{ type: 'tween', duration: 0.18, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-label={t('quranReader.tafsir')}
        className={`${DIALOG} w-full sm:max-w-2xl max-h-[82dvh] overflow-y-auto overscroll-contain rounded-b-none sm:rounded-b-card p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] outline-none`}
      >
        <TafsirPanel reader={reader} onClose={close} sheet />
      </motion.div>
    </motion.div>,
    document.body
  );
}
