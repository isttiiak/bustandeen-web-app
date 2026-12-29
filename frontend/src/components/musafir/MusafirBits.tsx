import { ArrowTopRightOnSquareIcon, BookOpenIcon } from '@heroicons/react/24/outline';
import { translateReference } from '../../utils/localeReference.js';
import { type MusafirRef } from '../../utils/musafir.js';
import HadeethEncLink from '../HadeethEncLink.js';

/** One cited quote: the same "text · source · grade" contract used across the app. */
export function RefQuote({ r, lang }: { r: MusafirRef; lang: string }) {
  return (
    <div>
      <p className="text-white/80 text-xs sm:text-sm leading-relaxed">
        {/* Quran lines carry their own quotation marks. */}
        {r.text.startsWith('“') ? '' : '“'}
        {lang === 'bn' ? r.textBn : r.text}
        {r.text.startsWith('“') ? '' : '”'}
      </p>
      <a
        href={r.url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 mt-1 text-[11px] text-brand-gold underline underline-offset-2"
      >
        <BookOpenIcon className="w-3.5 h-3.5 shrink-0" aria-hidden />
        {translateReference(r.source, lang)}
        {r.grade !== 'Quran' && ` · ${translateReference(r.grade, lang)}`}
        <ArrowTopRightOnSquareIcon className="w-3 h-3 shrink-0" aria-hidden />
      </a>
      <HadeethEncLink url={r.url} lang={lang} />
    </div>
  );
}
