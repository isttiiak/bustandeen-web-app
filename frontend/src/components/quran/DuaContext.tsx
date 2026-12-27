import { useTranslation } from 'react-i18next';
import { ArrowTopRightOnSquareIcon, DocumentTextIcon } from '@heroicons/react/24/outline';
import { DuaHandsIcon } from '../icons/IslamicIcons.js';
import { translateReference } from '../../utils/localeReference.js';
import type { QuranReaderState } from './useQuranReader.js';
import HadeethEncLink from '../HadeethEncLink.js';

/** The story & evidence behind a duʿā from the Quran (verified reference). */
export function DuaContext({ reader }: { reader: QuranReaderState }) {
  const { t, i18n } = useTranslation();
  const { dua, contextOpen, setContextOpen } = reader;
  if (!dua?.context) return null;
  return (
    <>
      <button
        type="button"
        aria-expanded={contextOpen}
        onClick={() => setContextOpen((o) => !o)}
        className={`w-full flex items-center justify-center gap-2 rounded-control px-4 py-2.5 min-h-[44px] text-sm font-bold border shadow-elev-1 transition-colors ${contextOpen ? 'bg-brand-gold/15 border-brand-gold/30 text-brand-gold' : 'bg-brand-deep border-brand-border text-white/80 hover:text-white'}`}
      >
        <DocumentTextIcon className="w-4 h-4" aria-hidden="true" />
        {t('quranReader.whyThisDua', 'Why this duʿā')}
      </button>
      {contextOpen && (
        <div className="rounded-card border border-brand-gold/30 bg-brand-surface shadow-elev-1 p-4 sm:p-5 space-y-2.5 text-left">
          <p className="text-brand-gold text-xs font-bold flex items-center gap-1.5">
            <DuaHandsIcon className="w-4 h-4" aria-hidden="true" />
            {i18n.language === 'bn' && dua.titleBn ? dua.titleBn : dua.title}
          </p>
          <p className="text-reader-note text-sm leading-relaxed">
            {i18n.language === 'bn' && dua.context.textBn ? dua.context.textBn : dua.context.text}
          </p>
          <a
            className="inline-flex items-center gap-1 text-brand-gold text-[11px] underline"
            href={dua.context.ref.url}
            target="_blank"
            rel="noreferrer"
          >
            {translateReference(dua.context.ref.text, i18n.language)}
            <ArrowTopRightOnSquareIcon className="w-3 h-3" aria-hidden="true" />
          </a>
          <HadeethEncLink url={dua.context.ref.url} lang={i18n.language} />
        </div>
      )}
    </>
  );
}
