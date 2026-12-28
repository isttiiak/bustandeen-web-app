import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getReaderView, setReaderView } from '../../utils/quranPrefs.js';
import { ReaderViewSwitch } from './ReaderViewSwitch.js';

/** Quran settings: the view the reader opens in (also in its top bar). Right under the daily
 *  goal: it is changed more often than the rest (owner, 2026-12-28). */
export function ReaderViewSettings({ open }: { open: boolean }) {
  const { t } = useTranslation();
  const [view, setView] = useState(getReaderView);

  // A choice made on another device, or in the reader's top bar: re-read on open.
  useEffect(() => {
    if (open) setView(getReaderView());
  }, [open]);

  return (
    <div className="space-y-2">
      <p className="text-white text-sm font-bold">{t('quranReader.viewTitle')}</p>
      <ReaderViewSwitch
        labelled
        view={view}
        onChange={(v) => {
          setView(v);
          setReaderView(v);
        }}
      />
      <p className="text-white/70 text-xs leading-relaxed">{t(`quranReader.viewHint.${view}`)}</p>
    </div>
  );
}
